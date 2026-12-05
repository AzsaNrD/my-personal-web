import type { MusicProvider, MusicTrack, TopTrack, TopTracks } from '@/lib/music/types';

const BASE_URL = 'https://ws.audioscrobbler.com/2.0/';

type ImageEntry = { '#text': string; size: string };
type RawTrack = {
  name: string;
  artist: { '#text': string } | { name: string } | string;
  album?: { '#text': string };
  url: string;
  image?: ImageEntry[];
  '@attr'?: { nowplaying?: string };
  date?: { uts: string };
  playcount?: string;
};

function pickImage(images: ImageEntry[] | undefined): string | null {
  if (!images?.length) return null;
  const large = images.find((i) => i.size === 'large')?.['#text'];
  const xlarge = images.find((i) => i.size === 'extralarge')?.['#text'];
  const url = xlarge || large || images[images.length - 1]?.['#text'];
  if (!url) return null;
  if (url.includes('2a96cbd8b46e442fc41c2b86b821562f')) return null;
  return url;
}

function getArtist(artist: RawTrack['artist']): string {
  if (typeof artist === 'string') return artist;
  if ('#text' in artist) return artist['#text'];
  if ('name' in artist) return artist.name;
  return '';
}

function normalize(raw: RawTrack): MusicTrack {
  return {
    name: raw.name,
    artist: getArtist(raw.artist),
    album: raw.album?.['#text'] ?? '',
    url: raw.url,
    image: pickImage(raw.image),
    nowPlaying: raw['@attr']?.nowplaying === 'true',
    playedAt: raw.date?.uts ? new Date(Number(raw.date.uts) * 1000).toISOString() : null,
  };
}

function credentials() {
  const apiKey = process.env.LASTFM_API_KEY;
  const user = process.env.LASTFM_USERNAME;
  return apiKey && user ? { apiKey, user } : null;
}

function buildUrl(method: string, params: Record<string, string> = {}) {
  const creds = credentials();
  if (!creds) throw new Error('LASTFM_API_KEY or LASTFM_USERNAME not set');
  const url = new URL(BASE_URL);
  url.searchParams.set('method', method);
  url.searchParams.set('user', creds.user);
  url.searchParams.set('api_key', creds.apiKey);
  url.searchParams.set('format', 'json');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return url.toString();
}

async function lastfmFetch<T>(url: string, revalidate: number): Promise<T> {
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`Last.fm ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

async function recentTracks(limit: number): Promise<MusicTrack[]> {
  const url = buildUrl('user.getrecenttracks', { limit: String(limit) });
  const data = await lastfmFetch<{ recenttracks: { track: RawTrack[] | RawTrack } }>(url, 30);
  const tracks = data.recenttracks?.track ?? [];
  return (Array.isArray(tracks) ? tracks : [tracks]).map(normalize);
}

async function getTrackImage(artist: string, track: string): Promise<string | null> {
  const creds = credentials();
  if (!creds) return null;
  const url = new URL(BASE_URL);
  url.searchParams.set('method', 'track.getInfo');
  url.searchParams.set('artist', artist);
  url.searchParams.set('track', track);
  url.searchParams.set('api_key', creds.apiKey);
  url.searchParams.set('format', 'json');
  try {
    const data = await lastfmFetch<{ track?: { album?: { image?: ImageEntry[] } } }>(
      url.toString(),
      3600,
    );
    return pickImage(data.track?.album?.image);
  } catch {
    return null;
  }
}

export const lastfm: MusicProvider = {
  name: 'lastfm',
  isConfigured: () => credentials() !== null,

  async getNowPlaying() {
    return (await recentTracks(1))[0] ?? null;
  },

  getRecentTracks: recentTracks,

  async getTopTracks(limit): Promise<TopTracks> {
    const url = buildUrl('user.gettoptracks', { period: '7day', limit: String(limit) });
    const data = await lastfmFetch<{ toptracks: { track: RawTrack[] | RawTrack } }>(url, 1800);
    const raw = data.toptracks?.track ?? [];
    const tracks: TopTrack[] = await Promise.all(
      (Array.isArray(raw) ? raw : [raw]).map(async (t) => {
        const track = { ...normalize(t), playcount: Number(t.playcount ?? 0) };
        return track.image
          ? track
          : { ...track, image: await getTrackImage(track.artist, track.name) };
      }),
    );
    return { tracks, period: 'last 7 days' };
  },
};
