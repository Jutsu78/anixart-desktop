import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  Film,
  FolderPlus,
  Info,
  Loader2,
  MessageSquare,
  Mic,
  PauseCircle,
  Play,
  Plus,
  RefreshCw,
  Shuffle,
  Star,
  XCircle
} from 'lucide-react'
import type { BookmarkListStatus } from '@shared/types/auth'
import type { Release, ReleaseVideo } from '@shared/types/release'
import { ReleaseCollectionsModal } from '../components/CollectionModals'
import { ReleaseComments } from '../components/ReleaseComments'
import { ReleaseFranchise } from '../components/ReleaseFranchise'
import { ReleaseRatingsLists } from '../components/ReleaseRatingsLists'
import { ScreenshotLightbox } from '../components/ScreenshotLightbox'
import { WatchModal, type WatchInitialSelection } from '../components/WatchModal'
import { SEASON_LABELS } from '../constants/catalog'
import {
  useDeleteReleaseVote,
  useSetReleaseListStatus,
  useSetReleaseVote,
  useToggleReleaseFavorite
} from '../hooks/useBookmarks'
import {
  FALLBACK_PLAYBACK_SETTINGS,
  usePlaybackSettings,
  useReleasePlaybackState
} from '../hooks/usePlayback'
import { useReleaseDetails, useReleaseVideos } from '../hooks/useRelease'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'
import { isAllowedReleaseVideo } from '../utils/videoFilter'
import {
  formatAgeRating,
  formatApiText,
  formatBroadcastSchedule,
  formatGrade,
  formatPlayerTime,
  formatRussianCompact,
  formatUnixDate,
  normalizeImageUrl,
  pluralize
} from '../utils/format'

interface ReleasePageProps {
  releaseId: number
  isAuthenticated: boolean
  autoContinueSelection?: WatchInitialSelection | null
  onOpenAuth: () => void
  onBack: () => void
  onOpenRelease: (releaseId: number) => void
  onOpenProfile: (profileId: number) => void
  onOpenCollection: (collectionId: number) => void
  onSelectGenre: (genre: string) => void
  onRollRandom?: () => void
  isRollingRandom?: boolean
}

interface ServerLastViewInfo {
  position: number | null
  episodeName: string | null
  typeId?: number
  typeName?: string
  sourceId?: number
  sourceName?: string
}

function extractServerLastView(release: Release): ServerLastViewInfo | null {
  const ep = release.last_view_episode
  const position =
    typeof ep?.position === 'number' && Number.isFinite(ep.position) ? ep.position : null
  const rawSource = ep?.source && typeof ep.source === 'object' ? ep.source : null
  const rawType = rawSource?.type && typeof rawSource.type === 'object' ? rawSource.type : null
  const typeId =
    typeof rawType?.id === 'number'
      ? rawType.id
      : typeof rawSource?.type === 'number'
        ? rawSource.type
        : undefined
  const typeName = rawType?.name?.trim() || release.last_view_episode_type_name?.trim() || undefined
  const sourceId =
    typeof rawSource?.id === 'number'
      ? rawSource.id
      : typeof ep?.sourceId === 'number'
        ? ep.sourceId
        : typeof ep?.source === 'number'
          ? ep.source
          : undefined
  const sourceName = rawSource?.name?.trim() || undefined
  const episodeName =
    ep?.name?.trim() ||
    release.last_view_episode_name?.trim() ||
    (position !== null ? `${position} серия` : null)

  if (position === null && !episodeName) {
    return null
  }

  return {
    position,
    episodeName,
    typeId,
    typeName,
    sourceId,
    sourceName
  }
}

