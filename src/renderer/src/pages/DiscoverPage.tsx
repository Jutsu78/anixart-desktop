import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Flame,
  Layers,
  Loader2,
  LogIn,
  MessageCircle,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  ThumbsUp,
  User
} from 'lucide-react'
import type { CollectionItem } from '@shared/types/auth'
import type { InterestingItem } from '@shared/types/discover'
import type { Release, ReleaseComment } from '@shared/types/release'
import { CollectionCard } from '../components/CollectionCard'
import { useDiscoverHub } from '../hooks/useDiscover'
import { FALLBACK_APP_SETTINGS, useAppSettings } from '../hooks/useSettings'
import { formatGrade, formatUnixDate, pluralize } from '../utils/format'

interface DiscoverPageProps {
  isAuthenticated: boolean
  isRollingRandom: boolean
  onOpenAuth: () => void
  onOpenRelease: (releaseId: number) => void
  onOpenProfile: (profileId: number) => void
  onOpenCollection: (collectionId: number) => void
  onOpenPopular: () => void
  onOpenSchedule: () => void
  onOpenCollections: () => void
  onOpenFilter: () => void
  onRollRandom: () => void
  onOpenWatchingAll: () => void
  onOpenRecommendationsAll: () => void
}

const BANNER_INTERVAL_MS = 7000
const BANNER_TICK_MS = 70

const EMPTY_INTERESTING: InterestingItem[] = []
const EMPTY_RELEASES: Release[] = []
const EMPTY_COLLECTIONS: CollectionItem[] = []
const EMPTY_COMMENTS: ReleaseComment[] = []

function formatPosterEpisodes(release: Release): string {
  const released = release.episodes_released
  const total = release.episodes_total
  if (released != null && total != null && released > 0 && released < total) {
    return `${released}/${total} эп`
  }
  if (total != null && total > 0) {
    return `${total} эп`
  }
  if (released != null && released > 0) {
    return `${released} эп`
  }
  return '? эп'
}

interface BannerMediaProps {
  item: InterestingItem
  disableAnimation: boolean
}

