export interface LRCLIBResult {
  type: 'synced' | 'plain' | 'none';
  syncedLyrics: string | null;
  plainLyrics: string | null;
}

const BASE_URL = 'https://lrclib.net/api';
const USER_AGENT = 'SpotifyLyricsOverlay/1.0.0 (https://github.com/user/spotify-lyrics-overlay)';

export async function fetchLyrics(
  title: string,
  artist: string,
  album: string,
  durationMs: number
): Promise<LRCLIBResult> {
  const headers = {
    'User-Agent': USER_AGENT
  };

  const durationSec = Math.floor(durationMs / 1000);
  
  try {
    // 1. Try exact match using /get
    const getUrl = new URL(`${BASE_URL}/get`);
    getUrl.searchParams.append('track_name', title);
    getUrl.searchParams.append('artist_name', artist);
    getUrl.searchParams.append('album_name', album);
    getUrl.searchParams.append('duration', durationSec.toString());
    
    const getResponse = await fetch(getUrl.toString(), { headers });
    
    if (getResponse.ok) {
      const data = await getResponse.json();
      return processLRCLIBResponse(data);
    }
    
    // 2. Try search fallback using /search
    const searchUrl = new URL(`${BASE_URL}/search`);
    searchUrl.searchParams.append('track_name', title);
    searchUrl.searchParams.append('artist_name', artist);
    
    const searchResponse = await fetch(searchUrl.toString(), { headers });
    
    if (searchResponse.ok) {
      const results = await searchResponse.json();
      if (Array.isArray(results) && results.length > 0) {
        return processLRCLIBResponse(results[0]);
      }
    }
    
    return { type: 'none', syncedLyrics: null, plainLyrics: null };
  } catch (error) {
    console.error('Error fetching lyrics from LRCLIB:', error);
    return { type: 'none', syncedLyrics: null, plainLyrics: null };
  }
}

function processLRCLIBResponse(data: any): LRCLIBResult {
  const syncedLyrics = typeof data.syncedLyrics === 'string' && data.syncedLyrics.trim() ? data.syncedLyrics : null;
  const plainLyrics = typeof data.plainLyrics === 'string' && data.plainLyrics.trim() ? data.plainLyrics : null;
  
  if (syncedLyrics) {
    return { type: 'synced', syncedLyrics, plainLyrics };
  } else if (plainLyrics) {
    return { type: 'plain', syncedLyrics, plainLyrics };
  } else {
    return { type: 'none', syncedLyrics: null, plainLyrics: null };
  }
}