const LIST_STATUS_MENU = [
  { id: 0 as const, label: 'Не смотрю', color: '#71717A', icon: Plus },
  {
    id: 1 as const,
    label: BOOKMARK_STATUS_STYLES[1].label,
    color: BOOKMARK_STATUS_STYLES[1].color,
    icon: Eye
  },
  {
    id: 2 as const,
    label: BOOKMARK_STATUS_STYLES[2].label,
    color: BOOKMARK_STATUS_STYLES[2].color,
    icon: Clock
  },
  {
    id: 3 as const,
    label: BOOKMARK_STATUS_STYLES[3].label,
    color: BOOKMARK_STATUS_STYLES[3].color,
    icon: CheckCircle2
  },
  {
    id: 4 as const,
    label: BOOKMARK_STATUS_STYLES[4].label,
    color: BOOKMARK_STATUS_STYLES[4].color,
    icon: PauseCircle
  },
  {
    id: 5 as const,
    label: BOOKMARK_STATUS_STYLES[5].label,
    color: BOOKMARK_STATUS_STYLES[5].color,
    icon: XCircle
  }
] as const

interface ListStatusBottomSheetProps {
  open: boolean
  activeStatusId: number
  isSaving: boolean
  onClose: () => void
  onSelect: (statusId: 0 | BookmarkListStatus) => void
}

