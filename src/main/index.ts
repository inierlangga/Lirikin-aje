import { app, BrowserWindow } from 'electron';
import path from 'path';
import { OverlayWindow } from './windows/overlay';
import { SettingsWindow } from './windows/settings';
import { AppTray } from './tray';
import { registerIpcHandlers } from './ipc/handlers';
import { SpotifyPlayer } from './spotify/player';
import * as auth from './spotify/auth';
import { fetchLyrics } from './lyrics/lrclib';
import { parseLRC, parsePlainLyrics } from './lyrics/parser';
import { LyricsCache } from './lyrics/cache';
import { findCurrentLyric } from './sync/lyricSync';
import { getOverlaySettings, getBehaviorSettings } from './store';
import type { PlayerState, LyricsState, SyncedLyric } from '../shared/types';

// ─── Singleton instances ───
const overlayWindow = new OverlayWindow();
const settingsWindow = new SettingsWindow();
const appTray = new AppTray();
const player = new SpotifyPlayer();
const lyricsCache = new LyricsCache();

let currentLyricsState: LyricsState | null = null;
let syncInterval: NodeJS.Timeout | null = null;

function resendCurrentStateToOverlay(): void {
  const overlayWin = overlayWindow.getWindow();
  if (overlayWin && !overlayWin.isDestroyed()) {
    const currentState = player.getCurrentState();
    if (currentState) {
      overlayWin.webContents.send('player:update', currentState);
      if (!currentLyricsState && currentState.trackId) {
        fetchAndCacheLyrics(currentState);
      }
    }
    if (currentLyricsState) {
      overlayWin.webContents.send('lyrics:state-update', currentLyricsState);
    }
  }
}

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {

  // Handle second instance (Windows deep link)
  app.on('second-instance', (_event, argv) => {
    const url = argv.find((arg) => arg.startsWith('spotify-lyrics-overlay://'));
    if (url) {
      handleAuthCallback(url);
    }

    // Show and focus settings window if it exists
    const settingsWin = settingsWindow.getWindow();
    if (settingsWin) {
      settingsWindow.show();
      if (settingsWin.isMinimized()) settingsWin.restore();
      settingsWin.focus();
    }
    
    // Ensure overlay is also shown on reopen
    overlayWindow.show();
    resendCurrentStateToOverlay();
  });

  // Handle macOS deep link
  app.on('open-url', (event, url) => {
    event.preventDefault();
    if (url.startsWith('spotify-lyrics-overlay://')) {
      handleAuthCallback(url);
    }
  });

  app.whenReady().then(() => {
    initialize();
  });
}

app.on('window-all-closed', (e: Event) => {
  // Prevent app from quitting when all windows are closed
  e.preventDefault();
});

// ─── Auth Callback ───
async function handleAuthCallback(url: string): Promise<void> {
  const success = await auth.handleCallback(url);
  if (success) {
    console.log('Spotify login successful');
    appTray.updateSpotifyStatus(true);
    notifySettingsSpotifyStatus(true);
    player.startPolling();
  }
}

function notifySettingsSpotifyStatus(connected: boolean): void {
  const settingsWin = settingsWindow.getWindow();
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.webContents.send('spotify:status-change', { connected });
  }
}

// ─── Lyrics Fetching ───
async function fetchAndCacheLyrics(state: PlayerState): Promise<void> {
  if (!state.title || !state.artist) {
    currentLyricsState = { trackId: state.trackId, type: 'none', lines: [], plainText: null };
    sendLyricsStateToOverlay();
    return;
  }

  // Tell overlay we are loading lyrics for current track
  const overlayWin = overlayWindow.getWindow();
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('lyrics:state-update', {
      trackId: state.trackId,
      type: 'loading',
      lines: [],
      plainText: null
    });
  }

  // Check cache first
  const cached = lyricsCache.get(state.trackId, state.artist, state.title, state.durationMs);
  if (cached) {
    currentLyricsState = cached;
    sendLyricsStateToOverlay();
    return;
  }

  // Fetch from LRCLIB
  const result = await fetchLyrics(
    state.title,
    state.artist,
    state.album || '',
    state.durationMs
  );

  let lyricsState: LyricsState;

  if (result.type === 'synced' && result.syncedLyrics) {
    const lines = parseLRC(result.syncedLyrics);
    lyricsState = {
      trackId: state.trackId,
      type: 'synced',
      lines,
      plainText: null
    };
  } else if (result.type === 'plain' && result.plainLyrics) {
    const lines = parsePlainLyrics(result.plainLyrics);
    lyricsState = {
      trackId: state.trackId,
      type: 'plain',
      lines,
      plainText: result.plainLyrics
    };
  } else {
    lyricsState = {
      trackId: state.trackId,
      type: 'none',
      lines: [],
      plainText: null
    };
  }

  // Cache it
  lyricsCache.set(state.trackId, state.artist, state.title, state.durationMs, lyricsState);
  currentLyricsState = lyricsState;
  sendLyricsStateToOverlay();
}

