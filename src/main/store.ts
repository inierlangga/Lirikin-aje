import Store from 'electron-store';
import type { AppSettings, OverlaySettings, BehaviorSettings, AuthTokens } from '../shared/types';

const defaults: AppSettings = {
  overlay: {
    x: -1, y: -1,      // -1 means 'center on primary display'
    width: 600, height: 200,
    positionPreset: 'bottom-center',
    fontFamily: 'Segoe UI',
    fontSize: 28,
    fontWeight: 700,
    color: '#ffffff',
    opacity: 1,
    textShadow: true,
    textEffect: 'stroke',
    alignment: 'center',
    showPrevious: true,
    showNext: true,
    animation: true,
    lyricsOffsetMs: 0
  },
  behavior: {
    alwaysOnTop: true,
    clickThrough: true,
    autoShow: true,
    startWithWindows: false
  }
};

type StoreSchema = {
  settings: AppSettings;
  auth: AuthTokens | null;
};

const store = new Store<StoreSchema>({
  defaults: {
    settings: defaults,
    auth: null
  }
});

export function getOverlaySettings(): OverlaySettings {
  const settings = store.get('settings');
  return { ...defaults.overlay, ...(settings?.overlay || {}) };
}

export function setOverlaySettings(s: Partial<OverlaySettings>): void {
  const current = getOverlaySettings();
  const updatedOverlay = { ...current, ...s };
  store.set('settings.overlay', updatedOverlay);
}

export function getBehaviorSettings(): BehaviorSettings {
  const settings = store.get('settings');
  return { ...defaults.behavior, ...(settings?.behavior || {}) };
}

export function setBehaviorSettings(s: Partial<BehaviorSettings>): void {
  const current = getBehaviorSettings();
  const updatedBehavior = { ...current, ...s };
  store.set('settings.behavior', updatedBehavior);
}

export function getSettings(): AppSettings {
  return {
    overlay: getOverlaySettings(),
    behavior: getBehaviorSettings()
  };
}

export function setSettings(s: Partial<AppSettings>): void {
  if (s.overlay) setOverlaySettings(s.overlay);
  if (s.behavior) setBehaviorSettings(s.behavior);
}

export function getAuthTokens(): AuthTokens | null {
  return store.get('auth');
}

export function setAuthTokens(t: AuthTokens | null): void {
  store.set('auth', t);
}

export function resetSettings(): void {
  store.set('settings', defaults);
}

export function resetPosition(): void {
  setOverlaySettings({ x: -1, y: -1 });
}
