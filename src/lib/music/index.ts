import { unstable_rethrow } from 'next/navigation';
import { lastfm } from '@/lib/music/lastfm';
import { spotify } from '@/lib/music/spotify';
import type { MusicProvider } from '@/lib/music/types';

export type { MusicTrack, TopTrack, TopTracks } from '@/lib/music/types';

const REGISTRY: Record<string, MusicProvider> = { spotify, lastfm };

/** `MUSIC_PROVIDERS=spotify,lastfm` is the order to try them in. Switching source is an env change. */
function activeProviders(): MusicProvider[] {
  const names = (process.env.MUSIC_PROVIDERS ?? 'spotify,lastfm')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  return names.flatMap((name) => {
    const provider = REGISTRY[name];
    return provider?.isConfigured() ? [provider] : [];
  });
}

/**
 * Runs `read` on each provider in order and returns the first answer. An empty answer still counts
 * as an answer: only a thrown error moves on to the next provider.
 */
async function fromFirstWorking<T>(read: (provider: MusicProvider) => Promise<T>): Promise<T> {
  const providers = activeProviders();
  if (!providers.length) {
    throw new Error('No music provider is configured. Check MUSIC_PROVIDERS and its env vars.');
  }
  let lastError: unknown;
  for (const provider of providers) {
    try {
      return await read(provider);
    } catch (error) {
      unstable_rethrow(error); // Next's own signals (e.g. a dynamic render) are not provider failures.
      lastError = error;
      console.error(`[music/${provider.name}]`, error);
    }
  }
  throw new Error('Every music provider failed.', { cause: lastError });
}

export const getNowPlaying = () => fromFirstWorking((p) => p.getNowPlaying());
export const getRecentTracks = (limit: number) => fromFirstWorking((p) => p.getRecentTracks(limit));
export const getTopTracks = (limit: number) => fromFirstWorking((p) => p.getTopTracks(limit));
