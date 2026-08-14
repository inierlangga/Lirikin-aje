import { contextBridge, ipcRenderer } from 'electron';
import type { SyncedLyric, PlayerState, OverlaySettings, LyricsState, AppSettings, BehaviorSettings } from '../shared/types';

// ─── Overlay API (used by overlay renderer) ───
contextBridge.exposeInMainWorld('overlayAPI', {
  onLyricsUpdate: (callback: (lyrics: SyncedLyric) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, lyrics: SyncedLyric): void => callback(lyrics);
    ipcRenderer.on('lyrics:update', listener);
    return () => { ipcRenderer.removeListener('lyrics:update', listener); };
  },
  onPlayerUpdate: (callback: (state: PlayerState | null) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: PlayerState | null): void => callback(state);
    ipcRenderer.on('player:update', listener);
    return () => { ipcRenderer.removeListener('player:update', listener); };
  },
  onSettingsUpdate: (callback: (settings: OverlaySettings) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: OverlaySettings): void => callback(settings);
    ipcRenderer.on('settings:updated', listener);
    return () => { ipcRenderer.removeListener('settings:updated', listener); };
  },
  onLyricsStateUpdate: (callback: (state: LyricsState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: LyricsState): void => callback(state);
    ipcRenderer.on('lyrics:state-update', listener);
    return () => { ipcRenderer.removeListener('lyrics:state-update', listener); };
  },
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get')
});

// ─── Settings API (used by settings renderer) ───
contextBridge.exposeInMainWorld('settingsAPI', {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  updateSettings: (settings: Partial<AppSettings>): Promise<void> => ipcRenderer.invoke('settings:update', settings),
  updateOverlaySettings: (settings: Partial<OverlaySettings>): Promise<void> => ipcRenderer.invoke('settings:update-overlay', settings),
  updateBehaviorSettings: (settings: Partial<BehaviorSettings>): Promise<void> => ipcRenderer.invoke('settings:update-behavior', settings),
  resetSettings: (): Promise<void> => ipcRenderer.invoke('settings:reset'),
  resetPosition: (): Promise<void> => ipcRenderer.invoke('settings:reset-position'),

  spotifyLogin: (): Promise<void> => ipcRenderer.invoke('spotify:login'),
  spotifyLogout: (): Promise<void> => ipcRenderer.invoke('spotify:logout'),
  getSpotifyStatus: (): Promise<{ connected: boolean; userName?: string }> => ipcRenderer.invoke('spotify:status'),
  onSpotifyStatusChange: (callback: (status: { connected: boolean; userName?: string }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: { connected: boolean; userName?: string }): void => callback(status);
    ipcRenderer.on('spotify:status-change', listener);
    return () => { ipcRenderer.removeListener('spotify:status-change', listener); };
  },

  getVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),
  minimizeWindow: (): void => { ipcRenderer.send('window:minimize'); },
  closeWindow: (): void => { ipcRenderer.send('window:close'); },
  quit: (): void => { ipcRenderer.send('app:quit'); }
});
