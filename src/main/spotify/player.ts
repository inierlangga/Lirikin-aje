import { EventEmitter } from 'events';
import { spotifyFetch } from './client';
import { PlayerState } from '../../shared/types';

export class SpotifyPlayer extends EventEmitter {
  private pollInterval: NodeJS.Timeout | null = null;
  private progressInterval: NodeJS.Timeout | null = null;
  private lastState: PlayerState | null = null;
  private currentProgressMs: number = 0;
  private lastUpdateTimestamp: number = 0;
  private isPlaying: boolean = false;

  constructor() {
    super();
  }

  public startPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    this.lastState = null; // Reset to force event emission on fresh start
    this.poll(); // initial poll
    this.pollInterval = setInterval(() => this.poll(), 1500);
    this.startProgressInterpolation();
  }

  public stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.stopProgressInterpolation();
  }

  public getCurrentState(): PlayerState | null {
    if (!this.lastState) return null;
    return {
      ...this.lastState,
      progressMs: this.currentProgressMs,
    };
  }

  private startProgressInterpolation(): void {
    if (this.progressInterval) return;
    
    this.lastUpdateTimestamp = Date.now();
    this.progressInterval = setInterval(() => {
      if (this.isPlaying && this.lastState) {
        const now = Date.now();
        const delta = now - this.lastUpdateTimestamp;
        this.currentProgressMs += delta;
        this.lastUpdateTimestamp = now;

        // Cap at duration
        if (this.currentProgressMs > this.lastState.durationMs) {
          this.currentProgressMs = this.lastState.durationMs;
        }
      } else {
        this.lastUpdateTimestamp = Date.now();
      }
    }, 100);
  }

  private stopProgressInterpolation(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  private async poll(): Promise<void> {
    try {
      const fetchStart = Date.now();
      const response = await spotifyFetch('/v1/me/player/currently-playing');
      const networkLatency = Date.now() - fetchStart;
      
      if (response.status === 204) {
        // Nothing is playing
        this.handleEmptyState();
        return;
      }

      if (response.status === 200) {
        const data = await response.json();
        
        if (!data || !data.item) {
          this.handleEmptyState();
          return;
        }

        const newState: PlayerState = {
          trackId: data.item.id || null,
          title: data.item.name || null,
          artist: data.item.artists ? data.item.artists.map((a: any) => a.name).join(', ') : null,
          album: data.item.album ? data.item.album.name : null,
          albumArtUrl: data.item.album && data.item.album.images.length > 0 ? data.item.album.images[0].url : null,
          durationMs: data.item.duration_ms || 0,
          progressMs: (data.progress_ms || 0) + Math.min(1000, Math.floor(networkLatency / 2)),
          isPlaying: data.is_playing || false,
        };

        this.processNewState(newState);
      }
    } catch (error) {
      console.error('Error polling Spotify currently playing:', error);
    }
  }

  private handleEmptyState(): void {
    if (this.lastState !== null) {
      this.lastState = null;
      this.isPlaying = false;
      this.currentProgressMs = 0;
      this.emit('player-state-changed', null);
    }
  }

  private processNewState(newState: PlayerState): void {
    let trackChanged = false;
    let stateChanged = false;

    if (!this.lastState) {
      trackChanged = true;
      stateChanged = true;
    } else {
      if (this.lastState.trackId !== newState.trackId) {
        trackChanged = true;
        stateChanged = true;
      } else {
        if (this.lastState.isPlaying !== newState.isPlaying) {
          stateChanged = true;
        }
        // Check for seek > 3s
        if (Math.abs(this.currentProgressMs - newState.progressMs) > 3000) {
          stateChanged = true;
        }
      }
    }

    this.lastState = newState;
    this.isPlaying = newState.isPlaying;
    this.currentProgressMs = newState.progressMs;
    this.lastUpdateTimestamp = Date.now();

    if (trackChanged) {
      this.emit('track-changed', this.getCurrentState());
    }

    if (stateChanged) {
      this.emit('player-state-changed', this.getCurrentState());
    }
  }
}
