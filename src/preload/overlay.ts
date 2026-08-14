import { contextBridge, ipcRenderer } from 'electron';
import { SyncedLyric, PlayerState, OverlaySettings, LyricsState } from '../shared/types';

contextBridge.exposeInMainWorld('overlayAPI', {
  onLyricsUpdate: (callback: (lyrics: SyncedLyric) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, lyrics: SyncedLyric) => callback(lyrics);
    ipcRenderer.on('lyrics:update', subscription);
    return () => {
      ipcRenderer.removeListener('lyrics:update', subscription);
    };
  },
  onPlayerUpdate: (callback: (state: PlayerState) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, state: PlayerState) => callback(state);
    ipcRenderer.on('player:update', subscription);
    return () => {
      ipcRenderer.removeListener('player:update', subscription);
    };
  },
  onSettingsUpdate: (callback: (settings: OverlaySettings) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, settings: OverlaySettings) => callback(settings);
    ipcRenderer.on('overlay:settings-changed', subscription);
    return () => {
      ipcRenderer.removeListener('overlay:settings-changed', subscription);
    };
  },
  onLyricsStateUpdate: (callback: (state: LyricsState) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, state: LyricsState) => callback(state);
    ipcRenderer.on('lyrics:state-update', subscription);
    return () => {
      ipcRenderer.removeListener('lyrics:state-update', subscription);
    };
  }
});
