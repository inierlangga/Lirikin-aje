// ─── Spotify Player ───

export interface PlayerState {
  trackId: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  albumArt: string | null;
  durationMs: number;
  progressMs: number;
  isPlaying: boolean;
}

// ─── Lyrics ───

export interface LyricLine {
  time: number; // milliseconds
  text: string;
}

export interface SyncedLyric {
  currentIndex: number;
  current: LyricLine | null;
  previous: LyricLine | null;
  next: LyricLine | null;
}

export type LyricsType = 'synced' | 'plain' | 'none';

export interface LyricsState {
  trackId: string | null;
  type: LyricsType;
  lines: LyricLine[];
  plainText: string | null;
}

// ─── Settings ───

export type TextAlignment = 'left' | 'center' | 'right';
export type PositionPreset = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'taskbar' | 'custom';
export type TextEffect = 'stroke' | 'shadow' | 'glow' | 'none';

export interface OverlaySettings {
  x: number;
  y: number;
  width: number;
  height: number;
  positionPreset: PositionPreset;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  opacity: number;
  textShadow: boolean;
  textEffect: TextEffect;
  alignment: TextAlignment;
  showPrevious: boolean;
  showNext: boolean;
  animation: boolean;
  lyricsOffsetMs: number;
}

export interface BehaviorSettings {
  alwaysOnTop: boolean;
  clickThrough: boolean;
  autoShow: boolean;
  startWithWindows: boolean;
}

export interface AppSettings {
  overlay: OverlaySettings;
  behavior: BehaviorSettings;
}

// ─── Auth ───

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix timestamp ms
}

// ─── IPC API Types ───

export interface OverlayAPI {
  onLyricsUpdate: (callback: (lyrics: SyncedLyric) => void) => () => void;
  onPlayerUpdate: (callback: (state: PlayerState) => void) => () => void;
  onSettingsUpdate: (callback: (settings: OverlaySettings) => void) => () => void;
  onLyricsStateUpdate: (callback: (state: LyricsState) => void) => () => void;
}

export interface SettingsAPI {
  getSettings: () => Promise<AppSettings>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  updateOverlaySettings: (settings: Partial<OverlaySettings>) => Promise<void>;
  updateBehaviorSettings: (settings: Partial<BehaviorSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  resetPosition: () => Promise<void>;

  getSpotifyStatus: () => Promise<{ connected: boolean; userName?: string }>;
  spotifyLogin: () => Promise<void>;
  spotifyLogout: () => Promise<void>;
  onSpotifyStatusChange: (callback: (status: { connected: boolean; userName?: string }) => void) => () => void;

  getVersion: () => Promise<string>;
  quit: () => void;
}

// ─── Global Window Augmentation ───

declare global {
  interface Window {
    overlayAPI: OverlayAPI;
    settingsAPI: SettingsAPI;
  }
}
