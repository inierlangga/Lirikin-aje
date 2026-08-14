import { LyricsState } from '../../shared/types';

export class LyricsCache {
  private cache: Map<string, LyricsState>;
  private readonly MAX_ENTRIES = 100;

  constructor() {
    this.cache = new Map<string, LyricsState>();
  }

  private generateKey(trackId: string | null, artist: string, title: string, durationMs: number): string {
    if (trackId) {
      return trackId;
    }
    return `${artist}::${title}::${durationMs}`;
  }

  public get(trackId: string | null, artist: string, title: string, durationMs: number): LyricsState | null {
    const key = this.generateKey(trackId, artist, title, durationMs);
    
    if (this.cache.has(key)) {
      const state = this.cache.get(key)!;
      // LRU logic: remove and re-insert to move to the end (most recently used)
      this.cache.delete(key);
      this.cache.set(key, state);
      return state;
    }
    
    return null;
  }

  public set(trackId: string | null, artist: string, title: string, durationMs: number, state: LyricsState): void {
    const key = this.generateKey(trackId, artist, title, durationMs);
    
    // If it exists, remove it first to update its position
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    
    this.cache.set(key, state);
    
    // Enforce size limit (evict least recently used / first item)
    if (this.cache.size > this.MAX_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }
  }

  public clear(): void {
    this.cache.clear();
  }
}
