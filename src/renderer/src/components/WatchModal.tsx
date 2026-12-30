import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Circle,
  Eye,
  History,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Search,
  Subtitles,
  X
} from 'lucide-react'
import type { Episode, EpisodeSource, EpisodeType } from '@shared/types/episode'
import { useSetEpisodeWatched } from '../hooks/useBookmarks'
import {
  FALLBACK_PLAYBACK_SETTINGS,
  usePlaybackSettings,
  useReleasePlaybackState,
  useToggleEpisodeWatched
} from '../hooks/usePlayback'
import { useEpisodes, useEpisodeSources, useEpisodeTypes } from '../hooks/useRelease'
import { formatPlayerTime, formatViewsShort, pluralize } from '../utils/format'
import { EASE_OUT_EXPO, MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'
import { VideoPlayerModal } from './VideoPlayerModal'

export interface WatchInitialSelection {
  typeId?: number
  typeName?: string
  sourceId?: number
  sourceName?: string
  focusPosition?: number
}

interface WatchModalProps {
  open: boolean
  releaseId: number
  releaseTitle: string
  isAuthenticated: boolean
  initialSelection?: WatchInitialSelection | null
  serverLastViewPosition?: number | null
  onClose: () => void
}

type VoiceFilter = 'all' | 'dub' | 'sub'

const EMPTY_TYPES: EpisodeType[] = []
const EMPTY_SOURCES: EpisodeSource[] = []
const EMPTY_EPISODES: Episode[] = []

interface VoiceoverRowProps {
  item: EpisodeType
  isLastUsed: boolean
  onSelect: (item: EpisodeType) => void
}

function VoiceoverRow({ item, isLastUsed, onSelect }: VoiceoverRowProps): React.JSX.Element {
  const [iconError, setIconError] = useState(false)

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-colors ${
        isLastUsed
          ? 'border-[#A89EC9]/35 bg-[#2C2A35] hover:bg-[#34313F]'
          : 'border-white/[0.06] bg-[#18181B] hover:border-white/[0.15] hover:bg-[#222226]'
      }`}
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#222226] text-zinc-400">
        {item.icon && !iconError ? (
          <img
            src={item.icon}
            alt={item.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setIconError(true)}
            className="h-full w-full object-cover"
          />
        ) : item.is_sub ? (
          <Subtitles className="h-5 w-5" />
        ) : (
          <Mic className="h-5 w-5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-semibold text-zinc-100">{item.name}</span>
          {item.is_sub && (
            <span className="rounded-md bg-[#4A4259] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
              СУБТИТРЫ
            </span>
          )}
          {isLastUsed && (
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200">
              Последняя
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
          <span>{pluralize(item.episodes_count, 'эпизод', 'эпизода', 'эпизодов')}</span>
          {item.workers?.trim() && (
            <>
              <span className="text-zinc-600">•</span>
              <span className="truncate text-zinc-500">{item.workers.trim()}</span>
            </>
          )}
        </div>
      </div>

      <div className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-zinc-400">
        <span>{formatViewsShort(item.view_count)}</span>
        <Eye className="h-3.5 w-3.5" />
      </div>
    </button>
  )
}

interface WatchModalContentProps {
  releaseId: number
  releaseTitle: string
  isAuthenticated: boolean
  initialSelection?: WatchInitialSelection | null
  serverLastViewPosition?: number | null
  onClose: () => void
}

function WatchModalContent({
  releaseId,
  releaseTitle,
  isAuthenticated,
  initialSelection,
  serverLastViewPosition,
  onClose
}: WatchModalContentProps): React.JSX.Element {
  const [voiceFilter, setVoiceFilter] = useState<VoiceFilter>('all')
  const [manualTypeSelection, setManualTypeSelection] = useState<{
    overridden: boolean
    typeId: number | null
  }>(() =>
    initialSelection?.typeId != null
      ? { overridden: true, typeId: initialSelection.typeId }
      : { overridden: false, typeId: null }
  )
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(
    () => initialSelection?.sourceId ?? null
  )
  const [episodeSortAsc, setEpisodeSortAsc] = useState(true)
  const [episodeSearch, setEpisodeSearch] = useState('')
  const [playingPosition, setPlayingPosition] = useState<number | null>(null)
  const [pendingAskPosition, setPendingAskPosition] = useState<number | null>(null)
  const [playerModeChoice, setPlayerModeChoice] = useState<'builtin' | 'web' | undefined>(undefined)

  const episodeRowRefs = useRef<Map<number, HTMLDivElement>>(new Map())
  const autoScrolledKeyRef = useRef<string | null>(null)

  const playbackSettingsQuery = usePlaybackSettings()
  const playerModePref = (playbackSettingsQuery.data ?? FALLBACK_PLAYBACK_SETTINGS).playerMode
  const playbackStateQuery = useReleasePlaybackState(releaseId)
  const toggleWatched = useToggleEpisodeWatched()
  const setServerWatched = useSetEpisodeWatched()
  const typesQuery = useEpisodeTypes(releaseId, true)
  const allTypes = typesQuery.data ?? EMPTY_TYPES

  const resolvedInitialTypeId = useMemo<number | null>(() => {
    if (initialSelection?.typeId != null) {
      return initialSelection.typeId
    }
    const targetName = initialSelection?.typeName?.trim().toLowerCase()
    if (!targetName || allTypes.length === 0) {
      return null
    }
    const exact = allTypes.find((item) => item.name.trim().toLowerCase() === targetName)
    if (exact) {
      return exact.id
    }
    const partial = allTypes.find((item) => item.name.trim().toLowerCase().includes(targetName))
    return partial?.id ?? null
  }, [initialSelection, allTypes])

  const selectedTypeId = manualTypeSelection.overridden
    ? manualTypeSelection.typeId
    : resolvedInitialTypeId

  const selectedType = useMemo<EpisodeType | null>(() => {
    if (selectedTypeId == null) {
      return null
    }
    const found = allTypes.find((item) => item.id === selectedTypeId)
    if (found) {
      return found
    }
    if (initialSelection && initialSelection.typeId === selectedTypeId) {
      return {
        id: initialSelection.typeId,
        name: initialSelection.typeName ?? 'Озвучка',
        icon: null,
        workers: null,
        is_sub: false,
        channel_id: null,
        episodes_count: 0,
        view_count: 0,
        pinned: false,
        quality: 0
      }
    }
    return null
  }, [selectedTypeId, allTypes, initialSelection])

  const sourcesQuery = useEpisodeSources(releaseId, selectedType?.id ?? null, selectedType !== null)
  const sources = sourcesQuery.data ?? EMPTY_SOURCES

  const activeSource = useMemo<EpisodeSource | null>(() => {
    if (selectedSourceId != null) {
      const found = sources.find((src) => src.id === selectedSourceId)
      if (found) {
        return found
      }
      if (
        sources.length === 0 &&
        initialSelection &&
        initialSelection.sourceId === selectedSourceId
      ) {
        return {
          id: initialSelection.sourceId,
          name: initialSelection.sourceName ?? 'Источник',
          episodes_count: 0,
          quality: 0
        }
      }
    }
    return sources[0] ?? null
  }, [selectedSourceId, sources, initialSelection])

  const episodesQuery = useEpisodes(
    releaseId,
    selectedType?.id ?? null,
    activeSource?.id ?? null,
    selectedType !== null && activeSource !== null
  )
  const allEpisodes = episodesQuery.data ?? EMPTY_EPISODES

  useEffect(() => {
    if (playingPosition !== null) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, playingPosition])

  const dubCount = useMemo(() => allTypes.filter((item) => !item.is_sub).length, [allTypes])
  const subCount = useMemo(() => allTypes.filter((item) => item.is_sub).length, [allTypes])

  const filteredTypes = useMemo(() => {
    if (voiceFilter === 'dub') {
      return allTypes.filter((item) => !item.is_sub)
    }
    if (voiceFilter === 'sub') {
      return allTypes.filter((item) => item.is_sub)
    }
    return allTypes
  }, [allTypes, voiceFilter])

  const filteredEpisodes = useMemo(() => {
    const query = episodeSearch.trim().toLowerCase()
    const base = query
      ? allEpisodes.filter((ep) => {
          const name = (ep.name ?? `${ep.position} серия`).toLowerCase()
          return name.includes(query) || String(ep.position).includes(query)
        })
      : [...allEpisodes]

    base.sort((a, b) => (episodeSortAsc ? a.position - b.position : b.position - a.position))
    return base
  }, [allEpisodes, episodeSearch, episodeSortAsc])

  const playbackState = playbackStateQuery.data
  const lastEpisode = playbackState?.lastEpisode ?? null
  const localEpisodes = playbackState?.episodes
  const explicitFocus = initialSelection?.focusPosition

  const targetEpisodePosition = useMemo<number | null>(() => {
    if (!selectedType || allEpisodes.length === 0) {
      return null
    }
    const hasPos = (pos: number | null | undefined): pos is number =>
      typeof pos === 'number' &&
      Number.isFinite(pos) &&
      allEpisodes.some((ep) => ep.position === pos)

    if (
      lastEpisode &&
      lastEpisode.typeId === selectedType.id &&
      (!activeSource || lastEpisode.sourceId === activeSource.id) &&
      hasPos(lastEpisode.position)
    ) {
      return lastEpisode.position
    }

    if (lastEpisode && lastEpisode.typeId === selectedType.id && hasPos(lastEpisode.position)) {
      return lastEpisode.position
    }

    if (hasPos(explicitFocus)) {
      return explicitFocus
    }

    if (hasPos(serverLastViewPosition)) {
      return serverLastViewPosition
    }

    let highestServerWatched: number | null = null
    for (const ep of allEpisodes) {
      if (ep.is_watched && (highestServerWatched === null || ep.position > highestServerWatched)) {
        highestServerWatched = ep.position
      }
    }
    if (highestServerWatched !== null) {
      return highestServerWatched
    }

    if (lastEpisode && hasPos(lastEpisode.position)) {
      return lastEpisode.position
    }

    if (localEpisodes) {
      let highestLocalWatched: number | null = null
      for (const entry of Object.values(localEpisodes)) {
        if (
          (entry.isWatched || entry.timeSec > 0) &&
          hasPos(entry.position) &&
          (highestLocalWatched === null || entry.position > highestLocalWatched)
        ) {
          highestLocalWatched = entry.position
        }
      }
      if (highestLocalWatched !== null) {
        return highestLocalWatched
      }
    }

    return null
  }, [
    selectedType,
    activeSource,
    allEpisodes,
    lastEpisode,
    explicitFocus,
    serverLastViewPosition,
    localEpisodes
  ])

  const scrollToTargetEpisode = useCallback(
    (behavior: ScrollBehavior) => {
      if (targetEpisodePosition === null) {
        return false
      }
      const el = episodeRowRefs.current.get(targetEpisodePosition)
      if (!el) {
        return false
      }
      el.scrollIntoView({ block: 'center', behavior })
      return true
    },
    [targetEpisodePosition]
  )

  useEffect(() => {
    if (
      playingPosition !== null ||
      !selectedType ||
      !activeSource ||
      sourcesQuery.isPending ||
      episodesQuery.isPending ||
      targetEpisodePosition === null ||
      episodeSearch.trim().length > 0
    ) {
      return
    }
    const scrollKey = `${selectedType.id}:${activeSource.id}:${targetEpisodePosition}`
    if (autoScrolledKeyRef.current === scrollKey) {
      return
    }
    const rafId = window.requestAnimationFrame(() => {
      if (scrollToTargetEpisode('auto')) {
        autoScrolledKeyRef.current = scrollKey
      }
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [
    playingPosition,
    selectedType,
    activeSource,
    sourcesQuery.isPending,
    episodesQuery.isPending,
    targetEpisodePosition,
    episodeSearch,
    scrollToTargetEpisode
  ])

  const handleJumpToLastEpisode = (): void => {
    if (targetEpisodePosition === null) {
      return
    }
    if (episodeSearch.trim().length > 0) {
      setEpisodeSearch('')
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          scrollToTargetEpisode('smooth')
        })
      })
      return
    }
    scrollToTargetEpisode('smooth')
  }

  const handleSelectType = (item: EpisodeType): void => {
    autoScrolledKeyRef.current = null
    setManualTypeSelection({ overridden: true, typeId: item.id })
    setSelectedSourceId(null)
    setEpisodeSearch('')
  }

  const handleBackToTypes = (): void => {
    autoScrolledKeyRef.current = null
    setManualTypeSelection({ overridden: true, typeId: null })
    setSelectedSourceId(null)
    setEpisodeSearch('')
  }

  if (playingPosition !== null && selectedType && activeSource && allEpisodes.length > 0) {
    return (
      <VideoPlayerModal
        releaseId={releaseId}
        releaseTitle={releaseTitle}
        isAuthenticated={isAuthenticated}
        voiceover={selectedType}
        source={activeSource}
        episodes={allEpisodes}
        initialEpisodePosition={playingPosition}
        initialPlayerModeOverride={playerModeChoice}
        onClose={() => {
          setPlayingPosition(null)
          setPlayerModeChoice(undefined)
        }}
      />
    )
  }

  const headerTitle = selectedType ? 'Выберите серию' : 'Выберите вариант'
  const headerSubtitle = selectedType
    ? [selectedType.name, activeSource ? `Источник: ${activeSource.name}` : null]
        .filter(Boolean)
        .join(' • ')
    : releaseTitle

  return (
    <motion.div
      key="watch-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        key="watch-modal-card"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={MODAL_CONTENT_TRANSITION}
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141417] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {selectedType && (
              <button
                type="button"
                onClick={handleBackToTypes}
                aria-label="Назад к озвучкам"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-white">{headerTitle}</h2>
              <p className="truncate text-xs text-zinc-400">{headerSubtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {selectedType && allEpisodes.length > 0 && (
              <button
                type="button"
                disabled={targetEpisodePosition === null}
                onClick={handleJumpToLastEpisode}
                title="Перейти к последней серии"
                aria-label="Перейти к последней серии"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
              >
                <History className="h-3.5 w-3.5" />
              </button>
            )}
            {selectedType && allEpisodes.length > 1 && (
              <button
                type="button"
                onClick={() => setEpisodeSortAsc((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>{episodeSortAsc ? '1 → N' : 'N → 1'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {!selectedType ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center gap-1.5 border-b border-white/[0.06] px-5 py-3">
              {(
                [
                  { id: 'all', label: `Все (${allTypes.length})` },
                  { id: 'dub', label: `Озвучки (${dubCount})` },
                  { id: 'sub', label: `Субтитры (${subCount})` }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setVoiceFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    voiceFilter === tab.id
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {typesQuery.isPending ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Загрузка вариантов озвучки...
                </div>
              ) : typesQuery.isError ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <AlertCircle className="h-7 w-7 text-red-400" />
                  <p className="mt-2 text-sm text-zinc-300">
                    {typesQuery.error?.message || 'Не удалось загрузить озвучки.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void typesQuery.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-medium text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : filteredTypes.length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">
                  Доступные варианты не найдены.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredTypes.map((item) => (
                    <VoiceoverRow
                      key={item.id}
                      item={item}
                      isLastUsed={
                        lastEpisode?.typeId === item.id ||
                        (lastEpisode == null && resolvedInitialTypeId === item.id)
                      }
                      onSelect={handleSelectType}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {(sources.length > 1 || allEpisodes.length > 25) && (
              <div className="shrink-0 space-y-3 border-b border-white/[0.06] px-5 py-3">
                {sources.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-zinc-400">Источник:</span>
                    {sources.map((src) => {
                      const isActive = activeSource?.id === src.id
                      return (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => {
                            autoScrolledKeyRef.current = null
                            setSelectedSourceId(src.id)
                          }}
                          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#4A4259] text-white'
                              : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                          }`}
                        >
                          {src.name} ({src.episodes_count})
                        </button>
                      )
                    })}
                  </div>
                )}

                {allEpisodes.length > 25 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={episodeSearch}
                      onChange={(event) => setEpisodeSearch(event.target.value)}
                      placeholder="Найти серию по номеру..."
                      className="w-full rounded-full border border-white/[0.08] bg-[#18181B] py-2 pr-8 pl-9 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                    />
                    {episodeSearch && (
                      <button
                        type="button"
                        onClick={() => setEpisodeSearch('')}
                        aria-label="Очистить фильтр серий"
                        className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              {sourcesQuery.isPending || episodesQuery.isPending ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Загрузка списка серий...
                </div>
              ) : sourcesQuery.isError || episodesQuery.isError ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <AlertCircle className="h-7 w-7 text-red-400" />
                  <p className="mt-2 text-sm text-zinc-300">
                    {sourcesQuery.error?.message ||
                      episodesQuery.error?.message ||
                      'Не удалось загрузить серии.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void sourcesQuery.refetch()
                      void episodesQuery.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-medium text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : filteredEpisodes.length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">Серии не найдены.</div>
              ) : (
                <div className="space-y-1.5">
                  {filteredEpisodes.map((episode) => {
                    const epName = episode.name?.trim() || `${episode.position} серия`
                    const progressEntry = playbackState?.episodes[String(episode.position)]
                    const isWatched = Boolean(progressEntry?.isWatched || episode.is_watched)
                    const isTargetEpisode = targetEpisodePosition === episode.position
                    const isPartiallyWatched = Boolean(
                      progressEntry &&
                      progressEntry.timeSec > 0 &&
                      (progressEntry.durationSec <= 0 ||
                        progressEntry.timeSec < progressEntry.durationSec - 2)
                    )

                    return (
                      <div
                        key={`${episode.sourceId ?? activeSource?.id}-${episode.position}`}
                        ref={(node) => {
                          if (node) {
                            episodeRowRefs.current.set(episode.position, node)
                          } else {
                            episodeRowRefs.current.delete(episode.position)
                          }
                        }}
                        className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                          isTargetEpisode
                            ? 'border-[#A89EC9]/35 bg-[#2C2A35] hover:bg-[#34313F]'
                            : 'border-white/[0.06] bg-[#18181B] hover:border-white/[0.14] hover:bg-[#222226]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (playerModePref === 'ask') {
                              setPendingAskPosition(episode.position)
                            } else {
                              setPlayerModeChoice(undefined)
                              setPlayingPosition(episode.position)
                            }
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                              isTargetEpisode
                                ? 'bg-[#4A4259] text-white'
                                : 'bg-[#222226] text-zinc-300 group-hover:bg-[#4A4259] group-hover:text-white'
                            }`}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-medium text-zinc-100">
                                {epName}
                              </span>
                              {episode.is_filler && (
                                <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                  Филлер
                                </span>
                              )}
                            </div>

                            {isPartiallyWatched && progressEntry && (
                              <div className="mt-0.5 text-[11px] text-zinc-400">
                                Просмотрено до {formatPlayerTime(progressEntry.timeSec)}
                              </div>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            const nextWatched = !isWatched
                            toggleWatched.mutate({
                              releaseId,
                              position: episode.position,
                              isWatched: nextWatched
                            })
                            if (isAuthenticated && activeSource) {
                              setServerWatched.mutate({
                                releaseId,
                                sourceId: activeSource.id,
                                position: episode.position,
                                isWatched: nextWatched,
                                addToHistory: nextWatched
                              })
                            }
                          }}
                          title={isWatched ? 'Снять отметку просмотра' : 'Отметить просмотренной'}
                          className={`shrink-0 cursor-pointer rounded-full p-1.5 transition-colors hover:bg-white/10 ${
                            isWatched ? 'text-[#4CAF50]' : 'text-zinc-600 hover:text-zinc-300'
                          }`}
                        >
                          {isWatched ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <AnimatePresence>
          {pendingAskPosition !== null && (
            <motion.div
              key="watch-ask-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={MODAL_BACKDROP_TRANSITION}
              onClick={() => setPendingAskPosition(null)}
              className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
            >
              <motion.div
                key="watch-ask-card"
                initial={{ opacity: 0, scale: 0.94, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 6 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-xs rounded-3xl border border-white/[0.1] bg-[#18181B] p-5 shadow-2xl"
              >
                <h3 className="text-sm font-semibold text-white">Выберите видеоплеер</h3>
                <p className="mt-1 text-xs text-zinc-400">Как открыть выбранную серию?</p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pos = pendingAskPosition
                      setPendingAskPosition(null)
                      setPlayerModeChoice('builtin')
                      setPlayingPosition(pos)
                    }}
                    className="w-full cursor-pointer rounded-full bg-[#EAEAEA] px-4 py-2.5 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98]"
                  >
                    Встроенный плеер
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const pos = pendingAskPosition
                      setPendingAskPosition(null)
                      setPlayerModeChoice('web')
                      setPlayingPosition(pos)
                    }}
                    className="w-full cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:bg-[#2B2B31] active:scale-[0.98]"
                  >
                    Веб-плеер (с AdBlock)
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

export function WatchModal({
  open,
  releaseId,
  releaseTitle,
  isAuthenticated,
  initialSelection,
  serverLastViewPosition,
  onClose
}: WatchModalProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {open && (
        <WatchModalContent
          releaseId={releaseId}
          releaseTitle={releaseTitle}
          isAuthenticated={isAuthenticated}
          initialSelection={initialSelection}
          serverLastViewPosition={serverLastViewPosition}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
