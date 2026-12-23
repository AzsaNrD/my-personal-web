import { ExternalLink, Gamepad2 } from 'lucide-react';
import { games } from '@/lib/data/games';
import { CopyText } from '@/components/ui/copy-text';
import { LoadingImage } from '@/components/ui/loading-image';
import { SteamActivity } from '@/components/sections/steam-activity';
import { BlockHeading, SubLabel } from '@/components/layouts/block-heading';

export function Games() {
  return (
    <section aria-labelledby="games-heading" className="space-y-8">
      <BlockHeading
        eyebrow="Games"
        jp="ゲーム"
        title="Where to find me in-game"
        titleId="games-heading"
        icon={Gamepad2}
      />

      <div>
        <SubLabel>Game IDs</SubLabel>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {games.map((g) => (
            <li key={g.slug} className="hud-panel group relative flex items-center gap-4 p-4">
              <span className="chamfer-sm bg-muted/60 flex size-14 shrink-0 items-center justify-center">
                <LoadingImage
                  src={g.icon}
                  alt=""
                  width={40}
                  height={40}
                  className="size-10 object-contain"
                />
              </span>
              <div className="min-w-0 flex-1">
                <a
                  href={g.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-foreground group-hover:text-primary block truncate text-sm font-medium transition-colors outline-none after:absolute after:inset-0"
                >
                  {g.name}
                </a>
                <div className="mt-1.5 flex items-center gap-2">
                  {g.identityLabel ? (
                    <span className="border-primary/40 text-primary shrink-0 border px-1.5 py-px font-mono text-[10px] font-semibold tracking-wider uppercase">
                      {g.identityLabel}
                    </span>
                  ) : null}
                  <span className="text-foreground min-w-0 truncate font-mono text-base tracking-wider">
                    {g.identity}
                  </span>
                  {g.copyable ? (
                    <span className="relative z-10 shrink-0">
                      <CopyText value={g.identity} label={`${g.name} ${g.identityLabel ?? 'ID'}`} />
                    </span>
                  ) : null}
                </div>
                {g.meta ? <p className="text-muted-foreground mt-1 text-xs">{g.meta}</p> : null}
              </div>
              <ExternalLink size={14} className="text-muted-foreground shrink-0" aria-hidden />
            </li>
          ))}
        </ul>
      </div>

      <SteamActivity />
    </section>
  );
}
