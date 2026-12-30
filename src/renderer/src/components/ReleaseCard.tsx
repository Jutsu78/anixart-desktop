import { useCallback, useState } from 'react'
import { Bookmark, Film, Star } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { SEASON_LABELS } from '../constants/catalog'
import { BOOKMARK_STATUS_STYLES, type BookmarkStatusId } from '../styles/theme'

interface ReleaseCardProps {
  release: Release
  onSelect: (release: Release) => void
}

function formatEpisodesLabel(release: Release): string {
  if (release.status?.id === 3) {
    if (release.episodes_total && release.episodes_total > 0) {
      return `Анонс ${release.episodes_total} эп`
    }
    return 'Анонс ? эп'
  }

  const released = release.episodes_released
  const total = release.episodes_total

  if (released != null && total != null && released > 0 && released < total) {
    return `${released} из ${total} эп`
  }

  if (total != null && total > 0) {
    return `${total} эп`
  }

  if (released != null && released > 0) {
    return `${released} эп`
  }

  return '? эп'
}

function formatSeasonYearChip(release: Release): string | null {
  const seasonLabel = release.season ? SEASON_LABELS[release.season] : undefined
  const year = release.year?.trim()

  if (seasonLabel && year) {
    return `${seasonLabel} ${year} г.`
  }

  if (year) {
    return `${year} г.`
  }

  if (seasonLabel) {
    return seasonLabel
  }

  return null
}

function getBookmarkStyle(
  status: number | null
): { label: string; badgeLabel: string; color: string; textColor: string } | null {
  if (status == null || !(status in BOOKMARK_STATUS_STYLES)) {
    return null
  }
  return BOOKMARK_STATUS_STYLES[status as BookmarkStatusId]
}

export function ReleaseCard({ release, onSelect }: ReleaseCardProps): React.JSX.Element {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setImageLoaded(true)
    }
  }, [])

  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const episodesText = formatEpisodesLabel(release)
  const showRating = release.status?.id !== 3 && release.grade != null && release.grade > 0
  const seasonYear = formatSeasonYearChip(release)
  const bookmark = getBookmarkStyle(release.profile_list_status)
  const description = release.description?.trim()

  return (
    <button
      type="button"
      onClick={() => onSelect(release)}
      className="group flex w-full cursor-pointer gap-3.5 rounded-2xl border border-white/[0.08] bg-[#18181B] p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.18] hover:bg-[#222226] hover:shadow-lg hover:shadow-black/25 active:scale-[0.985]"
    >
      <div className="relative aspect-[2/3] w-[104px] shrink-0 overflow-hidden rounded-xl bg-[#222226] sm:w-[112px]">
        {!imageLoaded && !imageError && release.image && (
          <div className="absolute inset-0 animate-pulse bg-[#28282E]" />
        )}

        {release.image && !imageError ? (
          <img
            key={release.image}
            ref={handleImageRef}
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`h-full w-full object-cover transition-all duration-200 group-hover:scale-[1.03] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-7 w-7" />
          </div>
        )}

        {bookmark && (
          <span
            className="absolute inset-x-1.5 bottom-1.5 truncate rounded-full px-2 py-0.5 text-center text-[10px] leading-tight font-semibold shadow-md"
            style={{ backgroundColor: bookmark.color, color: bookmark.textColor }}
            title={bookmark.label}
          >
            {bookmark.badgeLabel}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-zinc-100 group-hover:text-white">
          {title}
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-zinc-400">
          <span>{episodesText}</span>
          {showRating && release.grade != null && (
            <>
              <span className="text-zinc-600">•</span>
              <span className="inline-flex items-center gap-1 text-zinc-200">
                {release.grade.toFixed(1)}
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </span>
            </>
          )}
          {release.is_favorite && (
            <Bookmark
              className="ml-0.5 h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
              aria-label="В избранном"
            />
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {seasonYear && (
            <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#222226] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 group-hover:bg-[#2B2B31]">
              {seasonYear}
            </span>
          )}
          {release.category?.name && (
            <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#222226] px-2.5 py-0.5 text-[11px] font-medium text-zinc-400 group-hover:bg-[#2B2B31]">
              {release.category.name}
            </span>
          )}
        </div>

        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-400">
          {description || 'Описание отсутствует.'}
        </p>
      </div>
    </button>
  )
}

export function ReleaseGridCard({ release, onSelect }: ReleaseCardProps): React.JSX.Element {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setImageLoaded(true)
    }
  }, [])

  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const episodesText = formatEpisodesLabel(release)
  const showRating = release.status?.id !== 3 && release.grade != null && release.grade > 0
  const bookmark = getBookmarkStyle(release.profile_list_status)

  return (
    <button
      type="button"
      onClick={() => onSelect(release)}
      className="group flex w-full cursor-pointer flex-col text-left transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#222226] transition-all duration-200 group-hover:border-white/[0.2] group-hover:shadow-lg group-hover:shadow-black/30">
        {!imageLoaded && !imageError && release.image && (
          <div className="absolute inset-0 animate-pulse bg-[#28282E]" />
        )}

        {release.image && !imageError ? (
          <img
            key={release.image}
            ref={handleImageRef}
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`h-full w-full object-cover transition-all duration-200 group-hover:scale-[1.03] ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-7 w-7" />
          </div>
        )}

        {showRating && release.grade != null && (
          <span
            data-dark-surface="true"
            className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm"
          >
            {release.grade.toFixed(1)}
            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
          </span>
        )}

        {release.is_favorite && (
          <span
            data-dark-surface="true"
            className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 backdrop-blur-sm"
          >
            <Bookmark className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
          </span>
        )}

        {bookmark && (
          <span
            data-dark-surface="true"
            className="absolute inset-x-2 bottom-2 truncate rounded-full px-2.5 py-0.5 text-center text-[10px] leading-tight font-semibold shadow-md"
            style={{ backgroundColor: bookmark.color, color: bookmark.textColor }}
            title={bookmark.label}
          >
            {bookmark.badgeLabel}
          </span>
        )}
      </div>

      <h3 className="mt-2 line-clamp-2 text-xs leading-snug font-semibold text-zinc-100 group-hover:text-white">
        {title}
      </h3>
      <div className="mt-0.5 truncate text-[11px] text-zinc-400">{episodesText}</div>
    </button>
  )
}

export function ReleaseGridCardSkeleton(): React.JSX.Element {
  return (
    <div className="flex flex-col">
      <div className="aspect-[2/3] w-full animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]" />
      <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded bg-[#222226]" />
      <div className="mt-1 h-3 w-1/2 animate-pulse rounded bg-[#222226]" />
    </div>
  )
}

export function ReleaseCardSkeleton(): React.JSX.Element {
  return (
    <div className="flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[#18181B] p-3">
      <div className="aspect-[2/3] w-[104px] shrink-0 animate-pulse rounded-xl bg-[#222226] sm:w-[112px]" />
      <div className="flex flex-1 flex-col gap-2 py-0.5">
        <div className="h-4 w-4/5 animate-pulse rounded bg-[#222226]" />
        <div className="h-3.5 w-1/3 animate-pulse rounded bg-[#222226]" />
        <div className="mt-1 h-5 w-24 animate-pulse rounded-full bg-[#222226]" />
        <div className="mt-1 space-y-1.5">
          <div className="h-3 w-full animate-pulse rounded bg-[#222226]" />
          <div className="h-3 w-11/12 animate-pulse rounded bg-[#222226]" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-[#222226]" />
        </div>
      </div>
    </div>
  )
}
