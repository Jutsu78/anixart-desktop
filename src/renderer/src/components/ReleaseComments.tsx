import { useMemo, useState } from 'react'
import { Eye, Loader2, MessageSquare, RefreshCw, ThumbsUp, User } from 'lucide-react'
import type { ReleaseComment, ReleaseCommentSort } from '@shared/types/release'
import { useReleaseComments } from '../hooks/useRelease'
import { formatUnixDate } from '../utils/format'

interface ReleaseCommentsProps {
  releaseId: number
  totalCount: number
  initialComments?: ReleaseComment[]
  onOpenProfile?: (profileId: number) => void
}

const COMMENT_SORT_OPTIONS: readonly { value: ReleaseCommentSort; label: string }[] = [
  { value: 3, label: 'Популярные' },
  { value: 1, label: 'Новые' },
  { value: 2, label: 'Старые' }
]

interface CommentItemProps {
  comment: ReleaseComment
  isSpoilerRevealed: boolean
  onRevealSpoiler: (id: number) => void
  onOpenProfile?: (profileId: number) => void
}

function CommentItem({
  comment,
  isSpoilerRevealed,
  onRevealSpoiler,
  onOpenProfile
}: CommentItemProps): React.JSX.Element {
  const [avatarError, setAvatarError] = useState(false)
  const showSpoilerMask = comment.is_spoiler && !isSpoilerRevealed

  return (
    <article className="rounded-xl border border-white/[0.06] bg-[#222226]/55 p-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onOpenProfile?.(comment.profile.id)}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#2B2B31] text-zinc-500 transition-opacity hover:opacity-85"
        >
          {comment.profile.avatar && !avatarError ? (
            <img
              src={comment.profile.avatar}
              alt={comment.profile.login}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <User className="h-4 w-4" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <button
              type="button"
              onClick={() => onOpenProfile?.(comment.profile.id)}
              className="cursor-pointer text-sm font-semibold text-zinc-100 transition-colors hover:text-white hover:underline"
            >
              {comment.profile.login}
            </button>
            {comment.profile.is_sponsor && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                Спонсор
              </span>
            )}
            <span className="text-xs text-zinc-500">{formatUnixDate(comment.timestamp)}</span>
            {comment.posted_at_episode != null && comment.posted_at_episode > 0 && (
              <span className="text-xs text-zinc-500">• {comment.posted_at_episode} серия</span>
            )}
            {comment.is_edited && <span className="text-[11px] text-zinc-500">(изменено)</span>}
          </div>

          {showSpoilerMask ? (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5">
              <span className="text-xs font-medium text-amber-200">
                Комментарий содержит спойлер
              </span>
              <button
                type="button"
                onClick={() => onRevealSpoiler(comment.id)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#222226] px-3 py-1 text-xs font-medium text-zinc-100 transition-colors hover:bg-[#2E2E35]"
              >
                <Eye className="h-3.5 w-3.5" />
                Показать спойлер
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-zinc-200">
              {comment.message}
            </p>
          )}

          <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <ThumbsUp className="h-3.5 w-3.5" />
              {comment.likes_count}
            </span>
            {comment.reply_count > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" />
                {comment.reply_count}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export function ReleaseComments({
  releaseId,
  totalCount,
  initialComments = [],
  onOpenProfile
}: ReleaseCommentsProps): React.JSX.Element {
  const [sort, setSort] = useState<ReleaseCommentSort>(3)
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<number>>(() => new Set())

  const query = useReleaseComments(releaseId, sort)

  const comments = useMemo(() => {
    const pages = query.data?.pages
    if (!pages) {
      return sort === 3 ? initialComments : []
    }
    const seen = new Set<number>()
    const list: ReleaseComment[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!item.is_deleted && !seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [query.data?.pages, initialComments, sort])

  const handleRevealSpoiler = (id: number): void => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-white">Комментарии</h2>
          <span className="rounded-full border border-white/[0.08] bg-[#222226] px-2.5 py-0.5 text-xs font-medium text-zinc-400">
            {totalCount.toLocaleString('ru-RU')}
          </span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] p-1">
          {COMMENT_SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSort(option.value)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                sort === option.value
                  ? 'bg-[#4A4259] text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {query.isPending && comments.length === 0 ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-xl border border-white/[0.06] bg-[#222226]/60"
            />
          ))}
        </div>
      ) : query.isError && comments.length === 0 ? (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          <span>{query.error?.message || 'Не удалось загрузить комментарии.'}</span>
          <button
            type="button"
            onClick={() => {
              void query.refetch()
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EAEAEA] px-3 py-1 text-xs font-medium text-[#111113]"
          >
            <RefreshCw className="h-3 w-3" />
            Повторить
          </button>
        </div>
      ) : comments.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-400">Комментариев пока нет.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              isSpoilerRevealed={revealedSpoilers.has(comment.id)}
              onRevealSpoiler={handleRevealSpoiler}
              onOpenProfile={onOpenProfile}
            />
          ))}

          {query.hasNextPage && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={query.isFetchingNextPage}
                onClick={() => {
                  void query.fetchNextPage()
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2B2B31] disabled:opacity-60"
              >
                {query.isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Загрузка...
                  </>
                ) : (
                  'Загрузить ещё'
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
