import { LyricLine, SyncedLyric } from '../../shared/types';

function isSorted(lyrics: LyricLine[]): boolean {
  for (let i = 1; i < lyrics.length; i++) {
    if (lyrics[i].time < lyrics[i - 1].time) {
      return false;
    }
  }
  return true;
}

export function findCurrentLyric(progressMs: number, lyrics: LyricLine[], offsetMs: number = 0): SyncedLyric {
  if (!lyrics || lyrics.length === 0) {
    return {
      currentIndex: -1,
      current: null,
      previous: null,
      next: null
    };
  }

  // Ensure lyrics are sorted by time
  let sortedLyrics = lyrics;
  if (!isSorted(lyrics)) {
    sortedLyrics = [...lyrics].sort((a, b) => a.time - b.time);
  }

  const adjustedTime = progressMs + offsetMs;

  if (adjustedTime < sortedLyrics[0].time) {
    return {
      currentIndex: -1,
      current: null,
      previous: null,
      next: sortedLyrics[0]
    };
  }

  if (adjustedTime >= sortedLyrics[sortedLyrics.length - 1].time) {
    const lastIdx = sortedLyrics.length - 1;
    return {
      currentIndex: lastIdx,
      current: sortedLyrics[lastIdx],
      previous: lastIdx > 0 ? sortedLyrics[lastIdx - 1] : null,
      next: null
    };
  }

  // Binary search for O(log n) efficiency
  let left = 0;
  let right = sortedLyrics.length - 1;
  let resultIndex = -1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (sortedLyrics[mid].time <= adjustedTime) {
      resultIndex = mid;
      left = mid + 1; // Look for a later line that also satisfies the condition
    } else {
      right = mid - 1;
    }
  }

  return {
    currentIndex: resultIndex,
    current: sortedLyrics[resultIndex],
    previous: resultIndex > 0 ? sortedLyrics[resultIndex - 1] : null,
    next: resultIndex < sortedLyrics.length - 1 ? sortedLyrics[resultIndex + 1] : null
  };
}