function BannerMedia({ item, disableAnimation }: BannerMediaProps): React.JSX.Element {
  const [videoError, setVideoError] = useState(false)
  const [imgError, setImgError] = useState(false)
  const animUrl = item.image_animation?.trim() || ''
  const isMp4 = animUrl.toLowerCase().endsWith('.mp4')

  if (isMp4 && !videoError && !disableAnimation) {
    return (
      <video
        key={animUrl}
        src={animUrl}
        poster={item.image || undefined}
        autoPlay
        loop
        muted
        playsInline
        onError={() => setVideoError(true)}
        className="h-full w-full object-cover"
      />
    )
  }

  const fallbackSrc = (!isMp4 && !disableAnimation && animUrl) || item.image
  if (fallbackSrc && !imgError) {
    return (
      <img
        key={fallbackSrc}
        src={fallbackSrc}
        alt={item.title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-cover"
      />
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#222226] text-zinc-600">
      <Film className="h-10 w-10" />
    </div>
  )
}

interface InterestingCarouselProps {
  items: InterestingItem[]
  resourceSaverMode: boolean
  onSelect: (item: InterestingItem) => void
}

function InterestingCarousel({
  items,
  resourceSaverMode,
  onSelect
}: InterestingCarouselProps): React.JSX.Element | null {
  const [activeIndex, setActiveIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  const safeIndex = items.length > 0 ? activeIndex % items.length : 0
  const nextIndex = items.length > 1 ? (safeIndex + 1) % items.length : null

  useEffect(() => {
    if (items.length <= 1 || isHovered || resourceSaverMode) {
      return
    }
    const stepPercent = (BANNER_TICK_MS / BANNER_INTERVAL_MS) * 100
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + stepPercent >= 100) {
          setActiveIndex((idx) => (idx + 1) % items.length)
          return 0
        }
        return prev + stepPercent
      })
    }, BANNER_TICK_MS)

    return () => window.clearInterval(timer)
  }, [items.length, isHovered, resourceSaverMode])

  if (items.length === 0) {
    return null
  }

  const activeItem = items[safeIndex]
  const peekItem = nextIndex !== null ? items[nextIndex] : null

  const goPrev = (): void => {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length)
    setProgress(0)
  }

  const goNext = (): void => {
    setActiveIndex((prev) => (prev + 1) % items.length)
    setProgress(0)
  }

  return (
    <section
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div
          data-dark-surface="true"
          className="group relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B]"
        >
          <button
            type="button"
            onClick={() => onSelect(activeItem)}
            className="block w-full cursor-pointer text-left focus:outline-none"
          >
            <div className="relative aspect-[16/8.2] w-full overflow-hidden bg-[#141417]">
              <BannerMedia
                key={activeItem.id}
                item={activeItem}
                disableAnimation={resourceSaverMode}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/30 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <h2 className="line-clamp-2 text-xl font-bold text-white drop-shadow sm:text-2xl">
                  {activeItem.title}
                </h2>
                {activeItem.description?.trim() && (
                  <p className="mt-1.5 line-clamp-2 max-w-xl text-xs text-zinc-200 sm:text-sm">
                    {activeItem.description.trim()}
                  </p>
                )}
              </div>

              <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
                <div
                  style={{ width: `${Math.min(100, progress)}%` }}
                  className="h-full bg-[#EAEAEA] transition-[width] duration-75 ease-linear"
                />
              </div>
            </div>
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Предыдущий баннер"
                className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-black/55 text-white opacity-80 backdrop-blur-sm transition-all hover:bg-black/80 hover:opacity-100"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Следующий баннер"
                className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-black/55 text-white opacity-80 backdrop-blur-sm transition-all hover:bg-black/80 hover:opacity-100"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {peekItem && (
          <button
            type="button"
            data-dark-surface="true"
            onClick={() => onSelect(peekItem)}
            className="group relative hidden cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-[#18181B] text-left transition-colors hover:border-white/[0.16] lg:flex"
          >
            <div className="relative flex-1 overflow-hidden bg-[#141417]">
              {peekItem.image ? (
                <img
                  src={peekItem.image}
                  alt={peekItem.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-100"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-600">
                  <Film className="h-8 w-8" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
                  Далее
                </span>
                <h3 className="mt-2 line-clamp-2 text-base font-semibold text-white">
                  {peekItem.title}
                </h3>
                {peekItem.description?.trim() && (
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-300">
                    {peekItem.description.trim()}
                  </p>
                )}
              </div>
            </div>
          </button>
        )}
      </div>

      {items.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Баннер ${idx + 1}`}
              onClick={() => {
                setActiveIndex(idx)
                setProgress(0)
              }}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                idx === safeIndex ? 'w-6 bg-[#EAEAEA]' : 'w-1.5 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}

interface PosterShelfItemProps {
  release: Release
  onOpen: (releaseId: number) => void
}

function PosterShelfItem({ release, onOpen }: PosterShelfItemProps): React.JSX.Element {
  const [imgError, setImgError] = useState(false)
  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'

  return (
    <button
      type="button"
      onClick={() => onOpen(release.id)}
      className="group flex w-36 shrink-0 cursor-pointer flex-col text-left sm:w-40"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#222226]">
        {release.image && !imgError ? (
          <img
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-7 w-7" />
          </div>
        )}
      </div>

      <span className="mt-2 line-clamp-2 text-xs leading-snug font-medium text-zinc-100 group-hover:text-white">
        {title}
      </span>

      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
        <span>{formatPosterEpisodes(release)}</span>
        {release.grade != null && release.grade > 0 && (
          <>
            <span className="text-zinc-600">•</span>
            <span className="inline-flex items-center gap-0.5 text-zinc-200">
              {formatGrade(release.grade, 1)}
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
            </span>
          </>
        )}
      </div>
    </button>
  )
}

interface DiscussingCardProps {
  release: Release
  onOpen: (releaseId: number) => void
}

function DiscussingCard({ release, onOpen }: DiscussingCardProps): React.JSX.Element {
  const [imgError, setImgError] = useState(false)
  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const commentsCount = release.comment_count || release.comments_count || 0

  return (
    <button
      type="button"
      onClick={() => onOpen(release.id)}
      className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-[#18181B] p-3 text-left transition-colors hover:border-white/[0.15] hover:bg-[#222226]"
    >
      <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-xl bg-[#222226]">
        {release.image && !imgError ? (
          <img
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold text-zinc-100 group-hover:text-white">
          {title}
        </h3>

        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <span>{formatPosterEpisodes(release)}</span>
          {release.grade != null && release.grade > 0 && (
            <>
              <span className="text-zinc-600">•</span>
              <span className="inline-flex items-center gap-1 text-zinc-200">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {formatGrade(release.grade, 1)}
              </span>
            </>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <MessageCircle className="h-3.5 w-3.5 text-zinc-500" />
          <span>{pluralize(commentsCount, 'комментарий', 'комментария', 'комментариев')}</span>
        </div>
      </div>
    </button>
  )
}

interface WeekCommentCardProps {
  comment: ReleaseComment
  isRevealed: boolean
  onReveal: (id: number) => void
  onOpenProfile: (profileId: number) => void
  onOpenRelease: (releaseId: number) => void
}

function WeekCommentCard({
  comment,
  isRevealed,
  onReveal,
  onOpenProfile,
  onOpenRelease
}: WeekCommentCardProps): React.JSX.Element {
  const [avatarError, setAvatarError] = useState(false)
  const showSpoiler = comment.is_spoiler && !isRevealed
  const releaseTitle =
    comment.release?.title_ru?.trim() || comment.release?.title_original?.trim() || null
  const score = comment.likes_count

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#18181B] p-4">
      <div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenProfile(comment.profile.id)}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-500 transition-opacity hover:opacity-85"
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
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenProfile(comment.profile.id)}
                className="truncate cursor-pointer text-sm font-semibold text-zinc-100 hover:text-white hover:underline"
              >
                {comment.profile.login}
              </button>
              {comment.profile.is_verified && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              )}
              {comment.profile.badge_url && (
                <img
                  src={comment.profile.badge_url}
                  alt={comment.profile.badge_name || ''}
                  title={comment.profile.badge_name || ''}
                  referrerPolicy="no-referrer"
                  className="h-4 w-4 shrink-0 object-contain"
                />
              )}
            </div>

            {comment.release && releaseTitle && (
              <button
                type="button"
                onClick={() => onOpenRelease(comment.release!.id)}
                className="mt-0.5 inline-flex max-w-full cursor-pointer items-center gap-0.5 text-xs text-zinc-400 transition-colors hover:text-white"
              >
                <span className="truncate">
                  к релизу <span className="text-zinc-300">{releaseTitle}</span>
                </span>
                <ChevronRight className="h-3 w-3 shrink-0" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3">
          {showSpoiler ? (
            <button
              type="button"
              onClick={() => onReveal(comment.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3.5 py-2.5 text-left text-xs font-medium text-amber-200 hover:bg-amber-500/15"
            >
              <span>Комментарий может содержать спойлер. Нажмите, чтобы прочитать</span>
              <Eye className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <p className="line-clamp-4 text-sm leading-relaxed whitespace-pre-line text-zinc-200">
              {comment.message}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
        <span>{formatUnixDate(comment.timestamp)}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            score > 0
              ? 'bg-[#4CAF50]/15 text-[#4CAF50]'
              : score < 0
                ? 'bg-red-500/15 text-red-400'
                : 'bg-[#222226] text-zinc-400'
          }`}
        >
          <ThumbsUp className="h-3 w-3" />
          {score > 0 ? `+${score}` : score}
        </span>
      </div>
    </article>
  )
}

