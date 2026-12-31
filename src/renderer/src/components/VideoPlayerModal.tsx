import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Hls from 'hls.js'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronsRight,
  Circle,
  ExternalLink,
  Globe,
  ListVideo,
  Loader2,
  Maximize,
  Minimize,
  MonitorPlay,
  Pause,
  Play,
  RectangleHorizontal,
  Settings,
  SkipBack,
  SkipForward,
  Sparkles,
  SplitSquareHorizontal,
  Volume1,
  Volume2,
  VolumeX,
  X
} from 'lucide-react'
import type { Episode, EpisodeSource, EpisodeType } from '@shared/types/episode'
import type {
  Anime4KPreset,
  Anime4KTier,
  AspectRatioMode,
  PlaybackSettings,
  QualityPriority,
  VideoFilters,
  VideoStreamSource
} from '@shared/types/player'
import { useSetEpisodeWatched } from '../hooks/useBookmarks'
import {
  FALLBACK_PLAYBACK_SETTINGS,
  useExtractEpisodeStreams,
  usePlaybackSettings,
  useReleasePlaybackState,
  useSaveEpisodeProgress,
  useToggleEpisodeWatched,
  useUpdatePlaybackSettings
} from '../hooks/usePlayback'
import {
  createAnime4KController,
  type Anime4KController,
  type Anime4KStatus
} from '../services/anime4kRenderer'
import {
  buildCssVideoFilter,
  DEFAULT_VIDEO_FILTERS,
  getAnime4KPresetOption,
  getAnime4KTierOption,
  isDefaultVideoFilters
} from '../utils/anime4kMeta'
import { formatPlayerTime } from '../utils/format'
import { Anime4KPanel, type Anime4KPanelTab } from './Anime4KPanel'

