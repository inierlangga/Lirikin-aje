const container = document.getElementById('lyrics-container') as HTMLElement;
const prevEl = document.getElementById('lyric-previous') as HTMLElement;
const currEl = document.getElementById('lyric-current') as HTMLElement;
const nextEl = document.getElementById('lyric-next') as HTMLElement;
const statusEl = document.getElementById('status-message') as HTMLElement;

let currentSettings = {
  fontFamily: 'Segoe UI',
  fontSize: 28,
  fontWeight: 700,
  color: '#ffffff',
  opacity: 1,
  textShadow: true,
  alignment: 'center',
  showPrevious: true,
  showNext: true,
  animation: true
};

function updateStyles() {
  container.style.alignItems = currentSettings.alignment === 'left' ? 'flex-start' : currentSettings.alignment === 'right' ? 'flex-end' : 'center';
  container.style.textAlign = currentSettings.alignment;
  container.style.opacity = currentSettings.opacity.toString();
  
  const els = [prevEl, currEl, nextEl, statusEl];
  els.forEach(el => {
    el.style.fontFamily = currentSettings.fontFamily;
    el.style.color = currentSettings.color;
    el.style.textShadow = currentSettings.textShadow ? '2px 2px 4px rgba(0, 0, 0, 0.7)' : 'none';
  });

  currEl.style.fontSize = `${currentSettings.fontSize}px`;
  currEl.style.fontWeight = currentSettings.fontWeight.toString();
  
  prevEl.style.fontSize = `${Math.max(12, currentSettings.fontSize - 8)}px`;
  nextEl.style.fontSize = `${Math.max(12, currentSettings.fontSize - 8)}px`;
  
  prevEl.style.display = currentSettings.showPrevious ? 'block' : 'none';
  nextEl.style.display = currentSettings.showNext ? 'block' : 'none';
}

function showStatus(message: string) {
  prevEl.classList.add('hidden');
  currEl.classList.add('hidden');
  nextEl.classList.add('hidden');
  statusEl.classList.remove('hidden');
  statusEl.textContent = message;
}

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
  if (!state.isPlaying) {
    showStatus('Paused');
  } else if (!state.trackId) {
    showStatus('No track playing');
  }
});

window.overlayAPI.onLyricsStateUpdate((state) => {
  if (state.type === 'none') {
    showStatus('No lyrics available');
  } else if (state.type === 'plain') {
    showStatus('Plain lyrics mode\n' + (state.plainText || ''));
    statusEl.classList.add('plain-lyrics');
  } else {
    statusEl.classList.remove('plain-lyrics');
  }
});

window.overlayAPI.onLyricsUpdate((lyrics) => {
  if (statusEl.classList.contains('hidden') === false && !statusEl.classList.contains('plain-lyrics')) {
     showLyrics();
  }
  
  if (currentSettings.animation) {
    currEl.classList.remove('lyric-entering');
    void currEl.offsetWidth; // trigger reflow
    currEl.classList.add('lyric-entering');
    setTimeout(() => currEl.classList.remove('lyric-entering'), 50);
  }

  prevEl.textContent = lyrics.previous?.text || '';
  currEl.textContent = lyrics.current?.text || '...';
  nextEl.textContent = lyrics.next?.text || '';
  
  prevEl.className = `lyric-line lyric-previous`;
  currEl.className = `lyric-line lyric-current`;
  nextEl.className = `lyric-line lyric-next`;
});
