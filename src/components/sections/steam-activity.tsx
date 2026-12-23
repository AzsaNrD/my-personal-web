import { Suspense } from 'react';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import {
  formatPlaytime,
  getRecentSteamGames,
  getSteamPlayer,
  getSteamSummary,
  steamStoreUrl,
  type SteamGame,
  type SteamPlayer,
  type SteamSummary,
} from '@/lib/integrations/steam';
import { SteamGameImage } from '@/components/integrations/steam/steam-game-image';
import { SteamNowPlaying } from '@/components/integrations/steam/steam-now-playing';
import { SteamAvatar } from '@/components/integrations/steam/steam-avatar';
import { PulseLine } from '@/components/ui/pulse-line';
import { cn } from '@/lib/utils';
import { SubLabel } from '@/components/layouts/block-heading';

async function loadAll(): Promise<{
  player: SteamPlayer | null;
  summary: SteamSummary | null;
  recent: SteamGame[];
}> {
  const [player, summary, recent] = await Promise.all([
    getSteamPlayer().catch((error) => {
      console.error('[steam/player]', error);
      return null;
    }),
    getSteamSummary().catch((error) => {
      console.error('[steam/summary]', error);
      return null;
    }),
    getRecentSteamGames(5).catch((error) => {
      console.error('[steam/recent]', error);
      return [] as SteamGame[];
    }),
  ]);
  return { player, summary, recent };
}

function totalPlaytime2W(games: SteamGame[]): number {
  return games.reduce((acc, g) => acc + g.playtime2WeeksMinutes, 0);
}

const STATUS_STYLES: Record<
  SteamPlayer['state'],
  { label: string; dot: string; text: string; ring?: boolean }
> = {
  online: { label: 'Online', dot: 'bg-green-400', text: 'text-green-400', ring: true },
  away: { label: 'Away', dot: 'bg-amber-400', text: 'text-amber-400' },
  snooze: { label: 'Snooze', dot: 'bg-violet-400', text: 'text-violet-400' },
  busy: { label: 'Busy', dot: 'bg-red-400', text: 'text-red-400' },
  'looking-to-trade': { label: 'Looking to trade', dot: 'bg-blue-400', text: 'text-blue-400' },
  'looking-to-play': { label: 'Looking to play', dot: 'bg-cyan-400', text: 'text-cyan-400' },
  offline: { label: 'Offline', dot: 'bg-muted-foreground/40', text: 'text-muted-foreground' },
};

