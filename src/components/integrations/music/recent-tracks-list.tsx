'use client';

import { useMemo } from 'react';
import type { MusicTrack, RecentResponse } from '@/lib/music/types';
import { usePolledFetch } from '@/lib/hooks/use-polled-fetch';
import { MUSIC_POLL_INTERVAL_MS } from '@/lib/constants';
import { formatRelative } from '@/lib/utils';
import { coverThumb } from '@/lib/cover-thumb';
import { LoadingImage } from '@/components/ui/loading-image';
import { CoverFallback } from '@/components/ui/cover-fallback';

/**
 * Cover wall of recent plays. `limit` is the number of tracks fetched; the first one is dropped
 * because the Now/last played card above already shows it. Tiles past the sixth only show on
 * large screens, where the wall sits beside the top tracks list.
 */
export function RecentTracksList({
  initialTracks,
  unavailable: initialUnavailable = false,
  limit,
}: {
  initialTracks: MusicTrack[];
  unavailable?: boolean;
  limit: number;
}) {
  const initialData = useMemo<RecentResponse>(
    () => ({ tracks: initialTracks, unavailable: initialUnavailable }),
    [initialTracks, initialUnavailable],
  );
  const data = usePolledFetch<RecentResponse>(
    `/api/music/recent?limit=${limit}`,
    initialData,
    MUSIC_POLL_INTERVAL_MS,
  );
  const tracks = useMemo(() => data.tracks.slice(1), [data.tracks]);

  if (!tracks.length) {
    return (
      <p className="text-muted-foreground text-sm">
        {data.unavailable ? 'Music data is unavailable right now.' : 'No recent tracks.'}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3 [&>li:nth-child(n+7)]:hidden lg:[&>li:nth-child(n+7)]:block">
      {tracks.map((t, i) => (
        <li key={`${t.name}-${t.artist}-${i}`}>
          <a
            href={t.url}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${t.name} by ${t.artist}`}
            className="hud-panel group relative block aspect-square overflow-hidden p-0 outline-none"
          >
            {t.image ? (
              <LoadingImage
                src={coverThumb(t.image, '174s')}
                alt=""
                width={174}
                height={174}
                unoptimized
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <CoverFallback seed={`${t.name}-${t.artist}`} label={t.name} className="size-full" />
            )}
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-2 pt-6 pb-1.5"
            >
              <span className="block truncate text-xs leading-tight font-medium text-white">
                {t.name}
              </span>
              <span
                suppressHydrationWarning
                className="block truncate font-mono text-[11px] leading-tight text-white/70"
              >
                {t.nowPlaying
                  ? 'now'
                  : t.playedAt
                    ? formatRelative(new Date(t.playedAt))
                    : t.artist}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
