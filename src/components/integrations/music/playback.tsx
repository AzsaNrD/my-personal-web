'use client';

import { useEffect, useState } from 'react';
import { Cast, Laptop, Smartphone, Speaker, Tv, type LucideIcon } from 'lucide-react';
import type { MusicPlayback } from '@/lib/music/types';

const DEVICES: Record<string, { label: string; icon: LucideIcon }> = {
  Computer: { label: 'Computer', icon: Laptop },
  Smartphone: { label: 'Phone', icon: Smartphone },
  Tablet: { label: 'Tablet', icon: Smartphone },
  Speaker: { label: 'Speaker', icon: Speaker },
  TV: { label: 'TV', icon: Tv },
};

function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Small chip saying where the music is playing: the device's own name, or its type if it has none. */
export function DeviceBadge({ type, name }: { type: string; name: string }) {
  const { label, icon: Icon } = DEVICES[type] ?? { label: 'Device', icon: Cast };
  return (
    <span className="text-muted-foreground inline-flex min-w-0 items-center gap-1 font-mono text-[11px] tracking-wider uppercase">
      <Icon size={12} className="shrink-0" aria-hidden />
      <span className="max-w-[11rem] truncate">{name || label}</span>
    </span>
  );
}

/** Wait this long past the end of the track before asking again, so Spotify has moved on. */
const END_GRACE_MS = 1500;

/**
 * Bar that moves on its own between polls. It starts from the position the server read and ticks
 * once a second, so it can drift by a few seconds until the next poll corrects it. Mount it with a
 * new `key` per poll so each fresh sample restarts the count. When the track should have ended it
 * calls `onEnd` once; if the answer still shows the old track, the new sample re-arms this timer.
 */
export function ProgressBar({ playback, onEnd }: { playback: MusicPlayback; onEnd: () => void }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - start), 1000);
    return () => clearInterval(id);
  }, []);

  const { progressMs, durationMs } = playback;

  useEffect(() => {
    const id = setTimeout(onEnd, Math.max(0, durationMs - progressMs) + END_GRACE_MS);
    return () => clearTimeout(id);
  }, [progressMs, durationMs, onEnd]);

  const position = Math.min(progressMs + elapsed, durationMs);

  return (
    <div aria-hidden className="mt-2 flex items-center gap-2 font-mono text-[11px] tabular-nums">
      <span className="text-muted-foreground w-9 shrink-0 text-right">{formatClock(position)}</span>
      <span className="bg-border relative h-1 min-w-0 flex-1 overflow-hidden rounded-full">
        <span
          className="from-primary absolute inset-y-0 left-0 rounded-full bg-gradient-to-r to-[var(--cyan)] transition-[width] duration-1000 ease-linear"
          style={{ width: `${durationMs > 0 ? (position / durationMs) * 100 : 0}%` }}
        />
      </span>
      <span className="text-muted-foreground w-9 shrink-0">{formatClock(durationMs)}</span>
    </div>
  );
}
