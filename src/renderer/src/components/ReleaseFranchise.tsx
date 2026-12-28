import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Film, Loader2 } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { flattenUniqueReleases } from '../hooks/useCatalog'
import { useRelatedReleases } from '../hooks/useRelease'
import { pluralize } from '../utils/format'

interface ReleaseFranchiseProps {
  release: Release
  onOpenRelease: (releaseId: number) => void
}

const PREVIEW_LIMIT = 4

export function ReleaseFranchise({
  release,
  onOpenRelease
}: ReleaseFranchiseProps): React.JSX.Element | null {
  const [expanded, setExpanded] = useState(false)
  const relatedId = release.related?.id ?? null

  const relatedQuery = useRelatedReleases(relatedId, expanded)
  const fullItems = useMemo(
    () => flattenUniqueReleases(relatedQuery.data?.pages),
    [relatedQuery.data?.pages]
  )

  const previewItems = useMemo(() => {
    const items = [...release.related_releases]
    if (!items.some((item) => item.id === release.id)) {
      items.unshift(release)
    }
    return items.slice(0, PREVIEW_LIMIT)
  }, [release])

  if (!release.related && release.related_releases.length === 0) {
    return null
  }

  const displayedItems = expanded && fullItems.length > 0 ? fullItems : previewItems
  const totalParts = Math.max(
    release.related_count,
    release.related?.release_count ?? 0,
    fullItems.length,
    previewItems.length
  )
  const canExpand = relatedId != null && totalParts > previewItems.length

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Франшиза</h2>
          {release.related?.name_ru && (
            <p className="mt-0.5 text-xs text-zinc-400">{release.related.name_ru}</p>
          )}
        </div>
        {totalParts > 0 && (
          <span className="rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 text-xs font-medium text-zinc-300">
            {pluralize(totalParts, 'часть', 'части', 'частей')}
          </span>
        )}
      </div>

      <div className="relative mt-4 space-y-2.5 pl-5 before:absolute before:top-3 before:bottom-3 before:left-[7px] before:w-[2px] before:bg-white/[0.1]">
        {displayedItems.map((item) => {
          const isCurrent = item.id === release.id
          const title = item.title_ru?.trim() || item.title_original?.trim() || 'Без названия'
          const meta = [item.category?.name, item.year ? `${item.year} г.` : null]
            .filter(Boolean)
            .join(' • ')

          return (
            <div key={item.id} className="relative">
              <span
                className={`absolute top-1/2 -left-[19px] h-3 w-3 -translate-y-1/2 rounded-full border-2 ${
                  isCurrent ? 'border-[#A855F7] bg-[#4A4259]' : 'border-zinc-500 bg-[#18181B]'
                }`}
              />

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => onOpenRelease(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  isCurrent
                    ? 'cursor-default border-[#4A4259] bg-[#4A4259]/20'
                    : 'cursor-pointer border-white/[0.06] bg-[#222226]/60 hover:border-white/[0.14] hover:bg-[#222226]'
                }`}
              >
                <div className="aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg bg-[#222226]">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-600">
                      <Film className="h-4 w-4" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-zinc-100">{title}</span>
                    {isCurrent && (
                      <span className="shrink-0 rounded-full bg-[#4A4259] px-2 py-0.5 text-[10px] font-semibold text-white">
                        Текущий
                      </span>
                    )}
                  </div>
                  {meta && <div className="mt-0.5 text-xs text-zinc-400">{meta}</div>}
                </div>
              </button>
            </div>
          )
        })}
      </div>

      {expanded && relatedQuery.isPending && (
        <div className="mt-4 flex items-center justify-center gap-2 py-2 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Загрузка частей франшизы...
        </div>
      )}

      {expanded && relatedQuery.isError && (
        <div className="mt-3 text-xs text-red-400">
          {relatedQuery.error?.message || 'Не удалось загрузить все части франшизы.'}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {canExpand && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2B2B31]"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            Все {pluralize(totalParts, 'часть', 'части', 'частей')}
          </button>
        )}

        {expanded && relatedQuery.hasNextPage && (
          <button
            type="button"
            disabled={relatedQuery.isFetchingNextPage}
            onClick={() => {
              void relatedQuery.fetchNextPage()
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2B2B31] disabled:opacity-60"
          >
            {relatedQuery.isFetchingNextPage ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Загрузка...
              </>
            ) : (
              'Загрузить ещё'
            )}
          </button>
        )}

        {expanded && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.08] bg-transparent px-3.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-[#222226] hover:text-zinc-200"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            Свернуть
          </button>
        )}
      </div>
    </section>
  )
}
