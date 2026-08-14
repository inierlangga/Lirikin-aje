import { AppSettings, OverlaySettings, BehaviorSettings } from '../shared/types';

// DOM Elements
const el = (id: string) => document.getElementById(id) as HTMLElement;
const val = (id: string) => (document.getElementById(id) as HTMLInputElement).value;
const setVal = (id: string, value: string) => (document.getElementById(id) as HTMLInputElement).value = value;
const checked = (id: string) => (document.getElementById(id) as HTMLInputElement).checked;
const setChecked = (id: string, value: boolean) => (document.getElementById(id) as HTMLInputElement).checked = value;

// Elements
const badge = el('spotify-status-badge');
const username = el('spotify-username');
const btnLogin = el('btn-login');
const btnLogout = el('btn-logout');

// Update UI
function updateSpotifyStatus(status: { connected: boolean; userName?: string }) {
  if (status.connected) {
    badge.textContent = 'Connected';
    badge.className = 'badge connected';
    username.textContent = status.userName || 'User';
    btnLogin.classList.add('hidden');
    btnLogout.classList.remove('hidden');
  } else {
    badge.textContent = 'Disconnected';
    badge.className = 'badge disconnected';
    username.textContent = '';
    btnLogin.classList.remove('hidden');
    btnLogout.classList.add('hidden');
  }
}

async function loadSettings() {
  const settings = await window.settingsAPI.getSettings();
  
  // Overlay
  setVal('setting-positionPreset', settings.overlay.positionPreset || 'bottom-center');
  setVal('setting-fontFamily', settings.overlay.fontFamily);
  setVal('setting-fontSize', settings.overlay.fontSize.toString());
  el('val-fontSize').textContent = settings.overlay.fontSize.toString();
  setVal('setting-fontWeight', settings.overlay.fontWeight.toString());
  setVal('setting-color', settings.overlay.color);
  setVal('setting-opacity', settings.overlay.opacity.toString());
  el('val-opacity').textContent = settings.overlay.opacity.toString();
  setVal('setting-alignment', settings.overlay.alignment);
  setVal('setting-textEffect', settings.overlay.textEffect || 'stroke');
  
  // Lyrics
  setChecked('setting-showPrevious', settings.overlay.showPrevious);
  setChecked('setting-showNext', settings.overlay.showNext);
  setChecked('setting-animation', settings.overlay.animation);
  setVal('setting-lyricsOffsetMs', settings.overlay.lyricsOffsetMs.toString());
  
  // Behavior
  setChecked('setting-alwaysOnTop', settings.behavior.alwaysOnTop);
  setChecked('setting-clickThrough', settings.behavior.clickThrough);
  setChecked('setting-autoShow', settings.behavior.autoShow);
  setChecked('setting-startWithWindows', settings.behavior.startWithWindows);
}

// Event Listeners
document.addEventListener('DOMContentLoaded', async () => {
  el('version').textContent = await window.settingsAPI.getVersion();
  
  const status = await window.settingsAPI.getSpotifyStatus();
  updateSpotifyStatus(status);
  
  await loadSettings();
  
  window.settingsAPI.onSpotifyStatusChange(updateSpotifyStatus);
});

async function applyLiveOverlayUpdate() {
  const overlay: Partial<OverlaySettings> = {
    positionPreset: val('setting-positionPreset') as any,
    fontFamily: val('setting-fontFamily'),
    fontSize: parseInt(val('setting-fontSize'), 10),
    fontWeight: parseInt(val('setting-fontWeight'), 10),
    color: val('setting-color'),
    opacity: parseFloat(val('setting-opacity')),
    alignment: val('setting-alignment') as 'left' | 'center' | 'right',
    textEffect: val('setting-textEffect') as any,
    showPrevious: checked('setting-showPrevious'),
    showNext: checked('setting-showNext'),
    animation: checked('setting-animation'),
    lyricsOffsetMs: parseInt(val('setting-lyricsOffsetMs'), 10) || 0
  };
  await window.settingsAPI.updateOverlaySettings(overlay);
}

el('setting-fontSize').addEventListener('input', (e) => {
  el('val-fontSize').textContent = (e.target as HTMLInputElement).value;
  applyLiveOverlayUpdate();
});

el('setting-opacity').addEventListener('input', (e) => {
  el('val-opacity').textContent = (e.target as HTMLInputElement).value;
  applyLiveOverlayUpdate();
});

['setting-fontFamily', 'setting-fontWeight', 'setting-color', 'setting-alignment', 'setting-textEffect', 'setting-positionPreset', 'setting-showPrevious', 'setting-showNext', 'setting-animation'].forEach(id => {
  const elem = el(id);
  if (elem) elem.addEventListener('change', applyLiveOverlayUpdate);
});

const btnMin = el('btn-win-minimize');
if (btnMin) btnMin.addEventListener('click', () => window.settingsAPI.minimizeWindow());

const btnClose = el('btn-win-close');
if (btnClose) btnClose.addEventListener('click', () => window.settingsAPI.closeWindow());

btnLogin.addEventListener('click', () => window.settingsAPI.spotifyLogin());
btnLogout.addEventListener('click', () => window.settingsAPI.spotifyLogout());

el('btn-save').addEventListener('click', async () => {
  const overlay: Partial<OverlaySettings> = {
    positionPreset: val('setting-positionPreset') as any,
    fontFamily: val('setting-fontFamily'),
    fontSize: parseInt(val('setting-fontSize'), 10),
    fontWeight: parseInt(val('setting-fontWeight'), 10),
    color: val('setting-color'),
    opacity: parseFloat(val('setting-opacity')),
    alignment: val('setting-alignment') as 'left' | 'center' | 'right',
    textEffect: val('setting-textEffect') as any,
    showPrevious: checked('setting-showPrevious'),
    showNext: checked('setting-showNext'),
    animation: checked('setting-animation'),
    lyricsOffsetMs: parseInt(val('setting-lyricsOffsetMs'), 10)
  };
  
  const behavior: Partial<BehaviorSettings> = {
    alwaysOnTop: checked('setting-alwaysOnTop'),
    clickThrough: checked('setting-clickThrough'),
    autoShow: checked('setting-autoShow'),
    startWithWindows: checked('setting-startWithWindows')
  };
  
  await window.settingsAPI.updateSettings({ overlay: overlay as OverlaySettings, behavior: behavior as BehaviorSettings });
});

el('btn-reset-pos').addEventListener('click', () => window.settingsAPI.resetPosition());
el('btn-reset-all').addEventListener('click', async () => {
  if (confirm('Are you sure you want to reset all settings to default?')) {
    await window.settingsAPI.resetSettings();
    await loadSettings();
  }
});
