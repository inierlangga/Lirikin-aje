import { app, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { AuthTokens } from '../../shared/types';
import { getAuthTokens, setAuthTokens } from '../store';

let clientId = '';
let currentCodeVerifier = '';

const REDIRECT_URI = 'spotify-lyrics-overlay://callback';
const SCOPES = 'user-read-currently-playing user-read-playback-state';

export function loadEnv(): void {
  try {
    const candidates = [
      path.join(app.getAppPath(), '.env'),
      path.join(process.cwd(), '.env'),
      path.join(path.dirname(process.execPath), '.env'),
    ];

    for (const envPath of candidates) {
      if (fs.existsSync(envPath)) {
        const envFile = fs.readFileSync(envPath, 'utf8');
        const lines = envFile.split('\n');
        for (const line of lines) {
          const match = line.match(/^\s*SPOTIFY_CLIENT_ID\s*=\s*(.*)$/);
          if (match?.[1]) {
            clientId = match[1].trim();
            return;
          }
        }
      }
    }
  } catch (error) {
    console.error('Failed to load .env file', error);
  }
}

export function getClientId(): string {
  if (!clientId) {
    loadEnv();
  }
  return clientId || '3d1428f73e1c42cc9f2a6d55ea17f3ab';
}

function generateRandomString(length: number): string {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length);
}

function generateCodeChallenge(verifier: string): string {
  return crypto.createHash('sha256').update(verifier).digest('base64url');
}

import { execSync } from 'child_process';

export function registerProtocolHandler(): void {
  if (app.isPackaged) {
    app.setAsDefaultProtocolClient('spotify-lyrics-overlay');
  } else {
    if (process.platform === 'win32') {
      try {
        const execPath = process.execPath;
        const appPath = path.resolve('.');
        const cmd = `"${execPath}" "${appPath}" "%1"`;
        execSync(`reg add "HKCU\\Software\\Classes\\spotify-lyrics-overlay\\shell\\open\\command" /ve /d "${cmd}" /f`, { windowsHide: true });
        execSync(`reg add "HKCU\\Software\\Classes\\spotify-lyrics-overlay" /v "URL Protocol" /d "" /f`, { windowsHide: true });
      } catch (err) {
        console.error('Failed to set dev protocol in registry:', err);
      }
    } else {
      app.setAsDefaultProtocolClient('spotify-lyrics-overlay', process.execPath, [path.resolve('.')]);
    }
  }
}

export async function startLogin(): Promise<void> {
  registerProtocolHandler();

  const id = getClientId();
  if (!id) {
    throw new Error('Spotify Client ID is not set. Check your .env file.');
  }

  currentCodeVerifier = generateRandomString(64);
  const codeChallenge = generateCodeChallenge(currentCodeVerifier);

  const authUrl = new URL('https://accounts.spotify.com/authorize');
  authUrl.searchParams.append('client_id', id);
  authUrl.searchParams.append('response_type', 'code');
  authUrl.searchParams.append('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.append('code_challenge_method', 'S256');
  authUrl.searchParams.append('code_challenge', codeChallenge);
  authUrl.searchParams.append('scope', SCOPES);

  await shell.openExternal(authUrl.toString());
}

export async function handleCallback(url: string): Promise<boolean> {
  const parsedUrl = new URL(url);
  const code = parsedUrl.searchParams.get('code');
  const error = parsedUrl.searchParams.get('error');

  if (error) {
    console.error('Spotify auth error:', error);
    return false;
  }

  if (!code) {
    return false;
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: getClientId(),
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: currentCodeVerifier,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Failed to exchange code: ${response.status} ${errorText}`);
      return false;
    }

    const data = await response.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };

    const tokens: AuthTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + data.expires_in * 1000,
    };

    setAuthTokens(tokens);
    return true;
  } catch (err) {
    console.error('Failed to handle Spotify callback:', err);
    return false;
  }
}

export async function refreshAccessToken(): Promise<void> {
  const tokens = getAuthTokens();
  if (!tokens?.refreshToken) {
    logout();
    return;
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: getClientId(),
        grant_type: 'refresh_token',
        refresh_token: tokens.refreshToken,
      }),
    });

    if (!response.ok) {
      logout();
      return;
    }

    const data = await response.json() as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };

    const newTokens: AuthTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || tokens.refreshToken,
      expiresAt: Date.now() + data.expires_in * 1000,
    };

    setAuthTokens(newTokens);
  } catch (err) {
    console.error('Error refreshing token:', err);
    logout();
  }
}

export async function getAccessToken(): Promise<string | null> {
  const tokens = getAuthTokens();
  if (!tokens) return null;

  if (Date.now() >= tokens.expiresAt) {
    await refreshAccessToken();
    const newTokens = getAuthTokens();
    return newTokens ? newTokens.accessToken : null;
  }

  return tokens.accessToken;
}

export function logout(): void {
  setAuthTokens(null);
}

export function isLoggedIn(): boolean {
  return getAuthTokens() !== null;
}
