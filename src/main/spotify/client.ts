import { getAccessToken, refreshAccessToken } from './auth';

const BASE_URL = 'https://api.spotify.com';

async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function spotifyFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  let retries = 0;
  const maxRetries = 3;

  while (retries <= maxRetries) {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new Error('No access token available');
    }

    const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${accessToken}`);

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);

      if (response.ok || response.status === 204) {
        return response;
      }

      if (response.status === 401) {
        // Token might be expired, try refreshing once
        if (retries === 0) {
          await refreshAccessToken();
          retries++;
          continue;
        }
        throw new Error('Unauthorized');
      }

      if (response.status === 429) {
        // Rate limited
        const retryAfterStr = response.headers.get('Retry-After');
        const retryAfterMs = retryAfterStr ? parseInt(retryAfterStr, 10) * 1000 : 2000 * Math.pow(2, retries);
        
        await wait(retryAfterMs);
        retries++;
        continue;
      }

      // Exponential backoff for other server errors (500, 502, 503)
      if (response.status >= 500) {
        if (retries < maxRetries) {
          await wait(1000 * Math.pow(2, retries));
          retries++;
          continue;
        }
      }

      return response;
    } catch (error) {
      if (retries < maxRetries) {
        await wait(1000 * Math.pow(2, retries));
        retries++;
        continue;
      }
      throw error;
    }
  }

  throw new Error('Max retries reached for spotifyFetch');
}
