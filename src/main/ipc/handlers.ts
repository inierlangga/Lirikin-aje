import { ipcMain, app } from 'electron';
import { 
  getSettings, 
  setSettings, 
  setOverlaySettings, 
  setBehaviorSettings, 
  resetSettings, 
  resetPosition 
} from '../store';
import type { AppSettings, OverlaySettings, BehaviorSettings } from '../../shared/types';
import type { OverlayWindow } from '../windows/overlay';
import type { SettingsWindow } from '../windows/settings';

export interface IpcDependencies {
  overlayWindow: OverlayWindow;
  settingsWindow: SettingsWindow;
  auth: any;   // To be typed properly later
  player: any; // To be typed properly later
}

export function registerIpcHandlers(deps: IpcDependencies): void {
  const { overlayWindow, settingsWindow, auth, player } = deps;

  ipcMain.handle('settings:get', async () => {
    return getSettings();
  });

  ipcMain.handle('settings:update', async (_, settings: Partial<AppSettings>) => {
    setSettings(settings);
    // When generic settings update, notify overlay to refresh config
    const overlayWin = overlayWindow.getWindow();
    if (overlayWin) {
      overlayWin.webContents.send('settings:updated', getSettings().overlay);
    }
  });

  ipcMain.handle('settings:update-overlay', async (_, settings: Partial<OverlaySettings>) => {
    if (settings.positionPreset && settings.positionPreset !== 'custom') {
      overlayWindow.applyPresetPosition(settings.positionPreset);
    }
    setOverlaySettings(settings);
    const overlayWin = overlayWindow.getWindow();
    if (overlayWin) {
      overlayWin.webContents.send('settings:updated', getSettings().overlay);
    }
  });

  ipcMain.handle('settings:update-behavior', async (_, settings: Partial<BehaviorSettings>) => {
    setBehaviorSettings(settings);
    const behavior = getSettings().behavior;
    overlayWindow.setClickThrough(behavior.clickThrough);
    overlayWindow.setAlwaysOnTop(behavior.alwaysOnTop);
    
    // autoShow and startWithWindows handled in main app logic
  });

  ipcMain.handle('settings:reset', async () => {
    resetSettings();
    const overlayWin = overlayWindow.getWindow();
    if (overlayWin) {
      const currentOverlay = getSettings().overlay;
      overlayWin.webContents.send('settings:updated', currentOverlay);
    }
  });

  ipcMain.handle('settings:reset-position', async () => {
    resetPosition();
    const current = getSettings().overlay;
    // Get primary display work area to re-center
    // Handled in overlay window if we just set x,y to -1, but let's tell overlay to re-init position
    const overlayWin = overlayWindow.getWindow();
    if (overlayWin) {
      // Simplest way is to destroy and recreate to center, or call a specific method
      overlayWindow.destroy();
      overlayWindow.create();
    }
  });

  ipcMain.handle('spotify:login', async () => {
    if (auth && auth.login) {
      await auth.login();
    }
  });

  ipcMain.handle('spotify:logout', async () => {
    if (auth && auth.logout) {
      await auth.logout();
    }
  });

  ipcMain.handle('spotify:status', async () => {
    if (auth && auth.getStatus) {
      return auth.getStatus();
    }
    return { connected: false };
  });

  ipcMain.handle('app:version', async () => {
    return app.getVersion();
  });

  ipcMain.on('window:minimize', () => {
    const win = settingsWindow.getWindow();
    if (win) win.minimize();
  });

  ipcMain.on('window:close', () => {
    const win = settingsWindow.getWindow();
    if (win) win.hide();
  });

  ipcMain.on('app:quit', () => {
    app.quit();
  });
}