export function DiscoverPage({
  isAuthenticated,
  isRollingRandom,
  onOpenAuth,
  onOpenRelease,
  onOpenProfile,
  onOpenCollection,
  onOpenPopular,
  onOpenSchedule,
  onOpenCollections,
  onOpenFilter,
  onRollRandom,
  onOpenWatchingAll,
  onOpenRecommendationsAll
}: DiscoverPageProps): React.JSX.Element {
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<number>>(() => new Set())
  const hubQuery = useDiscoverHub()
  const settingsQuery = useAppSettings()
  const resourceSaverMode = (settingsQuery.data ?? FALLBACK_APP_SETTINGS).resourceSaverMode

  const interesting = useMemo(
    () => (hubQuery.data?.interesting ?? EMPTY_INTERESTING).filter((item) => !item.is_hidden),
    [hubQuery.data?.interesting]
  )
  const watching = hubQuery.data?.watching ?? EMPTY_RELEASES
  const discussing = hubQuery.data?.discussing ?? EMPTY_RELEASES
  const collections = hubQuery.data?.collections ?? EMPTY_COLLECTIONS
  const recommendations = hubQuery.data?.recommendations ?? EMPTY_RELEASES
  const comments = hubQuery.data?.comments ?? EMPTY_COMMENTS

  const handleSelectInteresting = (item: InterestingItem): void => {
    const rawAction = item.action?.trim() ?? ''
    const numericId = Number(rawAction)
    if (item.type === 1 && Number.isFinite(numericId) && numericId > 0) {
      onOpenRelease(numericId)
      return
    }
    if (item.type === 2 && Number.isFinite(numericId) && numericId > 0) {
      onOpenCollection(numericId)
      return
    }
    if (/^https?:\/\//i.test(rawAction)) {
      window.open(rawAction, '_blank', 'noopener,noreferrer')
    }
  }

  const handleRevealSpoiler = (id: number): void => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <h1 className="text-lg font-semibold text-white">Обзор</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-6xl space-y-8 pb-8">
          {hubQuery.isPending ? (
            <div className="space-y-6">
              <div className="h-64 animate-pulse rounded-3xl border border-white/[0.08] bg-[#18181B]" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Array.from({ length: 5 }, (_, idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                  />
                ))}
              </div>
              <div className="flex gap-4 overflow-hidden">
                {Array.from({ length: 6 }, (_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[2/3] w-36 shrink-0 animate-pulse rounded-xl border border-white/[0.08] bg-[#18181B]"
                  />
                ))}
              </div>
            </div>
          ) : hubQuery.isError ? (
            <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
              <AlertCircle className="h-8 w-8 text-red-400" />
              <h2 className="mt-3 text-base font-semibold text-white">
                Не удалось загрузить Обзор
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">{hubQuery.error?.message}</p>
              <button
                type="button"
                onClick={() => {
                  void hubQuery.refetch()
                }}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] hover:bg-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Повторить
              </button>
            </div>
          ) : (
            <>
              <InterestingCarousel
                items={interesting}
                resourceSaverMode={resourceSaverMode}
                onSelect={handleSelectInteresting}
              />

              <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <button
                  type="button"
                  onClick={onOpenPopular}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#18181B] px-3 py-4 transition-colors hover:border-white/[0.16] hover:bg-[#222226]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                    <Flame className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-zinc-100">Популярное</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSchedule}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#18181B] px-3 py-4 transition-colors hover:border-white/[0.16] hover:bg-[#222226]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                    <Calendar className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-zinc-100">Расписание</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCollections}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#18181B] px-3 py-4 transition-colors hover:border-white/[0.16] hover:bg-[#222226]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-zinc-100">Коллекции</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenFilter}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#18181B] px-3 py-4 transition-colors hover:border-white/[0.16] hover:bg-[#222226]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <SlidersHorizontal className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-zinc-100">Фильтр</span>
                </button>

                <button
                  type="button"
                  disabled={isRollingRandom}
                  onClick={onRollRandom}
                  className="col-span-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#18181B] px-3 py-4 transition-colors hover:border-[#4A4259] hover:bg-[#4A4259]/25 disabled:opacity-60 sm:col-span-1"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4A4259]/45 text-zinc-100">
                    {isRollingRandom ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Shuffle className="h-5 w-5" />
                    )}
                  </span>
                  <span className="text-xs font-medium text-zinc-100">Рандом</span>
                </button>
              </section>

              {watching.length > 0 && (
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-white">Смотрят сейчас</h2>
                    <button
                      type="button"
                      onClick={onOpenWatchingAll}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
                    >
                      Показать все
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-3.5 overflow-x-auto pb-2">
                    {watching.slice(0, 16).map((release) => (
                      <PosterShelfItem key={release.id} release={release} onOpen={onOpenRelease} />
                    ))}
                  </div>
                </section>
              )}

              {discussing.length > 0 && (
                <section className="space-y-3.5">
                  <h2 className="text-base font-semibold text-white">Обсуждаемое сегодня</h2>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {discussing.map((release) => (
                      <DiscussingCard key={release.id} release={release} onOpen={onOpenRelease} />
                    ))}
                  </div>
                </section>
              )}

              {collections.length > 0 && (
                <section className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-white">Коллекции недели</h2>
                    <button
                      type="button"
                      onClick={onOpenCollections}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
                    >
                      Показать все
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {collections.map((collection) => (
                      <CollectionCard
                        key={collection.id}
                        collection={collection}
                        className="w-72 shrink-0"
                        onSelect={onOpenCollection}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white">Рекомендации</h2>
                    <p className="text-xs text-zinc-500">На основе ваших оценок</p>
                  </div>
                  {isAuthenticated && recommendations.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenRecommendationsAll}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
                    >
                      Показать все
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {isAuthenticated && recommendations.length > 0 ? (
                  <div className="flex gap-3.5 overflow-x-auto pb-2">
                    {recommendations.slice(0, 16).map((release) => (
                      <PosterShelfItem key={release.id} release={release} onOpen={onOpenRelease} />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#18181B] p-5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4A4259]/35 text-zinc-200">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <p className="max-w-xl text-sm leading-relaxed text-zinc-300">
                        Продолжайте смотреть и оценивать аниме. Чем честнее выставлены оценки, тем
                        точнее будут подобраны рекомендации.
                      </p>
                    </div>

                    {!isAuthenticated && (
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-colors hover:bg-white"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Войти в аккаунт
                      </button>
                    )}
                  </div>
                )}
              </section>

              {comments.length > 0 && (
                <section className="space-y-3.5">
                  <h2 className="text-base font-semibold text-white">Комментарии недели</h2>
                  <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                    {comments.map((comment) => (
                      <WeekCommentCard
                        key={comment.id}
                        comment={comment}
                        isRevealed={revealedSpoilers.has(comment.id)}
                        onReveal={handleRevealSpoiler}
                        onOpenProfile={onOpenProfile}
                        onOpenRelease={onOpenRelease}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
