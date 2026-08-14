import { contextBridge, ipcRenderer } from 'electron';
import { AppSettings, OverlaySettings, BehaviorSettings } from '../shared/types';

contextBridge.exposeInMainWorld('settingsAPI', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (settings: Partial<AppSettings>) => ipcRenderer.invoke('settings:update', settings),
  updateOverlaySettings: (settings: Partial<OverlaySettings>) => ipcRenderer.invoke('settings:update-overlay', settings),
  updateBehaviorSettings: (settings: Partial<BehaviorSettings>) => ipcRenderer.invoke('settings:update-behavior', settings),
  resetSettings: () => ipcRenderer.invoke('settings:reset'),
  resetPosition: () => ipcRenderer.invoke('settings:reset-position'),

  getSpotifyStatus: () => ipcRenderer.invoke('spotify:status'),
  spotifyLogin: () => ipcRenderer.invoke('spotify:login'),
  spotifyLogout: () => ipcRenderer.invoke('spotify:logout'),
  onSpotifyStatusChange: (callback: (status: { connected: boolean; userName?: string }) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, status: { connected: boolean; userName?: string }) => callback(status);
    ipcRenderer.on('spotify:status-change', subscription);
    return () => {
      ipcRenderer.removeListener('spotify:status-change', subscription);
    };
  },

  getVersion: () => ipcRenderer.invoke('app:version'),
  quit: () => ipcRenderer.send('app:quit')
});
