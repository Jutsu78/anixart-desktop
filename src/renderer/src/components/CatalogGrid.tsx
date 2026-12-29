import { useEffect, useRef } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { FALLBACK_APP_SETTINGS, useAppSettings } from '../hooks/useSettings'
import {
  ReleaseCard,
  ReleaseCardSkeleton,
  ReleaseGridCard,
  ReleaseGridCardSkeleton
} from './ReleaseCard'

interface CatalogGridProps {
  releases: Release[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  hasNextPage: boolean
  isFetchingNextPage: boolean
  emptyTitle: string
  emptyDescription?: string
  onRetry: () => void
  onLoadMore: () => void
  onSelectRelease: (release: Release) => void
}

const SKELETON_COUNT = 12

export function CatalogGrid({
  releases,
  isLoading,
  isError,
  errorMessage,
  hasNextPage,
  isFetchingNextPage,
  emptyTitle,
  emptyDescription,
  onRetry,
  onLoadMore,
  onSelectRelease
}: CatalogGridProps): React.JSX.Element {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const settingsQuery = useAppSettings()
  const viewMode = (settingsQuery.data ?? FALLBACK_APP_SETTINGS).releaseViewMode

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasNextPage || isFetchingNextPage || isError) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore()
        }
      },
      { rootMargin: '240px' }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isError, onLoadMore])

  if (isLoading) {
    return viewMode === 'grid' ? (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <ReleaseGridCardSkeleton key={index} />
        ))}
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <ReleaseCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (isError && releases.length === 0) {
    return (
      <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-zinc-100">Не удалось загрузить список</h2>
        <p className="mt-1.5 text-sm text-zinc-400">
          {errorMessage || 'Произошла ошибка при обращении к Anixart API.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-sm font-medium text-[#111113] transition-colors hover:bg-white"
        >
          <RefreshCw className="h-4 w-4" />
          Повторить
        </button>
      </div>
    )
  }

  if (releases.length === 0) {
    return (
      <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
        <h2 className="text-base font-semibold text-zinc-100">{emptyTitle}</h2>
        {emptyDescription && <p className="mt-1.5 text-sm text-zinc-400">{emptyDescription}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {releases.map((release) => (
            <ReleaseGridCard key={release.id} release={release} onSelect={onSelectRelease} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {releases.map((release) => (
            <ReleaseCard key={release.id} release={release} onSelect={onSelectRelease} />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <span>{errorMessage || 'Ошибка при загрузке следующей страницы.'}</span>
          <button
            type="button"
            onClick={onRetry}
            className="ml-4 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#EAEAEA] px-3.5 py-1.5 text-xs font-medium text-[#111113] hover:bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Повторить
          </button>
        </div>
      )}

      <div ref={sentinelRef} className="flex justify-center pb-4">
        {hasNextPage && (
          <button
            type="button"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Загрузка...
              </>
            ) : (
              'Загрузить ещё'
            )}
          </button>
        )}
      </div>
    </div>
  )
}
