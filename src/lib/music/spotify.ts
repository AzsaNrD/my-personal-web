import type { MusicProvider, MusicTrack, TopTracks } from '@/lib/music/types';

const API_URL = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

const NOW_REVALIDATE = 15;
const RECENT_REVALIDATE = 30;
const TOP_REVALIDATE = 1800;

type SpotifyTrack = {
  name: string;
  duration_ms: number;
  artists: { name: string }[];
  album: { name: string; images: { url: string; width: number | null }[] };
  external_urls?: { spotify?: string };
};

function credentials() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;
  return id && secret && refreshToken ? { id, secret, refreshToken } : null;
}

// One hour access token, kept per server instance and refreshed once even if calls overlap.
let cached: { token: string; expiresAt: number } | null = null;
let refreshing: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const creds = credentials();
  if (!creds)
    throw new Error('SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET or SPOTIFY_REFRESH_TOKEN not set');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      Authorization: `Basic ${Buffer.from(`${creds.id}:${creds.secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: creds.refreshToken }),
  });
  if (!res.ok) throw new Error(`Spotify token ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

function accessToken(): Promise<string> {
  if (cached && cached.expiresAt - Date.now() > 60_000) return Promise.resolve(cached.token);
  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Null when Spotify answers 204: nothing is playing. */
async function spotifyFetch<T>(path: string, revalidate: number): Promise<T | null> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
    next: { revalidate },
  });
  if (res.status === 204) return null;
  if (res.status === 401) cached = null;
  if (!res.ok) throw new Error(`Spotify ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

/** Smallest cover that is at least 300px wide, so it stays sharp at the largest size we draw. */
function pickCover(images: SpotifyTrack['album']['images']): string | null {
  const bySize = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return (bySize.find((i) => (i.width ?? 0) >= 300) ?? bySize.at(-1))?.url ?? null;
}

function normalize(raw: SpotifyTrack, playedAt: string | null, nowPlaying = false): MusicTrack {
  return {
    name: raw.name,
    artist: raw.artists.map((a) => a.name).join(', '),
    album: raw.album.name,
    url: raw.external_urls?.spotify ?? '',
    image: pickCover(raw.album.images),
    nowPlaying,
    playedAt,
  };
}

/** `/me/player` (not `/currently-playing`) is the one that reports the device. Needs user-read-playback-state. */
async function currentlyPlaying(): Promise<MusicTrack | null> {
  const data = await spotifyFetch<{
    is_playing: boolean;
    currently_playing_type: string;
    progress_ms: number | null;
    device: { type: string; name: string } | null;
    item: SpotifyTrack | null;
  }>('/me/player', NOW_REVALIDATE);
  if (!data?.is_playing || data.currently_playing_type !== 'track' || !data.item) return null;
  return {
    ...normalize(data.item, null, true),
    playback: {
      progressMs: data.progress_ms ?? 0,
      durationMs: data.item.duration_ms,
      deviceType: data.device?.type ?? 'Device',
      deviceName: data.device?.name ?? '',
    },
  };
}

async function recentlyPlayed(limit: number): Promise<MusicTrack[]> {
  const data = await spotifyFetch<{ items: { track: SpotifyTrack; played_at: string }[] }>(
    `/me/player/recently-played?limit=${limit}`,
    RECENT_REVALIDATE,
  );
  return (data?.items ?? [])
    .map((item) => normalize(item.track, item.played_at))
    .filter((track) => track.url); // Local files have no Spotify link.
}

export const spotify: MusicProvider = {
  name: 'spotify',
  isConfigured: () => credentials() !== null,

  async getNowPlaying() {
    return (await currentlyPlaying()) ?? (await recentlyPlayed(1))[0] ?? null;
  },

  async getRecentTracks(limit) {
    const [playing, past] = await Promise.all([currentlyPlaying(), recentlyPlayed(limit)]);
    return (playing ? [playing, ...past] : past).slice(0, limit);
  },

  async getTopTracks(limit): Promise<TopTracks> {
    const data = await spotifyFetch<{ items: SpotifyTrack[] }>(
      `/me/top/tracks?time_range=short_term&limit=${limit}`,
      TOP_REVALIDATE,
    );
    return {
      tracks: (data?.items ?? []).map((item) => ({
        ...normalize(item, null),
        playcount: null,
      })),
      period: 'last 4 weeks',
    };
  },
};
