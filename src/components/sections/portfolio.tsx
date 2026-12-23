import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { FadeIn } from '@/components/ui/fade-in';
import { SectionHeading } from '@/components/layouts/page-header';
import { ProjectPreview } from '@/components/ui/project-preview';
import { Tilt } from '@/components/ui/tilt';
import { projects } from '@/lib/data/projects';
import { cn } from '@/lib/utils';

// The first project leads full width; the rest share rows of three when they divide evenly, else two.
const restCount = projects.length - 1;
const threeUp = restCount % 3 === 0;

export function Portfolio() {
  return (
    <section id="portfolio" className="scroll-mt-20 py-14" aria-labelledby="portfolio-heading">
      <FadeIn>
        <SectionHeading
          eyebrow="Portfolio"
          jp="作品"
          title="Selected work"
          titleId="portfolio-heading"
          description="A few things I've built. The list grows as I ship more."
        />
      </FadeIn>

      <ol
        className={cn(
          'mt-10 grid grid-cols-1 gap-5 [&>*]:min-w-0',
          threeUp ? 'md:grid-cols-3' : 'md:grid-cols-2',
        )}
      >
        {projects.map((project, idx) => {
          const featured = idx === 0;
          return (
            <li
              key={project.slug}
              className={cn(featured && (threeUp ? 'md:col-span-3' : 'md:col-span-2'))}
            >
              <FadeIn delay={featured ? 0 : ((idx - 1) % 3) * 0.08} className="h-full">
                <Tilt max={2.5} className="h-full">
                  <Link
                    href={`/portfolio/${project.slug}`}
                    className={cn(
                      'hud-panel hud-corners group flex h-full flex-col gap-5 p-4 outline-none sm:p-5',
                      featured && 'md:grid md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8',
                    )}
                  >
                    <div className="relative overflow-hidden">
                      <ProjectPreview
                        project={project}
                        size="lg"
                        sizes={
                          featured
                            ? '(min-width: 768px) 470px, calc(100vw - 3rem)'
                            : '(min-width: 768px) 280px, calc(100vw - 3rem)'
                        }
                        className="transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      {featured ? (
                        <p className="text-primary mb-3 font-mono text-[11px] tracking-[0.22em] uppercase">
                          Featured project
                        </p>
                      ) : null}
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          className={cn(
                            'text-foreground group-hover:text-primary font-display font-semibold transition-colors [word-spacing:0.14em]',
                            featured ? 'text-2xl sm:text-3xl' : 'text-xl',
                          )}
                        >
                          <span
                            aria-hidden
                            className="text-primary mr-2.5 align-middle font-mono text-xs font-medium tracking-widest"
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {project.title}
                        </h3>
                        <ArrowUpRight
                          size={20}
                          aria-hidden
                          className="text-muted-foreground/50 group-hover:text-primary mt-1 shrink-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </div>

                      <p
                        className={cn(
                          'text-muted-foreground mt-2 leading-relaxed',
                          featured ? 'text-base' : 'text-sm',
                        )}
                      >
                        {project.description}
                      </p>

                      <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">
                        {project.tags.map((tag) => (
                          <li
                            key={tag}
                            className="border-primary/25 text-primary bg-primary/5 border px-2 py-0.5 font-mono text-xs"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Link>
                </Tilt>
              </FadeIn>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
