import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { GithubIcon } from '@/components/ui/brand-icons';
import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/layouts/page-header';
import { ProjectPreview } from '@/components/ui/project-preview';
import { projects, type Project } from '@/lib/data/projects';
import { cn } from '@/lib/utils';

type RouteParams = { slug: string };

export function generateStaticParams(): RouteParams[] {
  return projects.map((project) => ({ slug: project.slug }));
}

export function generateMetadata({ params }: { params: Promise<RouteParams> }): Promise<Metadata> {
  return params.then(({ slug }) => {
    const project = projects.find((p) => p.slug === slug);
    if (!project) return {};
    return { title: project.title, description: project.description };
  });
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Read from the links the project has, so it never claims a demo or source that isn't there. */
function availability(project: Project) {
  if (project.demo) return 'Live demo';
  if (project.repo) return 'Source only';
  return 'Private';
}

const META_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
};

function SubHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.22em] uppercase"
    >
      <span className="text-primary/60" aria-hidden>
        //
      </span>
      <span className="text-primary">{children}</span>
    </h2>
  );
}

export default async function ProjectPage({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();
  const project = projects[index];
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  const meta = [
    { label: 'Year', value: project.year },
    { label: 'Context', value: project.context },
    { label: 'Role', value: project.role },
    { label: 'Status', value: availability(project) },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value));

  const highlights = project.highlights ?? [];
  const hasHighlights = highlights.length > 0;

  return (
    <article className="py-12">
      <Link
        href="/#portfolio"
        className="text-muted-foreground hover:text-primary -mt-3.5 mb-[18px] inline-flex items-center gap-1.5 py-3.5 text-xs font-medium transition-colors"
      >
        <ArrowLeft size={14} aria-hidden />
        Back to portfolio
      </Link>

      <header className="grid animate-[rise-up_0.6s_ease-out_both] gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <Eyebrow jp="作品">Project {pad(index + 1)}</Eyebrow>
          <h1 className="font-display text-foreground mt-3 text-4xl font-bold tracking-tight [word-spacing:0.1em] md:text-5xl">
            {project.title}
          </h1>
          <span
            aria-hidden
            className="mt-4 block h-0.5 w-16 bg-gradient-to-r from-[var(--primary)] via-[var(--cyan)] to-[var(--magenta)] shadow-[0_0_10px_var(--glow-strong)]"
          />
          <p className="text-muted-foreground mt-4 max-w-prose text-base leading-relaxed">
            {project.description}
          </p>
        </div>

        {project.repo || project.demo ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {project.repo && (
              <Button
                size="default"
                variant="ghost"
                className="chamfer-outline hover:text-primary h-11 gap-2 rounded-none px-5 text-sm hover:bg-transparent dark:hover:bg-transparent"
                nativeButton={false}
                render={<a href={project.repo} target="_blank" rel="noreferrer noopener" />}
              >
                <GithubIcon size={15} />
                View source
              </Button>
            )}
            {project.demo && (
              <Button
                size="default"
                className="chamfer-sm h-11 gap-2 rounded-none px-5 text-sm font-semibold shadow-[0_0_26px_-6px_var(--glow-strong)] transition-shadow hover:shadow-[0_0_34px_-2px_var(--glow-strong)]"
                nativeButton={false}
                render={<a href={project.demo} target="_blank" rel="noreferrer noopener" />}
              >
                Live demo
                <ExternalLink size={15} aria-hidden />
              </Button>
            )}
          </div>
        ) : null}
      </header>

      <dl className={cn('hud-panel mt-8 grid', META_COLS[meta.length])}>
        {meta.map(({ label, value }, i) => (
          <div
            key={label}
            className={cn(
              'border-border px-4 py-3',
              i > 0 && 'border-l',
              // Four cells wrap to two rows on phones: the second row starts a fresh left edge and needs a top rule.
              meta.length === 4 &&
                'max-sm:[&:nth-child(3)]:border-l-0 max-sm:[&:nth-child(n+3)]:border-t',
            )}
          >
            <dt className="text-muted-foreground font-mono text-[11px] tracking-[0.2em] uppercase">
              {label}
            </dt>
            <dd className="text-foreground mt-1 text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="hud-panel hud-corners mt-6 p-2 sm:p-3">
        <ProjectPreview
          project={project}
          size="lg"
          priority
          sizes="(min-width: 1024px) 1000px, calc(100vw - 3rem)"
          // A brand tile has no screenshot to show, so it gets a shorter frame than the 16:9 default.
          className={project.image ? undefined : 'sm:aspect-[3/1]'}
        />
      </div>

      <div
        className={cn('mt-12 grid gap-10', hasHighlights && 'md:grid-cols-[1fr_15rem] md:gap-12')}
      >
        {hasHighlights ? (
          <section aria-labelledby="highlights-heading">
            <SubHeading id="highlights-heading">What it does</SubHeading>
            <ol className="border-border mt-4 border-t">
              {highlights.map((item, i) => (
                <li
                  key={item}
                  className="border-border flex gap-4 border-b py-3.5 text-sm leading-relaxed"
                >
                  <span
                    aria-hidden
                    className="text-primary w-6 shrink-0 pt-px font-mono text-xs tracking-widest"
                  >
                    {pad(i + 1)}
                  </span>
                  <span className="text-foreground">{item}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-labelledby="stack-heading">
          <SubHeading id="stack-heading">Built with</SubHeading>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {project.tags.map((tag) => (
              <li
                key={tag}
                className="border-primary/25 text-primary bg-primary/5 border px-2.5 py-1 font-mono text-xs"
              >
                {tag}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {projects.length > 1 ? (
        <nav
          aria-label="More projects"
          className="border-border mt-16 grid grid-cols-2 gap-4 border-t pt-8"
        >
          <Link
            href={`/portfolio/${prev.slug}`}
            className="group hover:text-primary flex flex-col gap-1 py-1 transition-colors"
          >
            <span className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.2em] uppercase">
              <ArrowLeft
                size={12}
                aria-hidden
                className="transition-transform group-hover:-translate-x-0.5"
              />
              Previous
            </span>
            <span className="font-display text-foreground group-hover:text-primary text-lg font-semibold transition-colors">
              {prev.title}
            </span>
          </Link>
          <Link
            href={`/portfolio/${next.slug}`}
            className="group hover:text-primary flex flex-col items-end gap-1 py-1 text-right transition-colors"
          >
            <span className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.2em] uppercase">
              Next
              <ArrowRight
                size={12}
                aria-hidden
                className="transition-transform group-hover:translate-x-0.5"
              />
            </span>
            <span className="font-display text-foreground group-hover:text-primary text-lg font-semibold transition-colors">
              {next.title}
            </span>
          </Link>
        </nav>
      ) : null}
    </article>
  );
}