function sendLyricsStateToOverlay(): void {
  const overlayWin = overlayWindow.getWindow();
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('lyrics:state-update', currentLyricsState);
  }

  // Start sync loop if synced lyrics are ready and player is active
  const currentState = player.getCurrentState();
  if (currentState?.isPlaying && currentLyricsState?.type === 'synced') {
    startSyncLoop();
  }
}

// ─── Sync Loop ───
function startSyncLoop(): void {
  if (syncInterval) return;

  syncInterval = setInterval(() => {
    const state = player.getCurrentState();
    if (!state || !state.isPlaying || !currentLyricsState || currentLyricsState.type !== 'synced') {
      return;
    }

    const offsetMs = getOverlaySettings().lyricsOffsetMs;
    const synced: SyncedLyric = findCurrentLyric(state.progressMs, currentLyricsState.lines, offsetMs);

    const overlayWin = overlayWindow.getWindow();
    if (overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.webContents.send('lyrics:update', synced);
    }
  }, 100); // 100ms for smooth lyric transitions
}

function stopSyncLoop(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}

// ─── Initialize ───
function initialize(): void {
  // Load .env
  auth.loadEnv();

  // Register custom protocol for OAuth callback
  auth.registerProtocolHandler();

  // Handle deep link if app was launched via protocol URL
  const startupUrl = process.argv.find((arg) => arg.startsWith('spotify-lyrics-overlay://'));
  if (startupUrl) {
    handleAuthCallback(startupUrl);
  }

  // Create windows
  overlayWindow.create(() => {
    resendCurrentStateToOverlay();
  });
  settingsWindow.create();

  const behaviorSettings = getBehaviorSettings();

  // Apply initial behavior
  if (!behaviorSettings.autoShow) {
    overlayWindow.hide();
  }

  // Apply start with Windows
  app.setLoginItemSettings({
    openAtLogin: behaviorSettings.startWithWindows,
  });

  // Create system tray
  appTray.create({
    toggleOverlay: () => {
      overlayWindow.toggle();
      const win = overlayWindow.getWindow();
      appTray.updateOverlayVisible(win ? win.isVisible() : false);
    },
    toggleClickThrough: (enabled: boolean) => {
      overlayWindow.setClickThrough(enabled);
      appTray.updateClickThrough(enabled);
    },
    openSettings: () => {
      settingsWindow.show();
    },
  });

  appTray.updateClickThrough(behaviorSettings.clickThrough);

  // Register IPC handlers
  registerIpcHandlers({
    overlayWindow,
    settingsWindow,
    auth: {
      login: () => auth.startLogin(),
      logout: () => {
        auth.logout();
        player.stopPolling();
        stopSyncLoop();
        appTray.updateSpotifyStatus(false);
        notifySettingsSpotifyStatus(false);
        // Clear overlay
        const overlayWin = overlayWindow.getWindow();
        if (overlayWin && !overlayWin.isDestroyed()) {
          overlayWin.webContents.send('lyrics:state-update', {
            trackId: null, type: 'none', lines: [], plainText: null
          });
          overlayWin.webContents.send('player:update', null);
        }
      },
      getStatus: () => ({ connected: auth.isLoggedIn() }),
    },
    player,
  });

  // Player events
  player.on('track-changed', (state: PlayerState | null) => {
    if (state) {
      fetchAndCacheLyrics(state);
    } else {
      currentLyricsState = null;
      sendLyricsStateToOverlay();
    }
  });

  player.on('player-state-changed', (state: PlayerState | null) => {
    const overlayWin = overlayWindow.getWindow();
    if (overlayWin && !overlayWin.isDestroyed()) {
      overlayWin.webContents.send('player:update', state);
    }

    // If playing, ensure sync loop is running
    if (state?.isPlaying && currentLyricsState?.type === 'synced') {
      startSyncLoop();
    }
  });

  // Start polling if already logged in
  if (auth.isLoggedIn()) {
    appTray.updateSpotifyStatus(true);
    player.startPolling();
    startSyncLoop();
  }

  // Always show settings window on startup so the user sees the app UI
  settingsWindow.show();
}
