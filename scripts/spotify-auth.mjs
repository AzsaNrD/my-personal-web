// One-time login that fetches a Spotify refresh token and saves it to .env.local.
// Run: npm run spotify:auth   (needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local)
//
// The redirect URI below must be listed in the Spotify dashboard exactly as written.
// The token is written to the file and never printed.
import { exec } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = 'user-read-currently-playing user-read-recently-played user-top-read';
const ENV_FILE = '.env.local';
const TIMEOUT_MS = 5 * 60 * 1000;

const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error('Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local first.');
  process.exit(1);
}

const state = randomBytes(16).toString('hex');
const authorizeUrl = new URL('https://accounts.spotify.com/authorize');
authorizeUrl.search = new URLSearchParams({
  response_type: 'code',
  client_id: clientId,
  redirect_uri: REDIRECT_URI,
  scope: SCOPES,
  state,
}).toString();

function openBrowser(url) {
  const command =
    process.platform === 'win32'
      ? `start "" "${url}"`
      : process.platform === 'darwin'
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(command);
}

async function exchangeCode(code) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed (${res.status}): ${await res.text()}`);
  const { refresh_token: refreshToken, scope } = await res.json();
  if (!refreshToken) throw new Error('Spotify returned no refresh token.');
  return { refreshToken, scope };
}

function saveToken(token) {
  let env = '';
  try {
    env = readFileSync(ENV_FILE, 'utf8');
  } catch {
    // No file yet: it is created below.
  }
  const line = `SPOTIFY_REFRESH_TOKEN=${token}`;
  const next = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(env)
    ? env.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
    : `${env}${env && !env.endsWith('\n') ? '\n' : ''}${line}\n`;
  writeFileSync(ENV_FILE, next);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', REDIRECT_URI);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end();
    return;
  }
  const finish = (status, message, code) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }).end(message);
    server.close();
    process.exit(code);
  };
  if (url.searchParams.get('state') !== state) finish(400, 'State mismatch. Try again.', 1);
  const denied = url.searchParams.get('error');
  if (denied) finish(400, `Spotify said: ${denied}`, 1);
  try {
    const { refreshToken, scope } = await exchangeCode(url.searchParams.get('code') ?? '');
    saveToken(refreshToken);
    console.log(`Saved SPOTIFY_REFRESH_TOKEN to ${ENV_FILE}. Granted scopes: ${scope}`);
    finish(200, 'Done. You can close this tab.', 0);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    finish(500, 'Failed. See the terminal.', 1);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Opening Spotify login. If no browser opens, visit:\n' + authorizeUrl.toString());
  openBrowser(authorizeUrl.toString());
});

setTimeout(() => {
  console.error('Timed out waiting for the Spotify login.');
  process.exit(1);
}, TIMEOUT_MS).unref();