function StatusBadge({ state }: { state: SteamPlayer['state'] }) {
  const style = STATUS_STYLES[state];
  return (
    <span className={`inline-flex items-center gap-1.5 ${style.text}`}>
      <span className="relative flex size-2 shrink-0">
        {style.ring ? (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full ${style.dot} opacity-70`}
          />
        ) : null}
        <span className={`relative inline-flex size-2 rounded-full ${style.dot}`} />
      </span>
      <span className="font-medium">{style.label}</span>
    </span>
  );
}

/** Tailwind needs literal class names, so the desktop column count is looked up. */
const LG_COLS = [
  '',
  'lg:grid-cols-3',
  'lg:grid-cols-3',
  'lg:grid-cols-3',
  'lg:grid-cols-4',
  'lg:grid-cols-5',
];

function RecentGamesGrid({ games }: { games: SteamGame[] }) {
  if (!games.length) {
    return (
      <p className="text-muted-foreground border-border rounded-xl border border-dashed p-4 text-sm">
        No recent activity in the last 2 weeks.
      </p>
    );
  }
  const top = Math.max(...games.map((g) => g.playtime2WeeksMinutes), 1);
  // With an odd count the first card spans both columns below lg, so no card sits alone.
  const spanFirst = games.length % 2 === 1;
  return (
    <ol className={cn('grid grid-cols-2 gap-3', LG_COLS[Math.min(games.length, 5)])}>
      {games.map((g, idx) => {
        const share = Math.max(4, Math.round((g.playtime2WeeksMinutes / top) * 100));
        return (
          <li key={g.appId} className={cn(idx === 0 && spanFirst && 'col-span-2 lg:col-span-1')}>
            <a
              href={steamStoreUrl(g.appId)}
              target="_blank"
              rel="noreferrer noopener"
              className="hud-panel group flex h-full flex-col outline-none"
            >
              <div className="border-border relative aspect-[460/215] overflow-hidden border-b">
                <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
                  <SteamGameImage
                    banner={g.bannerUrl}
                    capsule={g.capsuleUrl}
                    icon={g.iconUrl}
                    name={g.name}
                    width={460}
                    height={215}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className="chamfer-sm bg-background/85 text-primary absolute top-0 left-0 px-2 py-0.5 font-mono text-[11px] font-semibold">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <p className="text-foreground group-hover:text-primary truncate text-sm font-medium transition-colors">
                  {g.name}
                </p>
                <div className="mt-auto flex items-baseline justify-between gap-2 font-mono text-xs">
                  <span className="text-primary font-semibold">
                    {formatPlaytime(g.playtime2WeeksMinutes)}
                  </span>
                  <span className="text-muted-foreground truncate">
                    {formatPlaytime(g.playtimeMinutes)} total
                  </span>
                </div>
                <div aria-hidden className="bg-muted h-1 overflow-hidden">
                  <div
                    className="from-primary h-full bg-gradient-to-r to-[var(--cyan)]"
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="chamfer-sm bg-muted/50 flex flex-col-reverse px-3 py-2.5 text-center">
      <dt className="text-muted-foreground mt-0.5 font-mono text-[10px] tracking-wider uppercase sm:text-[11px]">
        {label}
      </dt>
      <dd className="text-foreground font-mono text-lg font-semibold sm:text-xl">{value}</dd>
    </div>
  );
}

function PlayerCard({
  player,
  summary,
  recent,
}: {
  player: SteamPlayer;
  summary: SteamSummary | null;
  recent: SteamGame[];
}) {
  const playtime2W = totalPlaytime2W(recent);
  return (
    <div className="hud-panel hud-corners from-primary/5 bg-gradient-to-br to-transparent">
      <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:gap-8">
        <a
          href={player.profileUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="group flex min-w-0 flex-1 items-center gap-4 outline-none"
        >
          <SteamAvatar
            src={player.avatar}
            alt={player.name}
            size={80}
            className="ring-primary/40 ring-offset-card size-16 shrink-0 rounded-lg object-cover ring-2 ring-offset-2 sm:size-20"
          />
          <div className="min-w-0 flex-1">
            <p className="text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
              Player · Steam
            </p>
            <p className="text-foreground group-hover:text-primary mt-0.5 flex items-center gap-1.5 truncate text-xl font-semibold transition-colors">
              <span className="truncate">{player.name}</span>
              <ArrowUpRight size={16} className="text-muted-foreground shrink-0" aria-hidden />
            </p>
            <p className="mt-1 inline-flex items-center gap-2 text-xs">
              {player.currentGame ? (
                <span className="text-primary inline-flex items-center gap-2">
                  <PulseLine className="w-8" />
                  <span className="font-medium">Playing {player.currentGame.name}</span>
                </span>
              ) : (
                <StatusBadge state={player.state} />
              )}
            </p>
          </div>
        </a>
        <dl className="grid grid-cols-3 gap-2 md:w-[26rem] md:shrink-0">
          <Stat label="Games owned" value={summary?.totalGames ?? '–'} />
          <Stat label="Last 2 weeks" value={playtime2W ? formatPlaytime(playtime2W) : '–'} />
          <Stat label="Recent games" value={recent.length} />
        </dl>
      </div>
    </div>
  );
}

async function SteamSection() {
  const { player, summary, recent } = await loadAll();
  if (!player) {
    return (
      <p className="text-muted-foreground border-border rounded-xl border border-dashed p-4 text-sm">
        Steam profile not available.
      </p>
    );
  }
  return (
    <div className="space-y-8">
      <div>
        <SubLabel icon={Gamepad2}>Steam activity</SubLabel>
        <div className="space-y-4">
          <PlayerCard player={player} summary={summary} recent={recent} />
          <SteamNowPlaying initialPlayer={player} />
        </div>
      </div>
      <div>
        <SubLabel>Recently played · last 2 weeks</SubLabel>
        <RecentGamesGrid games={recent} />
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <div className="border-border bg-muted/40 mt-[27px] h-[120px] animate-pulse rounded-xl border" />
      <ul className="mt-[27px] grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <li
            key={i}
            className={cn(
              'border-border bg-muted/40 h-44 animate-pulse rounded-lg border',
              i === 0 && 'col-span-2 lg:col-span-1',
            )}
          />
        ))}
      </ul>
    </div>
  );
}

export function SteamActivity() {
  return (
    <Suspense fallback={<Skeleton />}>
      <SteamSection />
    </Suspense>
  );
}
