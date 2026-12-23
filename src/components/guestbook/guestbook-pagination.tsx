import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const href = (page: number) => (page <= 1 ? '/guestbook' : `/guestbook?page=${page}`);

/** First, last, and the pages around the current one; `null` marks a gap. */
function pageItems(current: number, total: number): (number | null)[] {
  const keep = new Set([1, total, current - 1, current, current + 1]);
  const items: (number | null)[] = [];
  for (let page = 1; page <= total; page++) {
    if (keep.has(page)) items.push(page);
    else if (items.at(-1) !== null) items.push(null);
  }
  return items;
}

const cell =
  'inline-flex h-9 min-w-9 items-center justify-center border px-2 font-mono text-xs tabular-nums transition-colors';

function Step({
  page,
  disabled,
  label,
  children,
}: {
  page: number;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span aria-hidden className={cn(cell, 'border-border text-muted-foreground/40')}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href(page)}
      aria-label={label}
      className={cn(
        cell,
        'border-border text-muted-foreground hover:border-primary/60 hover:text-primary',
      )}
    >
      {children}
    </Link>
  );
}

/** Rendered only when the messages span more than one page. */
export function GuestbookPagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Guestbook pages"
      className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
    >
      <Step page={page - 1} disabled={page <= 1} label="Previous page">
        <ChevronLeft size={14} />
      </Step>
      {pageItems(page, totalPages).map((item, i) =>
        item === null ? (
          <span
            key={`gap-${i}`}
            aria-hidden
            className="text-muted-foreground px-1 font-mono text-xs"
          >
            …
          </span>
        ) : item === page ? (
          <span
            key={item}
            aria-current="page"
            className={cn(cell, 'border-primary/60 bg-primary/10 text-primary font-medium')}
          >
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={href(item)}
            aria-label={`Page ${item}`}
            className={cn(
              cell,
              'border-border text-muted-foreground hover:border-primary/60 hover:text-primary',
            )}
          >
            {item}
          </Link>
        ),
      )}
      <Step page={page + 1} disabled={page >= totalPages} label="Next page">
        <ChevronRight size={14} />
      </Step>
    </nav>
  );
}
