import { useState } from 'react'
import { Bookmark, Layers, Lock, MessageCircle, User } from 'lucide-react'
import type { CollectionItem } from '@shared/types/auth'
import { formatRussianCompact, pluralize } from '../utils/format'

interface CollectionCardProps {
  collection: CollectionItem
  showMatchPercent?: boolean
  className?: string
  onSelect: (collectionId: number) => void
}

export function CollectionCard({
  collection,
  showMatchPercent = false,
  className = '',
  onSelect
}: CollectionCardProps): React.JSX.Element {
  const [coverError, setCoverError] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  const matchPercent =
    showMatchPercent &&
    collection.watched_count != null &&
    collection.release_count != null &&
    collection.release_count > 0
      ? Math.min(100, Math.round((collection.watched_count / collection.release_count) * 100))
      : null

  const previewPosters = (collection.releases_preview ?? [])
    .map((item) => item.image)
    .filter((img): img is string => Boolean(img))
    .slice(0, 3)

  return (
    <button
      type="button"
      onClick={() => onSelect(collection.id)}
      className={`group flex cursor-pointer flex-col text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus:outline-none ${className}`}
    >
      <div className="mx-4 h-1.5 rounded-t-xl bg-white/[0.06] transition-colors group-hover:bg-white/[0.1]" />
      <div className="mx-2 h-1.5 rounded-t-xl bg-white/[0.1] transition-colors group-hover:bg-white/[0.14]" />

      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#18181B] transition-all duration-200 group-hover:border-white/[0.18] group-hover:bg-[#222226] group-hover:shadow-lg group-hover:shadow-black/25">
        <div className="relative aspect-video w-full overflow-hidden bg-[#222226]">
          {collection.image && !coverError ? (
            <img
              src={collection.image}
              alt={collection.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setCoverError(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          ) : previewPosters.length > 0 ? (
            <div className="grid h-full w-full grid-cols-3 gap-0.5 bg-[#141417] transition-transform duration-200 group-hover:scale-[1.03]">
              {previewPosters.map((poster) => (
                <img
                  key={poster}
                  src={poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ))}
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-600">
              <Layers className="h-8 w-8" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

          {collection.is_private && (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
              <Lock className="h-2.5 w-2.5" />
              Приватная
            </span>
          )}

          <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-2.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-zinc-100 backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <Bookmark
                className={`h-3 w-3 ${
                  collection.is_favorite ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-zinc-300'
                }`}
              />
              {formatRussianCompact(Math.max(0, collection.favorites_count))}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3 w-3 text-zinc-300" />
              {formatRussianCompact(Math.max(0, collection.comment_count))}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
          <div>
            {matchPercent !== null && matchPercent > 0 && (
              <div className="mb-1 text-[11px] font-semibold text-[#4CAF50]">
                Совпадение {matchPercent}%
              </div>
            )}
            <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-zinc-100 group-hover:text-white">
              {collection.title}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
            <div className="flex min-w-0 items-center gap-1.5">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-500">
                {collection.creator?.avatar && !avatarError ? (
                  <img
                    src={collection.creator.avatar}
                    alt={collection.creator.login}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-3 w-3" />
                )}
              </div>
              <span className="truncate">{collection.creator?.login || 'Автор'}</span>
            </div>

            {collection.release_count != null && (
              <span className="shrink-0 text-[11px] text-zinc-500">
                {pluralize(collection.release_count, 'релиз', 'релиза', 'релизов')}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}
