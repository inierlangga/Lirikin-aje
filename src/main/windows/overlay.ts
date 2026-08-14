import { BrowserWindow, screen } from 'electron';
import { join } from 'path';
import { getOverlaySettings, getBehaviorSettings, setOverlaySettings } from '../store';
import type { PositionPreset } from '../../shared/types';

export class OverlayWindow {
  private win: BrowserWindow | null = null;

  public create(onDidFinishLoad?: () => void): void {
    if (this.win && !this.win.isDestroyed()) return;

    const overlaySettings = getOverlaySettings();
    const behaviorSettings = getBehaviorSettings();

    this.win = new BrowserWindow({
      width: overlaySettings.width || 600,
      height: overlaySettings.height || 200,
      transparent: true,
      frame: false,
      alwaysOnTop: behaviorSettings.alwaysOnTop,
      skipTaskbar: true,
      resizable: false,
      backgroundColor: '#00000000',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: join(__dirname, '../preload/index.cjs')
      }
    });

    this.win.setIgnoreMouseEvents(behaviorSettings.clickThrough, { forward: true });

    // Position logic
    let x = Math.round(overlaySettings.x || -1);
    let y = Math.round(overlaySettings.y || -1);

    if (overlaySettings.positionPreset && overlaySettings.positionPreset !== 'custom') {
      const pos = this.calculatePresetCoords(overlaySettings.positionPreset, overlaySettings.width, overlaySettings.height);
      x = pos.x;
      y = pos.y;
      setOverlaySettings({ x, y });
    } else {
      let offScreen = true;
      const displays = screen.getAllDisplays();
      
      if (x !== -1 && y !== -1 && !isNaN(x) && !isNaN(y)) {
        for (const display of displays) {
          const bounds = display.bounds;
          if (
            x >= bounds.x && x < bounds.x + bounds.width &&
            y >= bounds.y && y < bounds.y + bounds.height
          ) {
            offScreen = false;
            break;
          }
        }
      }

      if (offScreen) {
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width: dw, height: dh } = primaryDisplay.workAreaSize;
        x = Math.round(primaryDisplay.workArea.x + (dw - (overlaySettings.width || 600)) / 2);
        y = Math.round(primaryDisplay.workArea.y + (dh - (overlaySettings.height || 200)) - 40);
        setOverlaySettings({ x, y, positionPreset: 'bottom-center' });
      }
    }

    const primaryDisplay = screen.getPrimaryDisplay();
    let targetX = Math.round(x);
    let targetY = Math.round(y);

    if (isNaN(targetX) || isNaN(targetY)) {
      targetX = Math.round(primaryDisplay.workArea.x + (primaryDisplay.workArea.width - 600) / 2);
      targetY = Math.round(primaryDisplay.workArea.y + primaryDisplay.workArea.height - 200 - 40);
    }

    this.win.setPosition(targetX, targetY);

    this.win.on('moved', () => {
      if (this.win) {
        const [nx, ny] = this.win.getPosition();
        setOverlaySettings({ x: Math.round(nx), y: Math.round(ny), positionPreset: 'custom' });
      }
    });

    this.win.webContents.on('did-finish-load', () => {
      if (onDidFinishLoad) onDidFinishLoad();
    });

    this.win.loadFile(join(__dirname, '../renderer/overlay/index.html'));

    if (behaviorSettings.autoShow) {
      this.win.show();
    }
  }

  public calculatePresetCoords(preset: string, w?: number, h?: number): { x: number; y: number } {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { x: wx, y: wy, width: ww, height: wh } = primaryDisplay.workArea;
    const safeW = (typeof w === 'number' && !isNaN(w) && w > 0) ? w : 600;
    const safeH = (typeof h === 'number' && !isNaN(h) && h > 0) ? h : 200;
    const padding = 8; // Hug the edge of the screen closely

    let resX = wx;
    let resY = wy;

    switch (preset) {
      case 'top-left':
        resX = wx + padding;
        resY = wy + padding;
        break;
      case 'top-center':
        resX = wx + (ww - safeW) / 2;
        resY = wy + padding;
        break;
      case 'top-right':
        resX = wx + ww - safeW - padding;
        resY = wy + padding;
        break;
      case 'bottom-left':
        resX = wx + padding;
        resY = wy + wh - safeH - padding;
        break;
      case 'bottom-center':
        resX = wx + (ww - safeW) / 2;
        resY = wy + wh - safeH - padding;
        break;
      case 'bottom-right':
        resX = wx + ww - safeW - padding;
        resY = wy + wh - safeH - padding;
        break;
      case 'taskbar': {
        const bounds = primaryDisplay.bounds;
        const taskbarH = bounds.height - (wy + wh);
        const effectiveTaskbarH = taskbarH > 20 ? taskbarH : 48;
        resX = wx + 12;
        resY = bounds.height - effectiveTaskbarH + Math.floor((effectiveTaskbarH - 44) / 2);
        break;
      }
      default:
        resX = wx + (ww - safeW) / 2;
        resY = wy + wh - safeH - padding;
        break;
    }

    return { x: Math.round(resX), y: Math.round(resY) };
  }

  public applyPresetPosition(preset: PositionPreset): void {
    if (!this.win || preset === 'custom') return;
    const overlaySettings = getOverlaySettings();
    
    if (preset === 'taskbar') {
      this.win.setSize(480, 44);
      this.win.setAlwaysOnTop(true, 'screen-saver');
    } else {
      this.win.setSize(overlaySettings.width || 600, overlaySettings.height || 200);
      this.win.setAlwaysOnTop(true, 'floating');
    }

    const { x, y } = this.calculatePresetCoords(preset, preset === 'taskbar' ? 480 : overlaySettings.width, preset === 'taskbar' ? 44 : overlaySettings.height);
    const rx = Math.round(x);
    const ry = Math.round(y);
    this.win.setPosition(rx, ry);

    let alignment = overlaySettings.alignment;
    if (preset === 'taskbar') alignment = 'left';
    else if (preset.includes('left')) alignment = 'left';
    else if (preset.includes('right')) alignment = 'right';
    else if (preset.includes('center')) alignment = 'center';

    setOverlaySettings({ positionPreset: preset, x: rx, y: ry, alignment });
    if (this.win.webContents) {
      this.win.webContents.send('settings:updated', getOverlaySettings());
    }
  }

  public show(): void {
    if (!this.win || this.win.isDestroyed()) {
      this.create();
      return;
    }
    if (!this.win.isVisible()) {
      this.win.show();
    }
  }

  public hide(): void {
    if (!this.win || this.win.isDestroyed()) return;
    if (this.win.isVisible()) {
      this.win.hide();
    }
  }

  public toggle(): void {
    if (!this.win || this.win.isDestroyed()) {
      this.create();
      return;
    }
    if (this.win.isVisible()) {
      this.win.hide();
    } else {
      this.win.show();
    }
  }

  public setClickThrough(enabled: boolean): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.setIgnoreMouseEvents(enabled, { forward: true });
    }
  }

  public setAlwaysOnTop(enabled: boolean): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.setAlwaysOnTop(enabled);
    }
  }

  public updatePosition(x: number, y: number): void {
    if (this.win && !this.win.isDestroyed()) {
      const rx = Math.round(x);
      const ry = Math.round(y);
      this.win.setPosition(rx, ry);
      setOverlaySettings({ x: rx, y: ry });
    }
  }

  public getWindow(): BrowserWindow | null {
    return this.win;
  }

  public destroy(): void {
    if (this.win) {
      this.win.destroy();
      this.win = null;
    }
  }
}
