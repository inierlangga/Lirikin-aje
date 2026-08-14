import { BrowserWindow } from 'electron';
import { join } from 'path';

export class SettingsWindow {
  private win: BrowserWindow | null = null;

  public create(): void {
    if (this.win) return;

    this.win = new BrowserWindow({
      width: 540,
      height: 740,
      frame: false,
      resizable: false,
      title: 'Lirikin aje',
      icon: join(__dirname, '../../resources/icon.png'),
      backgroundColor: '#0f0f17',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        preload: join(__dirname, '../preload/index.cjs')
      }
    });

    this.win.on('close', (e) => {
      e.preventDefault();
      this.hide();
    });

    this.win.loadFile(join(__dirname, '../renderer/settings/index.html'));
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

  public getWindow(): BrowserWindow | null {
    return this.win;
  }

  public destroy(): void {
    if (this.win) {
      this.win.removeAllListeners('close');
      this.win.destroy();
      this.win = null;
    }
  }
}
