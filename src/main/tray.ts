import { app, Tray, Menu, nativeImage } from 'electron';
import { join } from 'path';

export interface TrayCallbacks {
  toggleOverlay: () => void;
  toggleClickThrough: (enabled: boolean) => void;
  openSettings: () => void;
}

export class AppTray {
  private tray: Tray | null = null;
  private callbacks: TrayCallbacks | null = null;
  
  private overlayVisible = true;
  private clickThroughEnabled = true;
  private spotifyConnected = false;

  public create(callbacks: TrayCallbacks): void {
    this.callbacks = callbacks;
    
    // Load icon from resources directory
    const iconPath = join(__dirname, '../../resources/icon.png');
    let icon: Electron.NativeImage;
    try {
      icon = nativeImage.createFromPath(iconPath);
      if (icon.isEmpty()) throw new Error('Icon is empty');
    } catch {
      // Fallback to a simple 1x1 green pixel
      const fallback = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      icon = nativeImage.createFromDataURL(fallback);
    }
    
    this.tray = new Tray(icon);
    this.tray.setToolTip('Lirikin aje');
    
    this.rebuildMenu();
  }

  public updateSpotifyStatus(connected: boolean): void {
    this.spotifyConnected = connected;
    this.rebuildMenu();
  }

  public updateOverlayVisible(visible: boolean): void {
    this.overlayVisible = visible;
    this.rebuildMenu();
  }

  public updateClickThrough(enabled: boolean): void {
    this.clickThroughEnabled = enabled;
    this.rebuildMenu();
  }

  private rebuildMenu(): void {
    if (!this.tray || !this.callbacks) return;

    const contextMenu = Menu.buildFromTemplate([
      { label: 'Lirikin aje', enabled: false },
      { type: 'separator' },
      { 
        label: this.overlayVisible ? 'Hide Overlay' : 'Show Overlay',
        click: () => this.callbacks!.toggleOverlay() 
      },
      {
        label: 'Click-through',
        type: 'checkbox',
        checked: this.clickThroughEnabled,
        click: (item) => this.callbacks!.toggleClickThrough(item.checked)
      },
      { type: 'separator' },
      { 
        label: 'Settings', 
        click: () => this.callbacks!.openSettings() 
      },
      { type: 'separator' },
      { 
        label: this.spotifyConnected ? 'Spotify: Connected' : 'Spotify: Not Connected', 
        enabled: false 
      },
      { type: 'separator' },
      { 
        label: 'Quit', 
        click: () => app.quit() 
      }
    ]);

    this.tray.setContextMenu(contextMenu);
  }

  public destroy(): void {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}
