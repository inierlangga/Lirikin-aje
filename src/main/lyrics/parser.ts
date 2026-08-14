import { LyricLine } from '../../shared/types';

/**
 * Parses LRC format string into an array of LyricLine objects.
 * Handles multiple timestamps per line, ignores metadata, and sorts by time.
 */
export function parseLRC(lrcContent: string): LyricLine[] {
  const lines = lrcContent.split(/\r?\n/);
  const lyrics: LyricLine[] = [];
  
  // Regex to match timestamps like [mm:ss.xx], [mm:ss.xxx], [mm:ss], [m:ss.xx]
  // Note: /g allows finding multiple timestamps on the same line
  const timeRegex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  
  for (const line of lines) {
    const timeMatches = [...line.matchAll(timeRegex)];
    
    // If no timestamps, might be metadata or empty line, skip
    if (timeMatches.length === 0) continue;
    
    // Extract text by removing all timestamps
    const text = line.replace(timeRegex, '').trim();
    
    // Skip empty lines after stripping whitespace
    if (text === '') continue;
    
    // Process all timestamps for this line
    for (const match of timeMatches) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      let milliseconds = 0;
      
      if (match[3]) {
        // Handle variable length milliseconds (e.g., .2 -> 200, .25 -> 250, .256 -> 256)
        let msStr = match[3];
        if (msStr.length === 1) msStr += '00';
        else if (msStr.length === 2) msStr += '0';
        milliseconds = parseInt(msStr.substring(0, 3), 10);
      }
      
      const time = minutes * 60000 + seconds * 1000 + milliseconds;
      
      if (!isNaN(time)) {
        lyrics.push({ time, text });
      }
    }
  }
  
  // Sort by time ascending
  return lyrics.sort((a, b) => a.time - b.time);
}

/**
 * Parses plain text lyrics, assigning sequential indices as time (0, 1, 2, ...).
 */
export function parsePlainLyrics(plainText: string): LyricLine[] {
  const lines = plainText.split(/\r?\n/);
  const lyrics: LyricLine[] = [];
  
  for (const line of lines) {
    const text = line.trim();
    if (text !== '') {
      lyrics.push({ time: lyrics.length, text });
    }
  }
  
  return lyrics;
}
