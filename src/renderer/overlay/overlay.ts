const container = document.getElementById('lyrics-container') as HTMLElement;
const prevEl = document.getElementById('lyric-previous') as HTMLElement;
const currEl = document.getElementById('lyric-current') as HTMLElement;
const nextEl = document.getElementById('lyric-next') as HTMLElement;
const statusEl = document.getElementById('status-message') as HTMLElement;
const albumCoverEl = document.getElementById('album-cover') as HTMLImageElement;
const taskbarCurrentEl = document.getElementById('taskbar-current') as HTMLElement;
const taskbarNextEl = document.getElementById('taskbar-next') as HTMLElement;

let currentSettings = {
  positionPreset: 'bottom-center' as any,
  fontFamily: 'Segoe UI',
  fontSize: 28,
  fontWeight: 700,
  color: '#ffffff',
  opacity: 1,
  textShadow: true,
  textEffect: 'stroke' as any,
  alignment: 'center',
  showPrevious: true,
  showNext: true,
  animation: true
};

function updateStyles() {
  if (currentSettings.positionPreset === 'taskbar') {
    container.classList.add('taskbar-mode');
  } else {
    container.classList.remove('taskbar-mode');
  }

  container.style.alignItems = currentSettings.alignment === 'left' ? 'flex-start' : currentSettings.alignment === 'right' ? 'flex-end' : 'center';
  container.style.textAlign = currentSettings.alignment;
  container.style.opacity = currentSettings.opacity.toString();
  
  const effectClass = `effect-${currentSettings.textEffect || 'stroke'}`;
  container.classList.remove('effect-stroke', 'effect-shadow', 'effect-glow', 'effect-none');
  container.classList.add(effectClass);
  
  const els = [prevEl, currEl, nextEl, statusEl];
  els.forEach(el => {
    el.style.fontFamily = currentSettings.fontFamily;
    el.style.color = currentSettings.color;
    el.style.textShadow = '';
  });

  currEl.style.fontSize = `${currentSettings.fontSize}px`;
  currEl.style.fontWeight = currentSettings.fontWeight.toString();
  
  const subFontSize = Math.round(currentSettings.fontSize * 0.8);
  prevEl.style.fontSize = `${subFontSize}px`;
  nextEl.style.fontSize = `${subFontSize}px`;
  
  prevEl.style.display = currentSettings.showPrevious ? 'block' : 'none';
  nextEl.style.display = currentSettings.showNext ? 'block' : 'none';
}

function showStatus(message: string) {
  prevEl.classList.add('hidden');
  currEl.classList.add('hidden');
  nextEl.classList.add('hidden');
  statusEl.classList.remove('hidden');
  statusEl.textContent = message;

  if (taskbarCurrentEl) {
    taskbarCurrentEl.textContent = message;
  }
  if (taskbarNextEl) {
    taskbarNextEl.textContent = '';
  }
}

async function initOverlay() {
  try {
    const allSettings = await window.overlayAPI.getSettings();
    if (allSettings?.overlay) {
      currentSettings = { ...currentSettings, ...allSettings.overlay };
      updateStyles();
    }
  } catch (err) {
    console.error('Failed to get overlay settings', err);
  }
}

initOverlay();

function showLyrics() {
  statusEl.classList.add('hidden');
  prevEl.classList.remove('hidden');
  currEl.classList.remove('hidden');
  nextEl.classList.remove('hidden');
}

window.overlayAPI.onSettingsUpdate((settings) => {
  currentSettings = { ...currentSettings, ...settings };
  updateStyles();
});

window.overlayAPI.onPlayerUpdate((state) => {
  if (state?.albumArtUrl && albumCoverEl) {
    albumCoverEl.src = state.albumArtUrl;
    albumCoverEl.classList.remove('hidden');
  }

  if (!state) {
    showStatus('No track playing');
  } else if (!state.isPlaying) {
    showStatus('Paused');
  } else if (!state.trackId) {
    showStatus('No track playing');
  }
});

window.overlayAPI.onLyricsStateUpdate((state: any) => {
  if (!state) return;
  if (state.type === 'loading') {
    showStatus('Loading lyrics...');
  } else if (state.type === 'none') {
    showStatus('No lyrics available');
  } else if (state.type === 'plain') {
    showStatus('Plain lyrics mode\n' + (state.plainText || ''));
    statusEl.classList.add('plain-lyrics');
  } else if (state.type === 'synced') {
    statusEl.classList.remove('plain-lyrics');
    showLyrics();
  }
});

let lastLyricIndex: number = -2;

window.overlayAPI.onLyricsUpdate((lyrics) => {
  if (statusEl.classList.contains('hidden') === false && !statusEl.classList.contains('plain-lyrics')) {
     showLyrics();
  }

  if (taskbarCurrentEl) {
    taskbarCurrentEl.textContent = lyrics.current?.text || '...';
  }
  if (taskbarNextEl) {
    taskbarNextEl.textContent = lyrics.next?.text || '';
  }

  const isIndexChange = lastLyricIndex !== lyrics.currentIndex;
  lastLyricIndex = lyrics.currentIndex;

  if (isIndexChange && currentSettings.animation) {
    // Reset keyframe animation classes
    currEl.classList.remove('animate-current');
    prevEl.classList.remove('animate-prev');
    nextEl.classList.remove('animate-next');

    // Update text content
    prevEl.textContent = lyrics.previous?.text || '';
    currEl.textContent = lyrics.current?.text || '...';
    nextEl.textContent = lyrics.next?.text || '';

    // Force reflow so animation restarts cleanly
    void currEl.offsetWidth;

    // Apply keyframe animation classes
    currEl.className = 'lyric-line lyric-current animate-current';
    prevEl.className = 'lyric-line lyric-previous animate-prev';
    nextEl.className = 'lyric-line lyric-next animate-next';
  } else {
    // Keep text updated without re-triggering animation
    prevEl.textContent = lyrics.previous?.text || '';
    currEl.textContent = lyrics.current?.text || '...';
    nextEl.textContent = lyrics.next?.text || '';

    if (!currentSettings.animation) {
      currEl.className = 'lyric-line lyric-current';
      prevEl.className = 'lyric-line lyric-previous';
      nextEl.className = 'lyric-line lyric-next';
    }
  }
});