export interface VideoPlayerModalProps {
  releaseId: number
  releaseTitle: string
  isAuthenticated: boolean
  voiceover: EpisodeType
  source: EpisodeSource
  episodes: Episode[]
  initialEpisodePosition: number
  initialPlayerModeOverride?: 'builtin' | 'web'
  onClose: () => void
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

const QUALITY_PRIORITIES: readonly { value: QualityPriority; label: string }[] = [
  { value: 'max', label: 'Макс' },
  { value: '1080', label: '1080p' },
  { value: '720', label: '720p' },
  { value: '480', label: '480p' },
  { value: '360', label: '360p' },
  { value: 'min', label: 'Мин' }
]

const ASPECT_RATIO_ORDER: readonly AspectRatioMode[] = ['contain', 'cover', 'fill']

const ASPECT_RATIO_LABELS: Record<AspectRatioMode, string> = {
  contain: 'Оригинал',
  cover: 'Заполнить',
  fill: 'Растянуть'
}

const ASPECT_RATIO_CLASSES: Record<AspectRatioMode, string> = {
  contain: 'object-contain',
  cover: 'object-cover',
  fill: 'object-fill'
}

const EMPTY_STREAMS: VideoStreamSource[] = []
const CONTROLS_HIDE_DELAY_MS = 2500
const CONTROLS_LEAVE_HIDE_DELAY_MS = 300
const MOUSE_MOVE_THRESHOLD_PX = 2

function parseQualityValue(label: string): number {
  const match = label.match(/(\d+)/)
  return match ? Number.parseInt(match[1], 10) : 0
}

function pickInitialStream(
  streams: VideoStreamSource[],
  priority: QualityPriority,
  sourceName: string,
  kodikQuality: PlaybackSettings['kodikQuality']
): VideoStreamSource | null {
  if (streams.length === 0) {
    return null
  }

  let candidates = streams
  if (sourceName.toLowerCase().includes('kodik')) {
    const maxCap = kodikQuality === 'low' ? 480 : kodikQuality === 'medium' ? 720 : Infinity
    if (Number.isFinite(maxCap)) {
      const capped = streams.filter((stream) => parseQualityValue(stream.quality) <= maxCap)
      if (capped.length > 0) {
        candidates = capped
      }
    }
  }

  if (priority === 'max') {
    return candidates[candidates.length - 1]
  }
  if (priority === 'min') {
    return candidates[0]
  }

  const target = Number.parseInt(priority, 10)
  const exact = candidates.find((stream) => parseQualityValue(stream.quality) === target)
  if (exact) {
    return exact
  }

  const belowOrEqual = candidates.filter((stream) => parseQualityValue(stream.quality) <= target)
  if (belowOrEqual.length > 0) {
    return belowOrEqual[belowOrEqual.length - 1]
  }

  return candidates[0]
}

function getEpisodeTitle(episode: Episode): string {
  return episode.name?.trim() || `${episode.position} серия`
}

export function VideoPlayerModal({
  releaseId,
  releaseTitle,
  isAuthenticated,
  voiceover,
  source,
  episodes,
  initialEpisodePosition,
  initialPlayerModeOverride,
  onClose
}: VideoPlayerModalProps): React.JSX.Element {
  const sortedEpisodes = useMemo(
    () => [...episodes].sort((a, b) => a.position - b.position),
    [episodes]
  )

  const [currentPosition, setCurrentPosition] = useState<number>(initialEpisodePosition)
  const [selectedQualityUrl, setSelectedQualityUrl] = useState<string | null>(null)
  const [forcedWebMode, setForcedWebMode] = useState(initialPlayerModeOverride === 'web')
  const [autoNextSec, setAutoNextSec] = useState<number | null>(null)
  const [codecFallbackReason, setCodecFallbackReason] = useState<string | null>(null)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [isHoveringBottomBar, setIsHoveringBottomBar] = useState(false)
  const [isPointerInside, setIsPointerInside] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isBuffering, setIsBuffering] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedEnd, setBufferedEnd] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [hoverTime, setHoverTime] = useState<number | null>(null)
  const [hoverPercent, setHoverPercent] = useState(0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [episodesDrawerOpen, setEpisodesDrawerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false)
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false)
  const [anime4kMenuOpen, setAnime4kMenuOpen] = useState(false)
  const [anime4kPanelTab, setAnime4kPanelTab] = useState<Anime4KPanelTab>('anime4k')
  const [anime4kStatus, setAnime4kStatus] = useState<Anime4KStatus>({
    backend: 'unavailable',
    active: false
  })
  const [videoHasFrame, setVideoHasFrame] = useState(false)
  const [draftFilters, setDraftFilters] = useState<VideoFilters | null>(null)
  const [anime4kOsd, setAnime4kOsd] = useState<string | null>(null)
  const [forceWebGl2Fallback, setForceWebGl2Fallback] = useState(false)
  const [splitCompare, setSplitCompare] = useState(false)
  const [splitPosition, setSplitPosition] = useState(50)
  const [isDraggingSplit, setIsDraggingSplit] = useState(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const footerRef = useRef<HTMLElement | null>(null)
  const timelineRef = useRef<HTMLDivElement | null>(null)
  const hlsRef = useRef<Hls | null>(null)
  const anime4kControllerRef = useRef<Anime4KController | null>(null)
  const lastActivePresetRef = useRef<Exclude<Anime4KPreset, 'off'>>('balance')
  const anime4kConfigRef = useRef<{ preset: Anime4KPreset; tier: Anime4KTier }>({
    preset: 'off',
    tier: 'light'
  })
  const osdTimerRef = useRef<number | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const clickTimerRef = useRef<number | null>(null)
  const lastMousePosRef = useRef<{ x: number; y: number } | null>(null)
  const pendingSeekRef = useRef<number | null>(null)
  const pendingAutoplayRef = useRef<boolean>(true)
  const lastSavedAtRef = useRef<number>(0)
  const autoSkippedKeysRef = useRef<Set<string>>(new Set())
  const serverSyncedPositionsRef = useRef<Set<number>>(new Set())
  const mediaErrorRecoveredRef = useRef<boolean>(false)
  const audioPropsRef = useRef({
    playbackRate: 1,
    volume: 1,
    isMuted: false
  })
  const savedTimeByPositionRef = useRef<Record<string, { timeSec: number; durationSec: number }>>(
    {}
  )
  const progressSnapshotRef = useRef<{
    position: number
    name: string
    timeSec: number
    durationSec: number
  } | null>(null)

  const settingsQuery = usePlaybackSettings()
  const updateSettings = useUpdatePlaybackSettings()
  const releaseStateQuery = useReleasePlaybackState(releaseId)
  const saveProgress = useSaveEpisodeProgress()
  const { mutate: saveProgressMutate } = saveProgress
  const toggleWatched = useToggleEpisodeWatched()
  const setServerWatched = useSetEpisodeWatched()
  const { mutate: setServerWatchedMutate } = setServerWatched

  const settings: PlaybackSettings = settingsQuery.data ?? FALLBACK_PLAYBACK_SETTINGS
  const releaseState = releaseStateQuery.data

  const currentIndex = useMemo(() => {
    const idx = sortedEpisodes.findIndex((ep) => ep.position === currentPosition)
    return idx >= 0 ? idx : 0
  }, [sortedEpisodes, currentPosition])

  const currentEpisode = sortedEpisodes[currentIndex] ?? sortedEpisodes[0]
  const prevEpisode = currentIndex > 0 ? sortedEpisodes[currentIndex - 1] : null
  const nextEpisode =
    currentIndex < sortedEpisodes.length - 1 ? sortedEpisodes[currentIndex + 1] : null

  const extractQuery = useExtractEpisodeStreams(currentEpisode?.url ?? null, source.name)
  const extractResult = extractQuery.data

  const streams = extractResult?.mode === 'direct' ? extractResult.streams : EMPTY_STREAMS

  const activeStream = useMemo(() => {
    if (streams.length === 0) {
      return null
    }
    if (selectedQualityUrl) {
      const match = streams.find((item) => item.url === selectedQualityUrl)
      if (match) {
        return match
      }
    }
    return pickInitialStream(streams, settings.qualityPriority, source.name, settings.kodikQuality)
  }, [streams, selectedQualityUrl, settings.qualityPriority, source.name, settings.kodikQuality])

  const maxSourceStream = streams.length > 0 ? streams[streams.length - 1] : null
  const maxSourceQualityValue = maxSourceStream ? parseQualityValue(maxSourceStream.quality) : 0
  const desiredQualityValue =
    settings.qualityPriority === 'max'
      ? 1080
      : settings.qualityPriority === 'min'
        ? 360
        : Number.parseInt(settings.qualityPriority, 10)
  const showSourceQualityCapHint =
    Boolean(maxSourceStream) &&
    maxSourceQualityValue > 0 &&
    maxSourceQualityValue < desiredQualityValue

  const embedUrl = extractResult?.embedUrl || currentEpisode?.url || ''
  const useWebPlayer =
    (initialPlayerModeOverride
      ? initialPlayerModeOverride === 'web'
      : settings.playerMode === 'web') ||
    forcedWebMode ||
    extractResult?.mode === 'embed'

  useEffect(() => {
    audioPropsRef.current = {
      playbackRate: settings.playbackRate,
      volume: settings.volume,
      isMuted
    }
    const video = videoRef.current
    if (video) {
      video.playbackRate = settings.playbackRate
      video.volume = settings.volume
      video.muted = isMuted
    }
  }, [settings.playbackRate, settings.volume, isMuted])

  useEffect(() => {
    if (releaseState?.episodes) {
      savedTimeByPositionRef.current = releaseState.episodes
    }
  }, [releaseState?.episodes])

  const persistProgressNow = useCallback(
    (overrideTime?: number, overrideDuration?: number) => {
      if (!currentEpisode) {
        return
      }
      const video = videoRef.current
      const timeSec = overrideTime ?? video?.currentTime ?? 0
      const durationSec =
        overrideDuration ?? (video && Number.isFinite(video.duration) ? video.duration : 0)

      if (!Number.isFinite(timeSec) || timeSec < 0) {
        return
      }

      lastSavedAtRef.current = Date.now()
      saveProgressMutate({
        releaseId,
        releaseTitle,
        typeId: voiceover.id,
        typeName: voiceover.name,
        sourceId: source.id,
        sourceName: source.name,
        position: currentEpisode.position,
        name: getEpisodeTitle(currentEpisode),
        timeSec,
        durationSec
      })
    },
    [
      currentEpisode,
      releaseId,
      releaseTitle,
      voiceover.id,
      voiceover.name,
      source.id,
      source.name,
      saveProgressMutate
    ]
  )

  useEffect(() => {
    if (!currentEpisode) {
      return
    }
    progressSnapshotRef.current = {
      position: currentEpisode.position,
      name: getEpisodeTitle(currentEpisode),
      timeSec: currentTime,
      durationSec: duration
    }
  }, [currentEpisode, currentTime, duration])

  useEffect(() => {
    return () => {
      const snap = progressSnapshotRef.current
      if (snap && (snap.timeSec > 1 || snap.durationSec > 0)) {
        saveProgressMutate({
          releaseId,
          releaseTitle,
          typeId: voiceover.id,
          typeName: voiceover.name,
          sourceId: source.id,
          sourceName: source.name,
          position: snap.position,
          name: snap.name,
          timeSec: snap.timeSec,
          durationSec: snap.durationSec
        })
      }
    }
  }, [
    releaseId,
    releaseTitle,
    voiceover.id,
    voiceover.name,
    source.id,
    source.name,
    saveProgressMutate
  ])

  const syncWatchedToServer = useCallback(
    (episode: Episode) => {
      if (!isAuthenticated) {
        return
      }
      if (episode.is_watched || serverSyncedPositionsRef.current.has(episode.position)) {
        return
      }
      serverSyncedPositionsRef.current.add(episode.position)
      setServerWatchedMutate({
        releaseId,
        sourceId: source.id,
        position: episode.position,
        isWatched: true,
        addToHistory: true
      })
    },
    [isAuthenticated, releaseId, source.id, setServerWatchedMutate]
  )

  useEffect(() => {
    if (useWebPlayer && currentEpisode) {
      const savedEntry = savedTimeByPositionRef.current[String(currentEpisode.position)]
      saveProgressMutate({
        releaseId,
        typeId: voiceover.id,
        typeName: voiceover.name,
        sourceId: source.id,
        sourceName: source.name,
        position: currentEpisode.position,
        name: getEpisodeTitle(currentEpisode),
        timeSec: savedEntry?.timeSec ?? 0,
        durationSec: savedEntry?.durationSec ?? 0
      })
      syncWatchedToServer(currentEpisode)
    }
  }, [
    useWebPlayer,
    currentEpisode,
    releaseId,
    voiceover.id,
    voiceover.name,
    source.id,
    source.name,
    saveProgressMutate,
    syncWatchedToServer
  ])

  const hasOpenMenu =
    episodesDrawerOpen || settingsOpen || speedMenuOpen || qualityMenuOpen || anime4kMenuOpen

  const shouldKeepControlsVisible =
    useWebPlayer ||
    !isPlaying ||
    hasOpenMenu ||
    isScrubbing ||
    isDraggingSplit ||
    isHoveringBottomBar ||
    autoNextSec !== null

  const effectiveControlsVisible = shouldKeepControlsVisible || controlsVisible

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const scheduleHideControls = useCallback(
    (delayMs: number = CONTROLS_HIDE_DELAY_MS) => {
      clearHideTimer()
      if (shouldKeepControlsVisible) {
        return
      }
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null
        setControlsVisible(false)
      }, delayMs)
    },
    [clearHideTimer, shouldKeepControlsVisible]
  )

  const showControlsAndResetTimer = useCallback(
    (delayMs: number = CONTROLS_HIDE_DELAY_MS) => {
      setControlsVisible(true)
      scheduleHideControls(delayMs)
    },
    [scheduleHideControls]
  )

  useEffect(() => {
    if (shouldKeepControlsVisible) {
      clearHideTimer()
      return
    }
    if (controlsVisible) {
      scheduleHideControls(isPointerInside ? CONTROLS_HIDE_DELAY_MS : CONTROLS_LEAVE_HIDE_DELAY_MS)
    }
    return clearHideTimer
  }, [
    shouldKeepControlsVisible,
    controlsVisible,
    isPointerInside,
    clearHideTimer,
    scheduleHideControls
  ])

  const handleContainerMouseEnter = useCallback(() => {
    setIsPointerInside(true)
  }, [])

  const handleContainerMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (useWebPlayer) {
        return
      }
      const nextX = event.clientX
      const nextY = event.clientY
      const prev = lastMousePosRef.current
      if (prev === null) {
        lastMousePosRef.current = { x: nextX, y: nextY }
        if (event.nativeEvent.movementX === 0 && event.nativeEvent.movementY === 0) {
          return
        }
      } else if (
        Math.abs(nextX - prev.x) < MOUSE_MOVE_THRESHOLD_PX &&
        Math.abs(nextY - prev.y) < MOUSE_MOVE_THRESHOLD_PX
      ) {
        return
      } else {
        lastMousePosRef.current = { x: nextX, y: nextY }
      }
      if (!isPointerInside) {
        setIsPointerInside(true)
      }
      if (
        isHoveringBottomBar &&
        footerRef.current &&
        !footerRef.current.contains(event.target as Node)
      ) {
        setIsHoveringBottomBar(false)
      }
      showControlsAndResetTimer()
    },
    [useWebPlayer, isPointerInside, isHoveringBottomBar, showControlsAndResetTimer]
  )

  const handleContainerMouseLeave = useCallback(() => {
    lastMousePosRef.current = null
    setIsPointerInside(false)
    setIsHoveringBottomBar(false)
  }, [])

  useEffect(() => {
    return () => {
      clearHideTimer()
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current)
      }
      if (osdTimerRef.current !== null) {
        window.clearTimeout(osdTimerRef.current)
      }
    }
  }, [clearHideTimer])

  const anime4kEnabled = !useWebPlayer && settings.anime4kPreset !== 'off'
  const isAnime4KActive = anime4kEnabled && anime4kStatus.active
  const isSplitCompareActive = isAnime4KActive && splitCompare
  const activeVideoFilters = draftFilters ?? settings.videoFilters
  const videoCssFilter = useMemo(
    () => buildCssVideoFilter(activeVideoFilters),
    [activeVideoFilters]
  )
  const activePresetMeta = useMemo(
    () => getAnime4KPresetOption(settings.anime4kPreset),
    [settings.anime4kPreset]
  )

  const showAnime4KOsd = useCallback((message: string) => {
    setAnime4kOsd(message)
    if (osdTimerRef.current !== null) {
      window.clearTimeout(osdTimerRef.current)
    }
    osdTimerRef.current = window.setTimeout(() => {
      osdTimerRef.current = null
      setAnime4kOsd(null)
    }, 2200)
  }, [])

  useEffect(() => {
    anime4kConfigRef.current = {
      preset: settings.anime4kPreset,
      tier: settings.anime4kTier
    }
    if (settings.anime4kPreset !== 'off') {
      lastActivePresetRef.current = settings.anime4kPreset
    }
    anime4kControllerRef.current?.updateConfig(settings.anime4kPreset, settings.anime4kTier)
  }, [settings.anime4kPreset, settings.anime4kTier])

  useEffect(() => {
    if (!anime4kEnabled) {
      return
    }
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) {
      return
    }

    let cancelled = false
    let localController: Anime4KController | null = null

    void createAnime4KController({
      video,
      canvas,
      preset: anime4kConfigRef.current.preset,
      tier: anime4kConfigRef.current.tier,
      forceWebGl2: forceWebGl2Fallback,
      onStatusChange: (nextStatus) => {
        if (!cancelled) {
          setAnime4kStatus(nextStatus)
        }
      },
      onRequireWebGl2Fallback: () => {
        if (!cancelled) {
          setForceWebGl2Fallback(true)
        }
      }
    }).then((controller) => {
      if (cancelled) {
        controller.destroy()
        return
      }
      localController = controller
      anime4kControllerRef.current = controller
      controller.updateConfig(anime4kConfigRef.current.preset, anime4kConfigRef.current.tier)
    })

    return () => {
      cancelled = true
      if (localController) {
        localController.destroy()
        if (anime4kControllerRef.current === localController) {
          anime4kControllerRef.current = null
        }
      }
    }
  }, [anime4kEnabled, currentPosition, forceWebGl2Fallback])

  useEffect(() => {
    if (!anime4kEnabled) {
      return
    }
    const target = containerRef.current
    if (!target) {
      return
    }
    const handleResize = (): void => {
      anime4kControllerRef.current?.resize()
    }
    const observer = new ResizeObserver(handleResize)
    observer.observe(target)
    window.addEventListener('resize', handleResize)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [anime4kEnabled])

  const handleSelectAnime4KPreset = useCallback(
    (nextPreset: Anime4KPreset) => {
      if (nextPreset === 'off') {
        setAnime4kStatus((prev) => ({ ...prev, active: false }))
        setSplitCompare(false)
      } else {
        lastActivePresetRef.current = nextPreset
      }
      updateSettings.mutate({ anime4kPreset: nextPreset })
      showControlsAndResetTimer()
    },
    [updateSettings, showControlsAndResetTimer]
  )

  const handleSelectAnime4KTier = useCallback(
    (nextTier: Anime4KTier) => {
      updateSettings.mutate({ anime4kTier: nextTier })
      showControlsAndResetTimer()
    },
    [updateSettings, showControlsAndResetTimer]
  )

  const toggleAnime4KHotkey = useCallback(() => {
    if (useWebPlayer) {
      return
    }
    if (settings.anime4kPreset !== 'off') {
      lastActivePresetRef.current = settings.anime4kPreset
      setAnime4kStatus((prev) => ({ ...prev, active: false }))
      updateSettings.mutate({ anime4kPreset: 'off' })
      showAnime4KOsd('Anime4K: Выкл')
      return
    }
    const targetPreset = lastActivePresetRef.current
    const presetMeta = getAnime4KPresetOption(targetPreset)
    const tierMeta = getAnime4KTierOption(settings.anime4kTier)
    updateSettings.mutate({ anime4kPreset: targetPreset })
    showAnime4KOsd(`Anime4K: ${presetMeta.label} (${tierMeta.label})`)
  }, [useWebPlayer, settings.anime4kPreset, settings.anime4kTier, updateSettings, showAnime4KOsd])

  useEffect(() => {
    document.documentElement.setAttribute('data-player-titlebar', 'true')
    void window.anixart.setPlayerOverlayMode(true)
    return () => {
      document.documentElement.removeAttribute('data-player-titlebar')
      void window.anixart.setPlayerOverlayMode(false)
    }
  }, [])

  useEffect(() => {
    const handleFsChange = (): void => {
      setIsFullscreen(Boolean(document.fullscreenElement))
      setIsHoveringBottomBar(false)
      anime4kControllerRef.current?.resize()
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    const target = containerRef.current
    if (!target) {
      return
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await target.requestFullscreen()
      }
    } catch {
      return
    }
  }, [])

  const handleClosePlayer = useCallback(() => {
    persistProgressNow()
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
    onClose()
  }, [persistProgressNow, onClose])

  const switchToEpisode = useCallback(
    (episode: Episode) => {
      persistProgressNow()
      setCurrentPosition(episode.position)
      setSelectedQualityUrl(null)
      setForcedWebMode(false)
      setCodecFallbackReason(null)
      setCurrentTime(0)
      setDuration(0)
      setBufferedEnd(0)
      setIsPlaying(false)
      setControlsVisible(true)
      setIsHoveringBottomBar(false)
      setIsBuffering(true)
      setVideoHasFrame(false)
      setAnime4kStatus((prev) => ({ ...prev, active: false }))
      setEpisodesDrawerOpen(false)
      setAnime4kMenuOpen(false)
      pendingSeekRef.current = null
      pendingAutoplayRef.current = true
      mediaErrorRecoveredRef.current = false
    },
    [persistProgressNow]
  )

  const handleSelectQuality = (stream: VideoStreamSource): void => {
    const video = videoRef.current
    if (video) {
      pendingSeekRef.current = video.currentTime
      pendingAutoplayRef.current = !video.paused
    }
    setSelectedQualityUrl(stream.url)
    setQualityMenuOpen(false)
    setIsBuffering(true)
    setVideoHasFrame(false)
  }

  const activeStreamUrl = activeStream?.url ?? null
  const activeStreamType = activeStream?.type ?? null

  useEffect(() => {
    if (useWebPlayer || !activeStreamUrl || !activeStreamType || !videoRef.current) {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      return
    }

    const video = videoRef.current
    const savedEntry =
      currentEpisode != null
        ? savedTimeByPositionRef.current[String(currentEpisode.position)]
        : undefined
    const savedTime =
      pendingSeekRef.current ??
      (savedEntry &&
      savedEntry.timeSec > 3 &&
      (savedEntry.durationSec <= 0 || savedEntry.timeSec / savedEntry.durationSec < 0.95)
        ? savedEntry.timeSec
        : 0)
    const shouldAutoplay = pendingAutoplayRef.current
    pendingSeekRef.current = null
    mediaErrorRecoveredRef.current = false

    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    const applyVideoProps = (): void => {
      video.playbackRate = audioPropsRef.current.playbackRate
      video.volume = audioPropsRef.current.volume
      video.muted = audioPropsRef.current.isMuted
    }

    if (activeStreamType === 'hls' && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        startPosition: savedTime > 0 ? savedTime : -1
      })
      hlsRef.current = hls

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        applyVideoProps()
        if (savedTime > 0 && Math.abs(video.currentTime - savedTime) > 1.5) {
          video.currentTime = savedTime
        }
        if (shouldAutoplay) {
          void video.play().catch(() => {
            setIsPlaying(false)
            setIsBuffering(false)
          })
        }
      })

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) {
          return
        }

        const isCodecError =
          data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR ||
          data.details === Hls.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR ||
          data.details === Hls.ErrorDetails.BUFFER_APPEND_ERROR

        if (
          !isCodecError &&
          data.type === Hls.ErrorTypes.MEDIA_ERROR &&
          !mediaErrorRecoveredRef.current
        ) {
          mediaErrorRecoveredRef.current = true
          hls.recoverMediaError()
          return
        }

        hls.destroy()
        hlsRef.current = null
        setIsBuffering(false)
        setCodecFallbackReason(
          isCodecError
            ? 'Встроенный плеер не поддерживает кодек видео (H.264/AAC) — переключено на веб-плеер.'
            : `Ошибка воспроизведения потока (${data.details}) — переключено на веб-плеер.`
        )
        setForcedWebMode(true)
      })

      hls.loadSource(activeStreamUrl)
      hls.attachMedia(video)

      return () => {
        hls.destroy()
        if (hlsRef.current === hls) {
          hlsRef.current = null
        }
      }
    }

    const handleLoadedMetadata = (): void => {
      applyVideoProps()
      if (savedTime > 0) {
        video.currentTime = savedTime
      }
      if (shouldAutoplay) {
        void video.play().catch(() => {
          setIsPlaying(false)
          setIsBuffering(false)
        })
      }
    }

    video.src = activeStreamUrl
    video.addEventListener('loadedmetadata', handleLoadedMetadata, { once: true })
    video.load()

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeAttribute('src')
      video.load()
    }
  }, [useWebPlayer, activeStreamUrl, activeStreamType, currentEpisode])

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current
    if (!video || useWebPlayer) {
      return
    }
    showControlsAndResetTimer()
    if (video.paused) {
      void video.play().catch(() => {})
    } else {
      video.pause()
      persistProgressNow()
    }
  }, [useWebPlayer, showControlsAndResetTimer, persistProgressNow])

  const seekBy = useCallback(
    (deltaSec: number) => {
      const video = videoRef.current
      if (!video || useWebPlayer) {
        return
      }
      const maxDur = Number.isFinite(video.duration) ? video.duration : duration
      const next = Math.max(0, Math.min(maxDur || 0, video.currentTime + deltaSec))
      video.currentTime = next
      setCurrentTime(next)
      showControlsAndResetTimer()
    },
    [useWebPlayer, duration, showControlsAndResetTimer]
  )

  const seekTo = useCallback(
    (targetSec: number) => {
      const video = videoRef.current
      if (!video || useWebPlayer) {
        return
      }
      const maxDur = Number.isFinite(video.duration) ? video.duration : duration
      const clamped = Math.max(0, Math.min(maxDur || 0, targetSec))
      video.currentTime = clamped
      setCurrentTime(clamped)
      showControlsAndResetTimer()
    },
    [useWebPlayer, duration, showControlsAndResetTimer]
  )

  const openingSegment = currentEpisode?.segments?.opening ?? null
  const endingSegment = currentEpisode?.segments?.ending ?? null

  const activeSegment = useMemo(() => {
    if (
      openingSegment &&
      currentTime >= openingSegment.start &&
      currentTime < openingSegment.end - 0.5
    ) {
      return { kind: 'opening' as const, label: 'Пропустить опенинг', target: openingSegment.end }
    }
    if (
      endingSegment &&
      currentTime >= endingSegment.start &&
      currentTime < endingSegment.end - 0.5
    ) {
      return { kind: 'ending' as const, label: 'Пропустить эндинг', target: endingSegment.end }
    }
    return null
  }, [openingSegment, endingSegment, currentTime])

  const handleSkipAction = useCallback(() => {
    if (useWebPlayer) {
      return
    }
    if (settings.skipMode === 'auto' && activeSegment) {
      if (
        activeSegment.kind === 'ending' &&
        duration > 0 &&
        activeSegment.target >= duration - 2 &&
        nextEpisode
      ) {
        switchToEpisode(nextEpisode)
        return
      }
      seekTo(activeSegment.target)
      return
    }
    seekBy(settings.customSkipSec)
  }, [
    useWebPlayer,
    settings.skipMode,
    settings.customSkipSec,
    activeSegment,
    duration,
    nextEpisode,
    switchToEpisode,
    seekTo,
    seekBy
  ])

  const handleTimeUpdate = (): void => {
    const video = videoRef.current
    if (!video) {
      return
    }

    const nowTime = video.currentTime
    const nowDur = Number.isFinite(video.duration) ? video.duration : 0
    if (!isScrubbing) {
      setCurrentTime(nowTime)
    }
    if (nowDur > 0 && nowDur !== duration) {
      setDuration(nowDur)
    }

    if (video.buffered.length > 0) {
      setBufferedEnd(video.buffered.end(video.buffered.length - 1))
    }

    if (
      settings.autoSkipSegments &&
      settings.skipMode === 'auto' &&
      currentEpisode &&
      openingSegment &&
      nowTime >= openingSegment.start &&
      nowTime < openingSegment.end - 0.5
    ) {
      const key = `${currentEpisode.position}:opening`
      if (!autoSkippedKeysRef.current.has(key)) {
        autoSkippedKeysRef.current.add(key)
        video.currentTime = openingSegment.end
        setCurrentTime(openingSegment.end)
      }
    }

    if (
      settings.autoSkipSegments &&
      settings.skipMode === 'auto' &&
      currentEpisode &&
      endingSegment &&
      nowTime >= endingSegment.start &&
      nowTime < endingSegment.end - 0.5
    ) {
      const key = `${currentEpisode.position}:ending`
      if (!autoSkippedKeysRef.current.has(key)) {
        autoSkippedKeysRef.current.add(key)
        if (nowDur > 0 && endingSegment.end >= nowDur - 2 && nextEpisode) {
          switchToEpisode(nextEpisode)
          return
        }
        video.currentTime = endingSegment.end
        setCurrentTime(endingSegment.end)
      }
    }

    if (currentEpisode && nowDur > 0 && nowTime / nowDur >= 0.85) {
      syncWatchedToServer(currentEpisode)
    }

    if (Date.now() - lastSavedAtRef.current >= 5000 && nowTime > 0) {
      persistProgressNow(nowTime, nowDur)
    }
  }

  const adjustVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.max(0, Math.min(1, Number(nextVolume.toFixed(2))))
      if (videoRef.current) {
        videoRef.current.volume = clamped
        videoRef.current.muted = clamped === 0
      }
      setIsMuted(clamped === 0)
      updateSettings.mutate({ volume: clamped })
      showControlsAndResetTimer()
    },
    [updateSettings, showControlsAndResetTimer]
  )

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    if (videoRef.current) {
      videoRef.current.muted = nextMuted
    }
    showControlsAndResetTimer()
  }, [isMuted, showControlsAndResetTimer])

  const cycleAspectRatio = useCallback(() => {
    const idx = ASPECT_RATIO_ORDER.indexOf(settings.aspectRatio)
    const next = ASPECT_RATIO_ORDER[(idx + 1) % ASPECT_RATIO_ORDER.length]
    updateSettings.mutate({ aspectRatio: next })
    showControlsAndResetTimer()
  }, [settings.aspectRatio, updateSettings, showControlsAndResetTimer])

  const handleChangeSpeed = (rate: number): void => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate
    }
    updateSettings.mutate({ playbackRate: rate })
    setSpeedMenuOpen(false)
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }

      if (event.key === 'Escape') {
        if (
          episodesDrawerOpen ||
          settingsOpen ||
          speedMenuOpen ||
          qualityMenuOpen ||
          anime4kMenuOpen
        ) {
          setEpisodesDrawerOpen(false)
          setSettingsOpen(false)
          setSpeedMenuOpen(false)
          setQualityMenuOpen(false)
          setAnime4kMenuOpen(false)
          return
        }
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {})
          return
        }
        handleClosePlayer()
        return
      }

      if (event.code === 'Space' || event.code === 'KeyK') {
        event.preventDefault()
        togglePlayPause()
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault()
        seekBy(-(settings.seekStepSec || 10))
      } else if (event.code === 'ArrowRight') {
        event.preventDefault()
        seekBy(settings.seekStepSec || 10)
      } else if (event.code === 'ArrowUp') {
        event.preventDefault()
        adjustVolume(settings.volume + 0.1)
      } else if (event.code === 'ArrowDown') {
        event.preventDefault()
        adjustVolume(settings.volume - 0.1)
      } else if (event.code === 'KeyM') {
        event.preventDefault()
        toggleMute()
      } else if (event.code === 'KeyF') {
        event.preventDefault()
        void toggleFullscreen()
      } else if (event.code === 'KeyS') {
        event.preventDefault()
        handleSkipAction()
      } else if (event.code === 'KeyU') {
        event.preventDefault()
        toggleAnime4KHotkey()
      } else if (event.shiftKey && event.code === 'KeyN' && nextEpisode) {
        event.preventDefault()
        switchToEpisode(nextEpisode)
      } else if (event.shiftKey && event.code === 'KeyP' && prevEpisode) {
        event.preventDefault()
        switchToEpisode(prevEpisode)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    episodesDrawerOpen,
    settingsOpen,
    speedMenuOpen,
    qualityMenuOpen,
    anime4kMenuOpen,
    handleClosePlayer,
    togglePlayPause,
    seekBy,
    settings.seekStepSec,
    adjustVolume,
    settings.volume,
    toggleMute,
    toggleFullscreen,
    handleSkipAction,
    toggleAnime4KHotkey,
    nextEpisode,
    prevEpisode,
    switchToEpisode
  ])

  const getTimelineTimeFromClientX = (clientX: number): { time: number; percent: number } => {
    const bar = timelineRef.current
    if (!bar || duration <= 0) {
      return { time: 0, percent: 0 }
    }
    const rect = bar.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return { time: ratio * duration, percent: ratio * 100 }
  }

  const handleTimelinePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const { time, percent } = getTimelineTimeFromClientX(event.clientX)
    setIsScrubbing(true)
    setHoverTime(time)
    setHoverPercent(percent)
    setCurrentTime(time)
    seekTo(time)
  }

  const handleTimelinePointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    const { time, percent } = getTimelineTimeFromClientX(event.clientX)
    setHoverTime(time)
    setHoverPercent(percent)
    if (isScrubbing) {
      setCurrentTime(time)
      seekTo(time)
    }
  }

  const handleTimelinePointerUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!isScrubbing) {
      return
    }
    event.currentTarget.releasePointerCapture(event.pointerId)
    setIsScrubbing(false)
    persistProgressNow()
  }

  const handleVideoClick = (): void => {
    if (hasOpenMenu) {
      setSpeedMenuOpen(false)
      setQualityMenuOpen(false)
      setSettingsOpen(false)
      setAnime4kMenuOpen(false)
      setEpisodesDrawerOpen(false)
      showControlsAndResetTimer()
      return
    }
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current)
      clickTimerRef.current = null
      void toggleFullscreen()
      return
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null
      togglePlayPause()
    }, 220)
  }

  const playedPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const bufferedPercent = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0

  const showSkipPill =
    !useWebPlayer &&
    duration > 0 &&
    ((settings.skipMode === 'auto' && Boolean(activeSegment)) ||
      (settings.skipMode === 'custom' && effectiveControlsVisible) ||
      (settings.skipMode === 'auto' &&
        !openingSegment &&
        !endingSegment &&
        effectiveControlsVisible))

  const skipPillLabel =
    settings.skipMode === 'auto' && activeSegment
      ? activeSegment.label
      : `Пропустить +${settings.customSkipSec}с`

  const hoverSegmentLabel = useMemo(() => {
    if (hoverTime === null) {
      return null
    }
    if (openingSegment && hoverTime >= openingSegment.start && hoverTime <= openingSegment.end) {
      return 'Опенинг'
    }
    if (endingSegment && hoverTime >= endingSegment.start && hoverTime <= endingSegment.end) {
      return 'Эндинг'
    }
    return null
  }, [hoverTime, openingSegment, endingSegment])

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const container = containerRef.current
    if (!container) {
      return
    }
    const rect = container.getBoundingClientRect()
    if (rect.width <= 0) {
      return
    }
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPosition(Math.max(5, Math.min(95, pct)))
  }, [])

  const handleSplitPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDraggingSplit(true)
    updateSplitFromClientX(event.clientX)
  }

  const handleSplitPointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!isDraggingSplit) {
      return
    }
    event.stopPropagation()
    updateSplitFromClientX(event.clientX)
  }

  const handleSplitPointerUp = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!isDraggingSplit) {
      return
    }
    event.stopPropagation()
    event.currentTarget.releasePointerCapture(event.pointerId)
    setIsDraggingSplit(false)
  }

  const episodeTitle = currentEpisode ? getEpisodeTitle(currentEpisode) : ''

  useEffect(() => {
    if (autoNextSec === null || !nextEpisode) {
      return
    }
    const timer = window.setTimeout(() => {
      if (autoNextSec <= 1) {
        setAutoNextSec(null)
        switchToEpisode(nextEpisode)
      } else {
        setAutoNextSec(autoNextSec - 1)
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [autoNextSec, nextEpisode, switchToEpisode])

  return (
    <div
      ref={containerRef}
      data-player-overlay="true"
      onMouseEnter={handleContainerMouseEnter}
      onMouseMove={handleContainerMouseMove}
      onMouseLeave={handleContainerMouseLeave}
      className={`fixed inset-x-0 bottom-0 z-50 flex flex-col bg-black text-white select-none ${
        isFullscreen ? 'top-0' : 'top-[var(--anix-titlebar-height)]'
      } ${!effectiveControlsVisible ? 'cursor-none' : ''}`}
    >
      {useWebPlayer ? (
        <div className="flex h-full flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0A0A0C] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={handleClosePlayer}
                aria-label="Закрыть плеер"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{releaseTitle}</div>
                <div className="truncate text-xs text-zinc-400">
                  {episodeTitle} • {voiceover.name} • {source.name} (Веб-плеер)
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                disabled
                title="Доступно во встроенном плеере"
                className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-zinc-400 opacity-55"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Anime4K</span>
              </button>
              <button
                type="button"
                disabled={!prevEpisode}
                onClick={() => prevEpisode && switchToEpisode(prevEpisode)}
                title="Предыдущая серия"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!nextEpisode}
                onClick={() => nextEpisode && switchToEpisode(nextEpisode)}
                title="Следующая серия"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setEpisodesDrawerOpen((prev) => !prev)}
                title="Список серий"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ListVideo className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                title="Настройки плеера"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  void toggleFullscreen()
                }}
                title="Полный экран"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {(codecFallbackReason || extractResult?.mode === 'embed') && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {codecFallbackReason ||
                  (extractResult?.mode === 'embed' ? extractResult.reason : null) ||
                  'Открыт режим веб-плеера.'}
              </span>
              <div className="flex items-center gap-2">
                {streams.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setForcedWebMode(false)
                      setCodecFallbackReason(null)
                      updateSettings.mutate({ playerMode: 'builtin' })
                    }}
                    className="cursor-pointer rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/25"
                  >
                    Попробовать встроенный
                  </button>
                )}
                {embedUrl && (
                  <a
                    href={embedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/25"
                  >
                    В браузере
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="relative flex-1 bg-black">
            {extractQuery.isPending ? (
              <div className="flex h-full items-center justify-center gap-2 text-sm text-zinc-400">
                <Loader2 className="h-5 w-5 animate-spin" />
                Загрузка плеера...
              </div>
            ) : (
              <iframe
                key={embedUrl}
                src={embedUrl}
                title={episodeTitle}
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
                className="h-full w-full border-0 bg-black"
              />
            )}
          </div>
        </div>
      ) : (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black">
          <video
            ref={videoRef}
            crossOrigin="anonymous"
            playsInline
            onClick={handleVideoClick}
            onLoadedData={() => {
              setVideoHasFrame(true)
              anime4kControllerRef.current?.renderOnce()
            }}
            onPlay={() => {
              setAutoNextSec(null)
              setIsPlaying(true)
              setIsBuffering(false)
              showControlsAndResetTimer()
            }}
            onPause={() => {
              setIsPlaying(false)
              setControlsVisible(true)
            }}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => {
              setIsPlaying(true)
              setIsBuffering(false)
              setVideoHasFrame(true)
            }}
            onCanPlay={() => {
              setIsBuffering(false)
              setVideoHasFrame(true)
            }}
            onSeeked={() => {
              anime4kControllerRef.current?.renderOnce()
            }}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              persistProgressNow(duration, duration)
              if (currentEpisode) {
                syncWatchedToServer(currentEpisode)
              }
              setIsPlaying(false)
              setControlsVisible(true)
              if (settings.autoPlayNext && nextEpisode) {
                setAutoNextSec(3)
              }
            }}
            onError={() => {
              setIsBuffering(false)
              setCodecFallbackReason(
                'Не удалось воспроизвести поток во встроенном плеере — переключено на веб-плеер.'
              )
              setForcedWebMode(true)
            }}
            style={
              (!isAnime4KActive || isSplitCompareActive) && videoCssFilter
                ? { filter: videoCssFilter }
                : undefined
            }
            className={`h-full w-full ${ASPECT_RATIO_CLASSES[settings.aspectRatio]} ${
              isAnime4KActive && !isSplitCompareActive
                ? 'pointer-events-none opacity-0'
                : 'opacity-100'
            } ${!effectiveControlsVisible ? 'cursor-none' : ''}`}
          />

          {anime4kEnabled && (
            <canvas
              key={`${currentPosition}-${forceWebGl2Fallback ? 'gl2' : 'gpu'}-anime4k`}
              ref={canvasRef}
              onClick={handleVideoClick}
              style={{
                ...(videoCssFilter ? { filter: videoCssFilter } : {}),
                ...(isSplitCompareActive ? { clipPath: `inset(0 0 0 ${splitPosition}%)` } : {})
              }}
              className={`absolute inset-0 h-full w-full ${ASPECT_RATIO_CLASSES[settings.aspectRatio]} ${
                isAnime4KActive ? 'opacity-100' : 'pointer-events-none opacity-0'
              } ${!effectiveControlsVisible ? 'cursor-none' : ''}`}
            />
          )}

          {isSplitCompareActive && (
            <div className="pointer-events-none absolute inset-0 z-[15]">
              <div className="absolute top-20 left-6 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] font-semibold text-zinc-200 backdrop-blur-md">
                Оригинал
              </div>
              <div className="absolute top-20 right-6 rounded-full border border-[#4CAF50]/45 bg-black/70 px-3 py-1 text-[11px] font-semibold text-[#86EFAC] backdrop-blur-md">
                Anime4K • {activePresetMeta.label}
              </div>

              <div
                onPointerDown={handleSplitPointerDown}
                onPointerMove={handleSplitPointerMove}
                onPointerUp={handleSplitPointerUp}
                onClick={(event) => event.stopPropagation()}
                className="pointer-events-auto absolute inset-y-16 z-[15] flex w-7 -translate-x-1/2 cursor-ew-resize items-center justify-center"
                style={{ left: `${splitPosition}%` }}
              >
                <div className="h-full w-0.5 bg-white/85 shadow-[0_0_10px_rgba(0,0,0,0.9)]" />
                <div className="absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-[#141417]/90 text-white shadow-2xl backdrop-blur-md">
                  <SplitSquareHorizontal className="h-4 w-4" />
                </div>
              </div>
            </div>
          )}

          {anime4kOsd && (
            <div className="pointer-events-none absolute top-20 left-6 z-30 inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-[#141417]/90 px-3.5 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-md">
              <Sparkles
                className={`h-3.5 w-3.5 ${
                  settings.anime4kPreset !== 'off' ? 'text-[#4CAF50]' : 'text-zinc-400'
                }`}
              />
              <span>{anime4kOsd}</span>
            </div>
          )}

          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/80 via-black/40 to-transparent transition-opacity duration-200 ${
              effectiveControlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
              effectiveControlsVisible ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <header
            aria-hidden={!effectiveControlsVisible}
            className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-4 transition-opacity duration-200 ${
              effectiveControlsVisible
                ? 'pointer-events-auto opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label="Закрыть плеер"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-colors hover:bg-white/22"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-sm font-semibold text-white sm:text-base">
                {releaseTitle}
              </div>
              <div className="mt-0.5 truncate text-xs text-zinc-300/85">
                {episodeTitle} • {voiceover.name} • {source.name}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEpisodesDrawerOpen((prev) => !prev)
                  setSettingsOpen(false)
                  setAnime4kMenuOpen(false)
                }}
                title="Список серий"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-colors hover:bg-white/22"
              >
                <ListVideo className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((prev) => !prev)
                  setEpisodesDrawerOpen(false)
                  setAnime4kMenuOpen(false)
                }}
                title="Настройки плеера"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-colors hover:bg-white/22"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  void toggleFullscreen()
                }}
                title="Полный экран"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-colors hover:bg-white/22"
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-7">
            <button
              type="button"
              disabled={!prevEpisode}
              tabIndex={effectiveControlsVisible ? 0 : -1}
              aria-hidden={!effectiveControlsVisible}
              onClick={(event) => {
                event.currentTarget.blur()
                if (prevEpisode) {
                  switchToEpisode(prevEpisode)
                }
              }}
              aria-label="Предыдущая серия"
              className={`flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-opacity duration-200 hover:bg-black/75 ${
                effectiveControlsVisible
                  ? 'pointer-events-auto cursor-pointer opacity-100 disabled:cursor-not-allowed disabled:opacity-30'
                  : 'pointer-events-none opacity-0'
              }`}
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>

            {extractQuery.isPending || isBuffering ? (
              <div className="pointer-events-none flex h-16 w-16 items-center justify-center rounded-2xl bg-black/55 backdrop-blur-md">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            ) : (
              <button
                type="button"
                tabIndex={effectiveControlsVisible ? 0 : -1}
                aria-hidden={!effectiveControlsVisible}
                onClick={(event) => {
                  event.currentTarget.blur()
                  togglePlayPause()
                }}
                aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
                className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2F2F5] text-[#111113] shadow-2xl transition-[opacity,transform,background-color] duration-200 hover:scale-105 hover:bg-white active:scale-95 ${
                  effectiveControlsVisible
                    ? 'pointer-events-auto cursor-pointer opacity-100'
                    : 'pointer-events-none opacity-0'
                }`}
              >
                {isPlaying ? (
                  <Pause className="h-7 w-7 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-7 w-7 fill-current" />
                )}
              </button>
            )}

            <button
              type="button"
              disabled={!nextEpisode}
              tabIndex={effectiveControlsVisible ? 0 : -1}
              aria-hidden={!effectiveControlsVisible}
              onClick={(event) => {
                event.currentTarget.blur()
                if (nextEpisode) {
                  switchToEpisode(nextEpisode)
                }
              }}
              aria-label="Следующая серия"
              className={`flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-opacity duration-200 hover:bg-black/75 ${
                effectiveControlsVisible
                  ? 'pointer-events-auto cursor-pointer opacity-100 disabled:cursor-not-allowed disabled:opacity-30'
                  : 'pointer-events-none opacity-0'
              }`}
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>
          </div>

          {autoNextSec !== null && nextEpisode && (
            <div className="absolute right-6 bottom-28 z-30 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/85 px-4 py-3 text-xs text-white shadow-2xl backdrop-blur-md">
              <div>
                <div className="font-semibold">Следующая серия через {autoNextSec}с</div>
                <div className="mt-0.5 text-zinc-400">{getEpisodeTitle(nextEpisode)}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAutoNextSec(null)
                  switchToEpisode(nextEpisode)
                }}
                className="cursor-pointer rounded-full bg-[#EAEAEA] px-3.5 py-1.5 font-semibold text-[#111113] hover:bg-white"
              >
                Смотреть
              </button>
              <button
                type="button"
                onClick={() => setAutoNextSec(null)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-medium text-zinc-200 hover:bg-white/20"
              >
                Отмена
              </button>
            </div>
          )}

          {showSkipPill && (
            <div
              className={`absolute right-6 z-20 transition-all duration-200 ${
                effectiveControlsVisible ? 'bottom-28' : 'bottom-8'
              }`}
            >
              <button
                type="button"
                onClick={handleSkipAction}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F2F2F5] px-4 py-2 text-xs font-semibold text-[#111113] shadow-2xl transition-transform hover:scale-[1.02] hover:bg-white active:scale-95"
              >
                <span>{skipPillLabel}</span>
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <footer
            ref={footerRef}
            aria-hidden={!effectiveControlsVisible}
            onMouseEnter={() => {
              if (effectiveControlsVisible) {
                setIsHoveringBottomBar(true)
              }
            }}
            onMouseLeave={() => {
              setIsHoveringBottomBar(false)
            }}
            className={`absolute inset-x-0 bottom-0 z-20 space-y-3 px-6 pt-2 pb-5 transition-opacity duration-200 ${
              effectiveControlsVisible
                ? 'pointer-events-auto opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            <div className="relative z-10 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium tabular-nums text-zinc-200">
                <span>{formatPlayerTime(currentTime)}</span>
                <span>{formatPlayerTime(duration)}</span>
              </div>

              <div
                ref={timelineRef}
                onPointerDown={handleTimelinePointerDown}
                onPointerMove={handleTimelinePointerMove}
                onPointerUp={handleTimelinePointerUp}
                onPointerLeave={() => {
                  if (!isScrubbing) {
                    setHoverTime(null)
                  }
                }}
                className="group relative flex h-5 cursor-pointer items-center"
              >
                {hoverTime !== null && duration > 0 && (
                  <div
                    className="pointer-events-none absolute bottom-6 -translate-x-1/2 rounded-lg border border-white/15 bg-[#141417]/95 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white shadow-xl"
                    style={{ left: `${Math.max(4, Math.min(96, hoverPercent))}%` }}
                  >
                    {formatPlayerTime(hoverTime)}
                    {hoverSegmentLabel && (
                      <span className="ml-1.5 text-[#C3B9E8]">• {hoverSegmentLabel}</span>
                    )}
                  </div>
                )}

                <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/20 transition-all group-hover:h-2.5">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-white/30"
                    style={{ width: `${bufferedPercent}%` }}
                  />

                  {openingSegment && duration > 0 && (
                    <div
                      className="absolute inset-y-0 bg-[#9E93C9]/90"
                      style={{
                        left: `${(openingSegment.start / duration) * 100}%`,
                        width: `${Math.max(0.5, ((openingSegment.end - openingSegment.start) / duration) * 100)}%`
                      }}
                    />
                  )}

                  {endingSegment && duration > 0 && (
                    <div
                      className="absolute inset-y-0 bg-[#9E93C9]/90"
                      style={{
                        left: `${(endingSegment.start / duration) * 100}%`,
                        width: `${Math.max(0.5, ((endingSegment.end - endingSegment.start) / duration) * 100)}%`
                      }}
                    />
                  )}

                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[#E54D62]"
                    style={{ width: `${playedPercent}%` }}
                  />
                </div>

                <div
                  className="pointer-events-none absolute top-1/2 h-4.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md"
                  style={{ left: `${playedPercent}%` }}
                />
              </div>
            </div>

            <div className="relative z-30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setSpeedMenuOpen((prev) => !prev)
                      setQualityMenuOpen(false)
                      setAnime4kMenuOpen(false)
                    }}
                    className="cursor-pointer rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/22"
                  >
                    {settings.playbackRate}x
                  </button>

                  {speedMenuOpen && (
                    <div className="absolute bottom-full left-0 z-40 mb-16 w-28 rounded-2xl border border-white/12 bg-[#141417]/95 p-1.5 shadow-2xl backdrop-blur-md">
                      {SPEED_OPTIONS.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleChangeSpeed(rate)}
                          className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                        >
                          <span>{rate}x</span>
                          {settings.playbackRate === rate && (
                            <Check className="h-3.5 w-3.5 text-[#E54D62]" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {streams.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setQualityMenuOpen((prev) => !prev)
                        setSpeedMenuOpen(false)
                        setAnime4kMenuOpen(false)
                      }}
                      className="cursor-pointer rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/22"
                    >
                      {activeStream?.quality ?? 'Авто'}
                    </button>

                    {qualityMenuOpen && (
                      <div className="absolute bottom-full left-0 z-40 mb-16 w-44 rounded-2xl border border-white/12 bg-[#141417]/95 p-1.5 shadow-2xl backdrop-blur-md">
                        {[...streams].reverse().map((stream) => (
                          <button
                            key={stream.url}
                            type="button"
                            onClick={() => handleSelectQuality(stream)}
                            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
                          >
                            <span>{stream.quality}</span>
                            {activeStream?.url === stream.url && (
                              <Check className="h-3.5 w-3.5 text-[#E54D62]" />
                            )}
                          </button>
                        ))}
                        {showSourceQualityCapHint && maxSourceStream && (
                          <div className="mt-1 border-t border-white/[0.08] px-2.5 pt-1.5 pb-1 text-[10px] leading-tight text-zinc-400">
                            Макс. у источника: {maxSourceStream.quality}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAnime4kMenuOpen((prev) => !prev)
                    setSpeedMenuOpen(false)
                    setQualityMenuOpen(false)
                    setSettingsOpen(false)
                    showControlsAndResetTimer()
                  }}
                  title="Улучшение изображения Anime4K и фильтры (клавиша U)"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors ${
                    settings.anime4kPreset !== 'off'
                      ? 'border-[#4CAF50]/45 bg-[#4CAF50]/20 text-[#86EFAC] hover:bg-[#4CAF50]/30'
                      : anime4kMenuOpen
                        ? 'border-white/25 bg-white/20 text-white'
                        : 'border-transparent bg-white/12 text-white hover:bg-white/22'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {settings.anime4kPreset !== 'off'
                      ? `Anime4K • ${activePresetMeta.label}`
                      : 'Anime4K'}
                  </span>
                  {settings.anime4kPreset === 'off' &&
                    !isDefaultVideoFilters(activeVideoFilters) && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4CAF50]" aria-hidden="true" />
                    )}
                </button>

                <div className="flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
                    className="cursor-pointer text-white hover:text-zinc-200"
                  >
                    {isMuted || settings.volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : settings.volume < 0.5 ? (
                      <Volume1 className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : settings.volume}
                    onChange={(event) => adjustVolume(Number(event.target.value))}
                    aria-label="Громкость"
                    className="h-1 w-20 cursor-pointer accent-[#E54D62]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cycleAspectRatio}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-white/22"
                >
                  <RectangleHorizontal className="h-3.5 w-3.5" />
                  <span>{ASPECT_RATIO_LABELS[settings.aspectRatio]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void toggleFullscreen()
                  }}
                  aria-label="Полный экран"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md transition-colors hover:bg-white/22"
                >
                  {isFullscreen ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </footer>

          {anime4kMenuOpen && (
            <Anime4KPanel
              preset={settings.anime4kPreset}
              tier={settings.anime4kTier}
              filters={activeVideoFilters}
              status={anime4kStatus}
              videoHasFrame={videoHasFrame}
              activeTab={anime4kPanelTab}
              splitCompare={splitCompare}
              onToggleSplitCompare={() => {
                setSplitCompare((prev) => !prev)
                showControlsAndResetTimer()
              }}
              onTabChange={setAnime4kPanelTab}
              onSelectPreset={handleSelectAnime4KPreset}
              onSelectTier={handleSelectAnime4KTier}
              onChangeFiltersDraft={setDraftFilters}
              onCommitFilters={(nextFilters) => {
                updateSettings.mutate({ videoFilters: nextFilters })
                setDraftFilters(null)
              }}
              onResetFilters={() => {
                setDraftFilters(null)
                updateSettings.mutate({ videoFilters: { ...DEFAULT_VIDEO_FILTERS } })
              }}
              onClose={() => setAnime4kMenuOpen(false)}
            />
          )}
        </div>
      )}

      {settingsOpen && (
        <div className="absolute top-16 right-5 z-30 w-80 rounded-2xl border border-white/12 bg-[#141417]/95 p-4 text-xs shadow-2xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Настройки плеера</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="cursor-pointer rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                Режим плеера
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setForcedWebMode(false)
                    setCodecFallbackReason(null)
                    setIsHoveringBottomBar(false)
                    updateSettings.mutate({ playerMode: 'builtin' })
                  }}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-medium transition-colors ${
                    !useWebPlayer
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/10 bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  <MonitorPlay className="h-3.5 w-3.5" />
                  Встроенный
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsHoveringBottomBar(false)
                    updateSettings.mutate({ playerMode: 'web' })
                  }}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-medium transition-colors ${
                    useWebPlayer
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/10 bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Веб-плеер
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                Приоритет качества
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUALITY_PRIORITIES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateSettings.mutate({ qualityPriority: opt.value })}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                      settings.qualityPriority === opt.value
                        ? 'bg-[#4A4259] text-white'
                        : 'border border-white/10 bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                Пропуск опенинга / эндинга
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSettings.mutate({ skipMode: 'auto' })}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 font-medium transition-colors ${
                    settings.skipMode === 'auto'
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/10 bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  Авто (сегменты)
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings.mutate({ skipMode: 'custom' })}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 font-medium transition-colors ${
                    settings.skipMode === 'custom'
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/10 bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  Своё время
                </button>
              </div>

              {settings.skipMode === 'custom' && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#18181B] px-3 py-2">
                  <span className="text-zinc-300">Секунд пропуска</span>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={settings.customSkipSec}
                    onChange={(event) => {
                      const val = Number.parseInt(event.target.value, 10)
                      if (Number.isFinite(val) && val >= 5 && val <= 300) {
                        updateSettings.mutate({ customSkipSec: val })
                      }
                    }}
                    className="w-16 rounded-lg border border-white/10 bg-[#0E0E10] px-2 py-1 text-right text-xs text-white outline-none"
                  />
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/8 bg-[#18181B] px-3 py-2">
                <span className="text-zinc-200">Автопропуск сегментов</span>
                <input
                  type="checkbox"
                  checked={settings.autoSkipSegments}
                  onChange={(event) =>
                    updateSettings.mutate({ autoSkipSegments: event.target.checked })
                  }
                  className="h-4 w-4 cursor-pointer accent-[#4A4259]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/8 bg-[#18181B] px-3 py-2">
                <span className="text-zinc-200">Кнопка «Продолжить»</span>
                <input
                  type="checkbox"
                  checked={settings.continueFromLast}
                  onChange={(event) =>
                    updateSettings.mutate({ continueFromLast: event.target.checked })
                  }
                  className="h-4 w-4 cursor-pointer accent-[#4A4259]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {episodesDrawerOpen && (
        <div className="absolute inset-y-0 right-0 z-30 flex w-80 flex-col border-l border-white/12 bg-[#141417]/95 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <span className="text-sm font-semibold text-white">
              Серии ({sortedEpisodes.length})
            </span>
            <button
              type="button"
              onClick={() => setEpisodesDrawerOpen(false)}
              className="cursor-pointer rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-3">
            {sortedEpisodes.map((ep) => {
              const isCurrent = ep.position === currentEpisode?.position
              const entry = releaseState?.episodes[String(ep.position)]
              const watched = Boolean(entry?.isWatched || ep.is_watched)

              return (
                <div
                  key={ep.position}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                    isCurrent
                      ? 'border-[#E54D62]/60 bg-[#E54D62]/15'
                      : 'border-white/[0.06] bg-[#18181B] hover:bg-[#222226]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => switchToEpisode(ep)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-xs font-medium text-white">
                      {getEpisodeTitle(ep)}
                    </div>
                    {entry && entry.timeSec > 0 && (
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        Просмотрено до {formatPlayerTime(entry.timeSec)}
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextWatched = !watched
                      toggleWatched.mutate({
                        releaseId,
                        position: ep.position,
                        isWatched: nextWatched
                      })
                      if (isAuthenticated) {
                        if (nextWatched) {
                          serverSyncedPositionsRef.current.add(ep.position)
                        } else {
                          serverSyncedPositionsRef.current.delete(ep.position)
                        }
                        setServerWatchedMutate({
                          releaseId,
                          sourceId: source.id,
                          position: ep.position,
                          isWatched: nextWatched,
                          addToHistory: nextWatched
                        })
                      }
                    }}
                    title={watched ? 'Снять отметку просмотра' : 'Отметить просмотренной'}
                    className={`cursor-pointer p-1 ${
                      watched ? 'text-[#4CAF50]' : 'text-zinc-600 hover:text-zinc-300'
                    }`}
                  >
                    {watched ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
