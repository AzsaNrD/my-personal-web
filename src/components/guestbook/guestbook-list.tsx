import { MessageSquareText } from 'lucide-react';
import { GithubIcon, DiscordIcon, GoogleIcon } from '@/components/ui/brand-icons';
import {
  countGuestbookEntries,
  getDeletedEntries,
  getGuestbookEntries,
  getPendingEntries,
} from '@/lib/db/guestbook';
import type { Guestbook } from '@/lib/db/schema';
import { auth } from '@/lib/auth';
import { getGuestKey } from '@/lib/guestbook-guest';
import { isOwnerKey, userKey } from '@/lib/is-owner';
import { formatDateTime, formatRelative } from '@/lib/utils';
import { LoadingImage } from '@/components/ui/loading-image';
import { CoverFallback } from '@/components/ui/cover-fallback';
import { MessagesHeading } from '@/components/guestbook/messages-heading';
import { GuestbookPagination } from '@/components/guestbook/guestbook-pagination';
import { ApproveButton } from './approve-button';
import { DeleteButton } from './delete-button';

function EntryItem({
  entry,
  isOwnerSession,
  currentKey,
  index,
}: {
  entry: Guestbook;
  isOwnerSession: boolean;
  currentKey: string | null;
  index: number;
}) {
  const isPending = entry.status === 'pending';
  const isOwner = !entry.anonymous && isOwnerKey(entry.userId);
  const isAuthor = currentKey !== null && entry.userId === currentKey;
  const canDelete = isOwnerSession || isAuthor;
  const displayName = entry.anonymous ? 'Anonymous' : entry.name;
  const showAvatar = !entry.anonymous && entry.avatar;
  return (
    <li
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className={`animate-[rise-in_0.4s_ease-out_both] ${
        isPending
          ? 'border-border bg-card/60 flex items-start gap-3 rounded-xl border border-dashed p-4'
          : isOwner
            ? 'border-primary/40 from-primary/5 relative flex items-start gap-3 overflow-hidden rounded-lg border bg-gradient-to-br to-transparent p-4'
            : 'hud-panel flex items-start gap-3 p-4'
      }`}
    >
      {isOwner && !isPending && (
        <span aria-hidden className="bg-primary absolute top-0 left-0 h-full w-0.5" />
      )}
      {showAvatar ? (
        <LoadingImage
          src={entry.avatar!}
          alt={displayName}
          width={36}
          height={36}
          className={
            isOwner
              ? 'ring-primary/60 ring-offset-card size-9 shrink-0 rounded-full object-cover ring-2 ring-offset-2'
              : 'size-9 shrink-0 rounded-full object-cover'
          }
          referrerPolicy="no-referrer"
          unoptimized
        />
      ) : (
        <CoverFallback
          seed={entry.userId}
          label={entry.anonymous ? '?' : displayName}
          className="size-9 rounded-full"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-foreground truncate text-sm font-medium">{displayName}</p>
          {isOwner && (
            <span className="bg-primary/15 text-primary inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[11px] tracking-wider uppercase">
              author
            </span>
          )}
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            {!entry.anonymous && entry.provider === 'github' ? (
              <GithubIcon size={11} />
            ) : !entry.anonymous && entry.provider === 'discord' ? (
              <DiscordIcon size={11} />
            ) : !entry.anonymous && entry.provider === 'google' ? (
              <GoogleIcon size={11} />
            ) : entry.provider === 'guest' ? (
              <span>guest</span>
            ) : null}
            <span>·</span>
            <time dateTime={entry.createdAt.toISOString()} title={formatDateTime(entry.createdAt)}>
              {formatRelative(entry.createdAt)}
            </time>
          </span>
        </div>
        <p className="text-foreground mt-1 text-sm break-words whitespace-pre-wrap">
          {entry.message}
        </p>
      </div>
      <div className="flex shrink-0 items-start gap-1">
        {isPending && isOwnerSession && <ApproveButton id={entry.id} />}
        {canDelete && <DeleteButton id={entry.id} preview={entry.message} />}
      </div>
    </li>
  );
}

export const GUESTBOOK_PAGE_SIZE = 10;

export async function GuestbookList({ page: requestedPage }: { page: number }) {
  const session = await auth();
  const signedInKey = userKey(session?.user?.provider, session?.user?.providerAccountId);
  const isOwnerSession = isOwnerKey(signedInKey);
  const currentKey = signedInKey ?? (await getGuestKey());

  let total: number;
  let page: number;
  let entries: Guestbook[];
  let pending: Guestbook[];
  let deleted: Guestbook[];
  try {
    [total, pending, deleted] = await Promise.all([
      countGuestbookEntries(),
      isOwnerSession
        ? getPendingEntries()
        : currentKey?.startsWith('guest:')
          ? getPendingEntries(currentKey)
          : Promise.resolve([]),
      isOwnerSession ? getDeletedEntries() : Promise.resolve([]),
    ]);
    // A page past the end (an old link after deletions) shows the last page instead of an empty list.
    page = Math.min(requestedPage, Math.max(1, Math.ceil(total / GUESTBOOK_PAGE_SIZE)));
    entries = await getGuestbookEntries(GUESTBOOK_PAGE_SIZE, (page - 1) * GUESTBOOK_PAGE_SIZE);
  } catch (error) {
    console.error('[guestbook-list]', error);
    return (
      <p className="text-muted-foreground border-border rounded-xl border border-dashed p-8 text-center text-sm">
        Database is not ready or connection failed.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <MessagesHeading count={total} />

      {/* Review queues sit above the newest messages, so later pages leave them out. */}
      {page === 1 && pending.length > 0 && (
        <section aria-label="Messages waiting for approval">
          <p className="text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            {isOwnerSession
              ? `Needs your review (${pending.length})`
              : 'Waiting for approval, only you can see these'}
          </p>
          <ul className="mt-3 space-y-3">
            {pending.map((entry) => (
              <EntryItem
                key={entry.id}
                entry={entry}
                isOwnerSession={isOwnerSession}
                currentKey={currentKey}
                index={0}
              />
            ))}
          </ul>
        </section>
      )}

      {entries.length === 0 ? (
        <div className="text-muted-foreground border-border flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center text-sm">
          <MessageSquareText size={22} className="text-primary/70" aria-hidden />
          <p>No messages yet. Be the first to say hi!</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry, i) => (
            <EntryItem
              key={entry.id}
              entry={entry}
              isOwnerSession={isOwnerSession}
              currentKey={currentKey}
              index={i}
            />
          ))}
        </ul>
      )}

      <GuestbookPagination page={page} totalPages={Math.ceil(total / GUESTBOOK_PAGE_SIZE)} />

      {page === 1 && deleted.length > 0 && (
        <details className="border-border rounded-xl border border-dashed p-4">
          <summary className="text-muted-foreground cursor-pointer font-mono text-[11px] tracking-wider uppercase">
            Deleted messages, only you can see these ({deleted.length})
          </summary>
          <ul className="mt-3 space-y-3">
            {deleted.map((entry) => (
              <li key={entry.id} className="text-sm">
                <p className="text-muted-foreground text-xs">
                  <span className="text-foreground font-medium">
                    {entry.anonymous ? 'Anonymous' : entry.name}
                  </span>
                  {` · ${entry.provider} · was ${entry.status} · posted `}
                  <time dateTime={entry.createdAt.toISOString()}>
                    {formatRelative(entry.createdAt)}
                  </time>
                  {' · deleted '}
                  <time dateTime={entry.deletedAt!.toISOString()}>
                    {formatRelative(entry.deletedAt!)}
                  </time>
                </p>
                <p className="text-muted-foreground mt-1 break-words whitespace-pre-wrap">
                  {entry.message}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