function ListStatusBottomSheet({
  open,
  activeStatusId,
  isSaving,
  onClose,
  onSelect
}: ListStatusBottomSheetProps): React.JSX.Element | null {
  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) {
    return null
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md animate-[anix-sheet-up_180ms_ease-out] rounded-t-3xl border-x border-t border-white/10 bg-[#18181B] px-3 pt-3 pb-4 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

        <div className="space-y-1">
          {LIST_STATUS_MENU.map((status) => {
            const isSelected = activeStatusId === status.id
            return (
              <button
                key={status.id}
                type="button"
                disabled={isSaving}
                onClick={() => onSelect(status.id)}
                style={isSelected ? { backgroundColor: `${status.color}22` } : undefined}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors disabled:opacity-60 ${
                  isSelected ? 'text-white' : 'text-zinc-200 hover:bg-[#222226]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  <span>{status.label}</span>
                </span>
                {isSelected && (
                  <Check className="h-4 w-4 shrink-0" style={{ color: status.color }} />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function buildDetailsRows(release: Release): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = []

  if (release.country?.trim()) {
    rows.push({ label: 'Страна', value: release.country.trim() })
  }

  const seasonLabel = release.season ? SEASON_LABELS[release.season] : undefined
  const seasonText = [seasonLabel, release.year ? `${release.year} г.` : null]
    .filter(Boolean)
    .join(' ')
  if (seasonText) {
    rows.push({ label: 'Сезон', value: seasonText })
  }

  const epParts: string[] = []
  if (release.episodes_released != null && release.episodes_total != null) {
    epParts.push(`${release.episodes_released} из ${release.episodes_total}`)
  } else if (release.episodes_total != null) {
    epParts.push(String(release.episodes_total))
  } else if (release.episodes_released != null && release.episodes_released > 0) {
    epParts.push(String(release.episodes_released))
  }
  if (release.duration > 0) {
    epParts.push(`по ${release.duration} мин`)
  }
  if (epParts.length > 0) {
    rows.push({ label: 'Эпизоды', value: epParts.join(' • ') })
  }

  const releaseDateText =
    release.release_date?.trim() ||
    (release.aired_on_date > 0 ? formatUnixDate(release.aired_on_date) : '')
  const broadcastSchedule = formatBroadcastSchedule(release.broadcast)
  const airInfo = [releaseDateText, broadcastSchedule].filter(Boolean).join(' • ')
  if (airInfo) {
    rows.push({ label: 'Выход', value: airInfo })
  }

  if (release.studio?.trim()) {
    rows.push({ label: 'Студия', value: release.studio.trim() })
  }
  if (release.director?.trim()) {
    rows.push({ label: 'Режиссёр', value: release.director.trim() })
  }
  if (release.author?.trim()) {
    rows.push({ label: 'Автор оригинала', value: release.author.trim() })
  }
  if (release.source?.trim()) {
    rows.push({ label: 'Первоисточник', value: release.source.trim() })
  }

  return rows
}

function formatEpisodesMetric(release: Release): { top: string; bottom: string } {
  let top = '? эп.'
  if (release.status?.id === 3) {
    top = release.episodes_total ? `${release.episodes_total} эп.` : 'Анонс'
  } else if (
    release.episodes_released != null &&
    release.episodes_total != null &&
    release.episodes_released < release.episodes_total
  ) {
    top = `${release.episodes_released} / ${release.episodes_total} эп.`
  } else if (release.episodes_total != null && release.episodes_total > 0) {
    top = `${release.episodes_total} эп.`
  } else if (release.episodes_released != null && release.episodes_released > 0) {
    top = `${release.episodes_released} эп.`
  }

  const bottom = release.duration > 0 ? `по ${release.duration} мин` : 'длительность не указана'
  return { top, bottom }
}

interface ReleaseVideoCardProps {
  video: ReleaseVideo
  fallbackTitle: string
}

function ReleaseVideoCard({ video, fallbackTitle }: ReleaseVideoCardProps): React.JSX.Element {
  const [thumbError, setThumbError] = useState(false)
  const thumbUrl = normalizeImageUrl(video.image)
  const showImage = Boolean(thumbUrl) && !thumbError

  return (
    <a
      href={video.url}
      target="_blank"
      rel="noreferrer"
      className="group flex w-60 shrink-0 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#222226] transition-colors hover:border-white/[0.18]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#141417]">
        {showImage && thumbUrl && (
          <img
            src={thumbUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setThumbError(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        )}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity ${
            showImage ? 'bg-black/30 opacity-85 group-hover:opacity-100' : 'bg-[#141417]'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-black/70 text-white backdrop-blur-sm transition-transform duration-200 group-hover:scale-105">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <span className="line-clamp-2 text-xs font-medium text-zinc-100">
          {video.title?.trim() || fallbackTitle}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
          {video.hosting?.name || 'Видео'}
          <ExternalLink className="h-3 w-3" />
        </span>
      </div>
    </a>
  )
}

export function ReleasePage({
  releaseId,
  isAuthenticated,
  autoContinueSelection,
  onOpenAuth,
  onBack,
  onOpenRelease,
  onOpenProfile,
  onOpenCollection,
  onSelectGenre,
  onRollRandom,
  isRollingRandom = false
}: ReleasePageProps): React.JSX.Element {
  const [posterLoaded, setPosterLoaded] = useState(false)
  const [posterError, setPosterError] = useState(false)
  const [descExpanded, setDescExpanded] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [statusMenuOpen, setStatusMenuOpen] = useState(false)
  const [collectionsModalOpen, setCollectionsModalOpen] = useState(false)
  const [guestHint, setGuestHint] = useState<string | null>(null)
  const [activeVideoCategoryId, setActiveVideoCategoryId] = useState<number | null>(null)
  const [watchOpen, setWatchOpen] = useState(() => Boolean(autoContinueSelection))
  const [watchInitialSelection, setWatchInitialSelection] = useState<WatchInitialSelection | null>(
    () => autoContinueSelection ?? null
  )

  const commentsRef = useRef<HTMLDivElement | null>(null)

  const releaseQuery = useReleaseDetails(releaseId)
  const videosQuery = useReleaseVideos(releaseId)
  const playbackStateQuery = useReleasePlaybackState(releaseId)
  const playbackSettingsQuery = usePlaybackSettings()
  const setListStatus = useSetReleaseListStatus()
  const toggleFavorite = useToggleReleaseFavorite()
  const setVote = useSetReleaseVote()
  const deleteVote = useDeleteReleaseVote()

  const handlePosterRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setPosterLoaded(true)
    }
  }, [])

  const release = releaseQuery.data
  const videoBlocks = useMemo(() => {
    const blocks = videosQuery.data?.blocks ?? []
    return blocks
      .map((block) => ({
        ...block,
        videos: block.videos.filter(isAllowedReleaseVideo)
      }))
      .filter((block) => block.videos.length > 0)
  }, [videosQuery.data?.blocks])

  const selectedVideoBlock = useMemo(() => {
    if (videoBlocks.length === 0) {
      return null
    }
    if (activeVideoCategoryId != null) {
      const found = videoBlocks.find((block) => block.category.id === activeVideoCategoryId)
      if (found) {
        return found
      }
    }
    return videoBlocks[0]
  }, [videoBlocks, activeVideoCategoryId])

  const genres = useMemo(() => {
    if (!release?.genres) {
      return []
    }
    return release.genres
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  }, [release])

  const screenshots = useMemo(() => {
    if (!release) {
      return []
    }
    return release.screenshot_images.filter((url) => url.trim().length > 0)
  }, [release])

  const detailsRows = useMemo(() => (release ? buildDetailsRows(release) : []), [release])

  const triggerGuestHint = (message: string): void => {
    setGuestHint(message)
  }

  if (releaseQuery.isPending) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10] px-6 py-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-col gap-6 md:flex-row">
              <div className="aspect-[2/3] w-48 shrink-0 animate-pulse rounded-2xl bg-[#18181B]" />
              <div className="flex-1 space-y-4">
                <div className="h-8 w-2/3 animate-pulse rounded-lg bg-[#18181B]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[#18181B]" />
                <div className="h-20 w-full animate-pulse rounded-2xl bg-[#18181B]" />
                <div className="h-12 w-full animate-pulse rounded-full bg-[#18181B]" />
              </div>
            </div>
            <div className="h-40 animate-pulse rounded-2xl bg-[#18181B]" />
          </div>
        </div>
      </div>
    )
  }

  if (releaseQuery.isError || !release) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10] px-6 py-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Назад
          </button>
        </header>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-400" />
            <h2 className="mt-3 text-base font-semibold text-white">Не удалось загрузить релиз</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              {releaseQuery.error?.message || 'Проверьте подключение к сети и попробуйте снова.'}
            </p>
            <button
              type="button"
              onClick={() => {
                void releaseQuery.refetch()
              }}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-sm font-medium text-[#111113] hover:bg-white"
            >
              <RefreshCw className="h-4 w-4" />
              Повторить
            </button>
          </div>
        </div>
      </div>
    )
  }

  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const ageRating = formatAgeRating(release.age_rating)
  const episodesMetric = formatEpisodesMetric(release)
  const seasonLabel = release.season ? SEASON_LABELS[release.season] : undefined
  const seasonTop = [seasonLabel, release.year].filter(Boolean).join(' ') || 'Год не указан'
  const typeStatusBottom =
    [release.category?.name?.toLowerCase(), release.status?.name?.toLowerCase()]
      .filter(Boolean)
      .join(' • ') || 'релиз'
  const description = formatApiText(release.description)
  const note = formatApiText(release.note)
  const isLongDescription = description.length > 320
  const playbackSettings = playbackSettingsQuery.data ?? FALLBACK_PLAYBACK_SETTINGS
  const lastEpisode = playbackStateQuery.data?.lastEpisode ?? null
  const serverLastView = extractServerLastView(release)
  const canContinueFromServer = Boolean(
    !lastEpisode &&
    isAuthenticated &&
    serverLastView &&
    (serverLastView.typeId !== undefined || serverLastView.typeName !== undefined)
  )
  const showContinueButton = Boolean(
    playbackSettings.continueFromLast && (lastEpisode || canContinueFromServer)
  )
  const continueSubtitle = lastEpisode
    ? `${lastEpisode.name}${lastEpisode.timeSec > 0 ? ` • ${formatPlayerTime(lastEpisode.timeSec)}` : ''}`
    : (serverLastView?.episodeName ?? '')

  const handleOpenWatch = (): void => {
    if (showContinueButton && lastEpisode) {
      setWatchInitialSelection({
        typeId: lastEpisode.typeId,
        typeName: lastEpisode.typeName,
        sourceId: lastEpisode.sourceId,
        sourceName: lastEpisode.sourceName,
        focusPosition: lastEpisode.position
      })
    } else if (showContinueButton && canContinueFromServer && serverLastView) {
      setWatchInitialSelection({
        typeId: serverLastView.typeId,
        typeName: serverLastView.typeName,
        sourceId: serverLastView.sourceId,
        sourceName: serverLastView.sourceName,
        focusPosition: serverLastView.position ?? undefined
      })
    } else {
      setWatchInitialSelection(null)
    }
    setWatchOpen(true)
  }

  const handleOpenVoiceovers = (): void => {
    setWatchInitialSelection(null)
    setWatchOpen(true)
  }

  const currentListStatus =
    LIST_STATUS_MENU.find((item) => item.id === (release.profile_list_status ?? 0)) ??
    LIST_STATUS_MENU[0]

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0E0E10]">
      <div className="flex-1 overflow-y-auto">
        <div className="relative overflow-hidden border-b border-white/[0.08]">
          {release.image && (
            <img
              src={release.image}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-2xl"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0E10]/70 via-[#0E0E10]/85 to-[#0E0E10]" />

          <div className="relative mx-auto max-w-6xl px-6 pt-4 pb-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.12] bg-[#18181B]/80 px-4 py-2 text-xs font-medium text-zinc-100 backdrop-blur-md transition-colors hover:bg-[#222226]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Назад
              </button>
              <span className="text-xs font-medium text-zinc-400">ID #{release.id}</span>
            </div>

            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              <div className="relative aspect-[2/3] w-44 shrink-0 self-center overflow-hidden rounded-2xl border border-white/[0.12] bg-[#222226] shadow-2xl md:w-52 md:self-auto">
                {!posterLoaded && !posterError && release.image && (
                  <div className="absolute inset-0 animate-pulse bg-[#28282E]" />
                )}
                {release.image && !posterError ? (
                  <img
                    key={release.image}
                    ref={handlePosterRef}
                    src={release.image}
                    alt={title}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onLoad={() => setPosterLoaded(true)}
                    onError={() => setPosterError(true)}
                    className={`h-full w-full object-cover transition-opacity duration-200 ${
                      posterLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-600">
                    <Film className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl leading-tight font-bold text-white md:text-3xl">
                      {title}
                    </h1>
                    {ageRating && (
                      <span className="inline-flex items-center rounded-lg border border-white/[0.14] bg-[#222226]/90 px-2 py-0.5 text-xs font-semibold text-zinc-200">
                        {ageRating}
                      </span>
                    )}
                  </div>
                  {release.title_original && release.title_original !== title && (
                    <p className="mt-1.5 text-sm text-zinc-400">{release.title_original}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#18181B]/85 backdrop-blur-md sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="px-4 py-3 text-center">
                    <div className="inline-flex items-center justify-center gap-1 text-base font-bold text-white">
                      <span>
                        {release.grade != null && release.grade > 0
                          ? formatGrade(release.grade, 1)
                          : '—'}
                      </span>
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-400">
                      {release.vote_count > 0
                        ? `${formatRussianCompact(release.vote_count)} оценок`
                        : 'Нет оценок'}
                    </div>
                  </div>

                  <div className="px-4 py-3 text-center">
                    <div className="text-base font-bold text-white">{episodesMetric.top}</div>
                    <div className="mt-0.5 text-xs text-zinc-400">{episodesMetric.bottom}</div>
                  </div>

                  <div className="px-4 py-3 text-center">
                    <div className="text-base font-bold text-white">{seasonTop}</div>
                    <div className="mt-0.5 text-xs text-zinc-400">{typeStatusBottom}</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-stretch gap-2.5">
                    <button
                      type="button"
                      disabled={release.is_play_disabled}
                      onClick={handleOpenWatch}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] shadow-lg transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Play className="h-4 w-4 shrink-0 fill-current" />
                      {showContinueButton ? (
                        <span className="flex flex-wrap items-center justify-center gap-x-2">
                          <span>Продолжить</span>
                          {continueSubtitle && (
                            <span className="text-xs font-medium text-[#111113]/70">
                              {continueSubtitle}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span>{release.is_play_disabled ? 'Просмотр недоступен' : 'Смотреть'}</span>
                      )}
                    </button>

                    {showContinueButton && !release.is_play_disabled && (
                      <button
                        type="button"
                        onClick={handleOpenVoiceovers}
                        title="Выбрать другую озвучку"
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#18181B]/90 px-4 py-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
                      >
                        <Mic className="h-4 w-4" />
                        <span>Озвучки</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <button
                      type="button"
                      disabled={setListStatus.isPending}
                      onClick={() => {
                        if (!isAuthenticated) {
                          onOpenAuth()
                          return
                        }
                        setStatusMenuOpen(true)
                      }}
                      style={
                        currentListStatus.id !== 0
                          ? {
                              backgroundColor: `${currentListStatus.color}20`,
                              borderColor: `${currentListStatus.color}55`,
                              color: currentListStatus.color
                            }
                          : undefined
                      }
                      className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-center transition-colors disabled:opacity-60 ${
                        currentListStatus.id !== 0
                          ? 'font-medium hover:opacity-90'
                          : 'border-white/[0.08] bg-[#18181B]/90 text-zinc-300 hover:bg-[#222226]'
                      }`}
                    >
                      {(() => {
                        const StatusIcon = currentListStatus.icon
                        return (
                          <StatusIcon
                            className={`h-4 w-4 ${currentListStatus.id === 0 ? 'text-zinc-400' : ''}`}
                          />
                        )
                      })()}
                      <span className="truncate text-xs">
                        {currentListStatus.id === 0 ? 'В список' : currentListStatus.label}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={toggleFavorite.isPending}
                      onClick={() => {
                        if (!isAuthenticated) {
                          triggerGuestHint(
                            'Добавление в «Избранное» доступно после входа в аккаунт.'
                          )
                          return
                        }
                        toggleFavorite.mutate(
                          {
                            releaseId: release.id,
                            isFavorite: !release.is_favorite
                          },
                          {
                            onError: (err) => triggerGuestHint(err.message)
                          }
                        )
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-center transition-colors disabled:opacity-60 ${
                        release.is_favorite
                          ? 'border-amber-500/45 bg-amber-500/20 text-amber-300 hover:bg-amber-500/25'
                          : 'border-white/[0.08] bg-[#18181B]/90 text-zinc-300 hover:bg-[#222226]'
                      }`}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          release.is_favorite ? 'fill-current text-[#F59E0B]' : 'text-zinc-400'
                        }`}
                      />
                      <span className="text-xs">
                        Избранное • {formatRussianCompact(release.favorites_count)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        commentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.08] bg-[#18181B]/90 px-3 py-2.5 text-center transition-colors hover:bg-[#222226]"
                    >
                      <MessageSquare className="h-4 w-4 text-zinc-300" />
                      <span className="text-xs text-zinc-300">
                        Комментарии • {formatRussianCompact(release.comment_count)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCollectionsModalOpen(true)}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.08] bg-[#18181B]/90 px-3 py-2.5 text-center transition-colors hover:bg-[#222226]"
                    >
                      <FolderPlus className="h-4 w-4 text-zinc-300" />
                      <span className="text-xs text-zinc-300">
                        В коллекцию • {formatRussianCompact(release.collection_count)}
                      </span>
                    </button>
                  </div>

                  {guestHint && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#18181B]/95 px-3.5 py-2 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-2">
                        <Info className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        {guestHint}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        {!isAuthenticated && (
                          <button
                            type="button"
                            onClick={() => {
                              setGuestHint(null)
                              onOpenAuth()
                            }}
                            className="cursor-pointer rounded-full bg-[#EAEAEA] px-3 py-1 text-[11px] font-semibold text-[#111113] hover:bg-white"
                          >
                            Войти
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setGuestHint(null)}
                          className="cursor-pointer text-zinc-500 hover:text-zinc-200"
                        >
                          Скрыть
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-6">
              {(description || genres.length > 0) && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <h2 className="text-base font-semibold text-white">Описание</h2>

                  {description ? (
                    <div className="mt-2.5">
                      <p
                        className={`text-sm leading-relaxed whitespace-pre-line text-zinc-300 ${
                          !descExpanded && isLongDescription ? 'line-clamp-4' : ''
                        }`}
                      >
                        {description}
                      </p>
                      {isLongDescription && (
                        <button
                          type="button"
                          onClick={() => setDescExpanded((prev) => !prev)}
                          className="mt-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-200 hover:text-white"
                        >
                          {descExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              Свернуть
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              Развернуть
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-zinc-500">Описание отсутствует.</p>
                  )}

                  {genres.length > 0 && (
                    <div className="mt-4 border-t border-white/[0.06] pt-4">
                      <div className="mb-2.5 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                        Жанры
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {genres.map((genre) => (
                          <button
                            key={genre}
                            type="button"
                            onClick={() => onSelectGenre(genre)}
                            className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-3 py-1 text-xs font-medium text-zinc-200 capitalize transition-colors hover:border-[#4A4259] hover:bg-[#4A4259] hover:text-white"
                          >
                            {genre}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {screenshots.length > 0 && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-white">Кадры</h2>
                    <span className="text-xs text-zinc-400">
                      {pluralize(screenshots.length, 'кадр', 'кадра', 'кадров')}
                    </span>
                  </div>

                  <div className="mt-3.5 flex gap-3 overflow-x-auto pb-2">
                    {screenshots.map((url, index) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setLightboxIndex(index)}
                        className="group relative aspect-video w-52 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-white/[0.08] bg-[#222226]"
                      >
                        <img
                          src={url}
                          alt={`Кадр ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {videoBlocks.length > 0 && selectedVideoBlock && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-white">Видео</h2>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {videoBlocks.map((block) => {
                        const isActive = block.category.id === selectedVideoBlock.category.id
                        return (
                          <button
                            key={block.category.id}
                            type="button"
                            onClick={() => setActiveVideoCategoryId(block.category.id)}
                            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              isActive
                                ? 'bg-[#4A4259] text-white'
                                : 'border border-white/[0.08] bg-[#222226] text-zinc-300 hover:bg-[#2B2B31]'
                            }`}
                          >
                            {block.category.name} ({block.videos.length})
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                    {selectedVideoBlock.videos.slice(0, 12).map((video) => (
                      <ReleaseVideoCard
                        key={video.id}
                        video={video}
                        fallbackTitle={selectedVideoBlock.category.name}
                      />
                    ))}
                  </div>
                </section>
              )}

              <ReleaseFranchise release={release} onOpenRelease={onOpenRelease} />

              <ReleaseRatingsLists
                release={release}
                isAuthenticated={isAuthenticated}
                isVoting={setVote.isPending || deleteVote.isPending}
                onRequireAuth={onOpenAuth}
                onSetVote={(vote) => {
                  setVote.mutate(
                    { releaseId: release.id, vote },
                    { onError: (err) => triggerGuestHint(err.message) }
                  )
                }}
                onDeleteVote={() => {
                  deleteVote.mutate(release.id, {
                    onError: (err) => triggerGuestHint(err.message)
                  })
                }}
              />

              {release.recommended_releases.length > 0 && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <h2 className="text-base font-semibold text-white">Рекомендуем также</h2>

                  <div className="mt-4 flex gap-3.5 overflow-x-auto pb-2">
                    {release.recommended_releases.map((rec) => {
                      const recTitle =
                        rec.title_ru?.trim() || rec.title_original?.trim() || 'Без названия'
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => onOpenRelease(rec.id)}
                          className="group flex w-36 shrink-0 cursor-pointer flex-col text-left"
                        >
                          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#222226]">
                            {rec.image ? (
                              <img
                                src={rec.image}
                                alt={recTitle}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-zinc-600">
                                <Film className="h-6 w-6" />
                              </div>
                            )}
                            {rec.grade != null && rec.grade > 0 && (
                              <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                                {formatGrade(rec.grade, 1)}
                                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              </span>
                            )}
                          </div>
                          <span className="mt-2 line-clamp-2 text-xs font-medium text-zinc-200 group-hover:text-white">
                            {recTitle}
                          </span>
                          {rec.category?.name && (
                            <span className="mt-0.5 text-[11px] text-zinc-500">
                              {rec.category.name}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}

              <div ref={commentsRef}>
                <ReleaseComments
                  releaseId={release.id}
                  totalCount={release.comment_count}
                  initialComments={release.comments}
                  onOpenProfile={onOpenProfile}
                />
              </div>
            </div>

            <aside className="space-y-4">
              {detailsRows.length > 0 && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <h2 className="text-base font-semibold text-white">Подробности</h2>
                  <dl className="mt-3.5 divide-y divide-white/[0.06] text-xs">
                    {detailsRows.map((row) => (
                      <div key={row.label} className="flex justify-between gap-4 py-2.5">
                        <dt className="shrink-0 text-zinc-400">{row.label}</dt>
                        <dd className="text-right font-medium text-zinc-100">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {note && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
                  <h2 className="text-sm font-semibold text-white">Примечание</h2>
                  <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-zinc-400">
                    {note}
                  </p>
                </section>
              )}
            </aside>
          </div>
        </div>
      </div>

      <ListStatusBottomSheet
        open={statusMenuOpen}
        activeStatusId={currentListStatus.id}
        isSaving={setListStatus.isPending}
        onClose={() => setStatusMenuOpen(false)}
        onSelect={(statusId) => {
          setStatusMenuOpen(false)
          setListStatus.mutate(
            {
              releaseId: release.id,
              status: statusId,
              previousStatus: release.profile_list_status
            },
            {
              onError: (err) => triggerGuestHint(err.message)
            }
          )
        }}
      />

      <ScreenshotLightbox
        images={screenshots}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />

      <WatchModal
        open={watchOpen}
        releaseId={release.id}
        releaseTitle={title}
        isAuthenticated={isAuthenticated}
        initialSelection={watchInitialSelection}
        serverLastViewPosition={serverLastView?.position ?? null}
        onClose={() => {
          setWatchOpen(false)
          setWatchInitialSelection(null)
        }}
      />

      <ReleaseCollectionsModal
        open={collectionsModalOpen}
        releaseId={release.id}
        isAuthenticated={isAuthenticated}
        onClose={() => setCollectionsModalOpen(false)}
        onOpenAuth={onOpenAuth}
        onOpenCollection={onOpenCollection}
      />

      {onRollRandom && (
        <button
          type="button"
          disabled={isRollingRandom}
          onClick={onRollRandom}
          className="fixed right-6 bottom-6 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-2xl bg-[#4A4259] px-5 py-3.5 text-sm font-semibold text-white shadow-xl transition-colors hover:bg-[#5A506B] disabled:opacity-70"
        >
          {isRollingRandom ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Shuffle className="h-4 w-4" />
          )}
          <span>Ещё случайный</span>
        </button>
      )}
    </div>
  )
}
