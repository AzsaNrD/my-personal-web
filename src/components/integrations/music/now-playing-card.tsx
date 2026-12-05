'use client';

import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { coverThumb } from '@/lib/cover-thumb';
import { Visualizer } from '@/components/ui/visualizer';
import type { MusicTrack, NowResponse } from '@/lib/music/types';
import { usePolledFetchState } from '@/lib/hooks/use-polled-fetch';
import { MUSIC_POLL_INTERVAL_MS } from '@/lib/constants';
import { LoadingImage } from '@/components/ui/loading-image';
import { CoverFallback } from '@/components/ui/cover-fallback';
import { DeviceBadge, ProgressBar } from '@/components/integrations/music/playback';
import { UpdatedAgo } from '@/components/ui/updated-ago';
import { Tilt } from '@/components/ui/tilt';

export function NowPlayingCard({
  initialTrack,
  unavailable: initialUnavailable = false,
}: {
  initialTrack: MusicTrack | null;
  unavailable?: boolean;
}) {
  const {
    data: { track, unavailable },
    updatedAt,
    refresh,
  } = usePolledFetchState<NowResponse>(
    '/api/music/now',
    { track: initialTrack, unavailable: initialUnavailable },
    MUSIC_POLL_INTERVAL_MS,
    { fetchOnMount: true },
  );

  if (!track) {
    return (
      <p className="text-muted-foreground border-border rounded-xl border border-dashed p-6 text-sm">
        {unavailable ? 'Music data is unavailable right now.' : 'No recent track found.'}
      </p>
    );
  }

  return (
    <Tilt max={3}>
      <a
        href={track.url}
        target="_blank"
        rel="noreferrer noopener"
        className={cn(
          'hud-panel hud-corners group flex items-center gap-4 p-4 outline-none',
          track.nowPlaying && 'pb-9',
        )}
      >
        {track.nowPlaying ? (
          <>
            {/* Soft theme-coloured wash and the level-bar strip; clipped here so the corner brackets stay visible. */}
            <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
              <span className="from-primary/10 absolute inset-0 bg-gradient-to-r via-[var(--cyan)]/5 to-transparent" />
              <Visualizer className="absolute inset-x-4 bottom-0 h-6 opacity-70 dark:opacity-50" />
            </span>
          </>
        ) : null}
        <span
          className={cn(
            'relative inline-flex shrink-0 rounded-lg',
            track.nowPlaying && 'np-ring p-[3px] shadow-[0_0_28px_-6px_var(--glow-strong)]',
          )}
        >
          {track.image ? (
            <LoadingImage
              src={coverThumb(track.image, '174s')}
              alt={`${track.name} cover`}
              width={80}
              height={80}
              unoptimized
              priority
              className="size-20 shrink-0 rounded-md object-cover sm:size-24"
            />
          ) : (
            <CoverFallback
              seed={`${track.name}-${track.artist}`}
              label={track.name}
              className="size-20 rounded-md sm:size-24"
            />
          )}
        </span>
        <div className="relative min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            {track.nowPlaying ? (
              <span className="text-primary inline-flex items-center gap-2">
                <span aria-hidden className="bg-primary ping-dot relative size-2 rounded-full" />
                <span className="font-mono text-[11px] tracking-wider uppercase">now playing</span>
              </span>
            ) : (
              <span className="text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
                last played
              </span>
            )}
            {track.playback ? (
              <DeviceBadge type={track.playback.deviceType} name={track.playback.deviceName} />
            ) : null}
            {track.nowPlaying ? (
              <UpdatedAgo at={updatedAt} className="sm:ml-auto" />
            ) : (
              <UpdatedAgo
                at={track.playedAt ? new Date(track.playedAt).getTime() : null}
                label=""
                className="sm:ml-auto"
              />
            )}
          </div>
          <p className="text-foreground group-hover:text-primary mt-1 truncate text-base font-semibold transition-colors">
            {track.name}
          </p>
          <p className="text-muted-foreground truncate text-sm">
            {track.artist}
            {track.album ? ` · ${track.album}` : ''}
          </p>
          {track.playback ? (
            <ProgressBar
              key={`${track.url}-${updatedAt}`}
              playback={track.playback}
              onEnd={refresh}
            />
          ) : null}
        </div>
        <ExternalLink size={16} className="text-muted-foreground relative shrink-0" aria-hidden />
      </a>
    </Tilt>
  );
}
