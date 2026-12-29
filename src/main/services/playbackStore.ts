import { app } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import type {
  PlaybackSettings,
  ReleasePlaybackState,
  SaveProgressPayload,
  VideoFilters
} from '@shared/types/player'

const DEFAULT_VIDEO_FILTERS: VideoFilters = {
  brightness: 100,
  contrast: 100,
  saturation: 100
}

function normalizeVideoFilters(raw?: Partial<VideoFilters>): VideoFilters {
  const clamp = (val: unknown, fallback: number): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return fallback
    }
    return Math.max(50, Math.min(150, Math.round(val)))
  }
  return {
    brightness: clamp(raw?.brightness, DEFAULT_VIDEO_FILTERS.brightness),
    contrast: clamp(raw?.contrast, DEFAULT_VIDEO_FILTERS.contrast),
    saturation: clamp(raw?.saturation, DEFAULT_VIDEO_FILTERS.saturation)
  }
}

interface PlaybackStoreSchema {
  settings: PlaybackSettings
  releases: Record<string, ReleasePlaybackState>
}

export const DEFAULT_PLAYBACK_SETTINGS: PlaybackSettings = {
  playerMode: 'builtin',
  qualityPriority: 'max',
  skipMode: 'auto',
  customSkipSec: 85,
  autoSkipSegments: false,
  seekStepSec: 10,
  autoPlayNext: true,
  continueFromLast: true,
  unverifiedSources: true,
  kodikQuality: 'high',
  aspectRatio: 'contain',
  playbackRate: 1,
  volume: 1,
  anime4kPreset: 'off',
  anime4kTier: 'light',
  videoFilters: { ...DEFAULT_VIDEO_FILTERS }
}

const WATCHED_THRESHOLD = 0.85

let cachedStore: PlaybackStoreSchema | null = null

function getStorePath(): string {
  return join(app.getPath('userData'), 'playback-state.json')
}

function loadStore(): PlaybackStoreSchema {
  if (cachedStore) {
    return cachedStore
  }

  const filePath = getStorePath()
  try {
    const raw = readFileSync(filePath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<PlaybackStoreSchema>
    cachedStore = {
      settings: {
        ...DEFAULT_PLAYBACK_SETTINGS,
        ...(parsed.settings ?? {}),
        videoFilters: normalizeVideoFilters(parsed.settings?.videoFilters)
      },
      releases: parsed.releases && typeof parsed.releases === 'object' ? parsed.releases : {}
    }
  } catch {
    cachedStore = {
      settings: {
        ...DEFAULT_PLAYBACK_SETTINGS,
        videoFilters: { ...DEFAULT_VIDEO_FILTERS }
      },
      releases: {}
    }
  }

  return cachedStore
}

function persistStore(store: PlaybackStoreSchema): void {
  const filePath = getStorePath()
  const tempPath = `${filePath}.tmp`
  const payload = JSON.stringify(store, null, 2)

  mkdirSync(dirname(filePath), { recursive: true })
  try {
    writeFileSync(tempPath, payload, 'utf8')
    renameSync(tempPath, filePath)
  } catch {
    writeFileSync(filePath, payload, 'utf8')
  }
}

export function getPlaybackSettings(): PlaybackSettings {
  const current = loadStore().settings
  return {
    ...current,
    videoFilters: { ...current.videoFilters }
  }
}

export function updatePlaybackSettings(partial: Partial<PlaybackSettings>): PlaybackSettings {
  const store = loadStore()
  store.settings = {
    ...store.settings,
    ...partial,
    videoFilters: partial.videoFilters
      ? normalizeVideoFilters({ ...store.settings.videoFilters, ...partial.videoFilters })
      : { ...store.settings.videoFilters }
  }
  persistStore(store)
  return {
    ...store.settings,
    videoFilters: { ...store.settings.videoFilters }
  }
}

export function getReleasePlaybackState(releaseId: number): ReleasePlaybackState {
  const store = loadStore()
  const existing = store.releases[String(releaseId)]
  if (!existing) {
    return {
      lastEpisode: null,
      episodes: {}
    }
  }
  return {
    releaseTitle: existing.releaseTitle,
    lastEpisode: existing.lastEpisode ? { ...existing.lastEpisode } : null,
    episodes: { ...existing.episodes }
  }
}

export function getAllPlaybackStates(): Record<string, ReleasePlaybackState> {
  const store = loadStore()
  const result: Record<string, ReleasePlaybackState> = {}
  for (const [releaseKey, state] of Object.entries(store.releases)) {
    result[releaseKey] = {
      releaseTitle: state.releaseTitle,
      lastEpisode: state.lastEpisode ? { ...state.lastEpisode } : null,
      episodes: { ...state.episodes }
    }
  }
  return result
}

export function mergePlaybackStates(incoming: Record<string, ReleasePlaybackState>): number {
  const store = loadStore()
  let importedCount = 0

  for (const [releaseKey, state] of Object.entries(incoming)) {
    if (!state || typeof state !== 'object') {
      continue
    }
    const existing = store.releases[releaseKey] ?? {
      lastEpisode: null,
      episodes: {}
    }

    const mergedEpisodes = { ...existing.episodes }
    for (const [epKey, ep] of Object.entries(state.episodes ?? {})) {
      const prev = mergedEpisodes[epKey]
      if (!prev || (ep.updatedAt ?? 0) >= (prev.updatedAt ?? 0)) {
        mergedEpisodes[epKey] = ep
      }
    }

    const nextLast =
      state.lastEpisode &&
      (!existing.lastEpisode ||
        (state.lastEpisode.updatedAt ?? 0) >= (existing.lastEpisode.updatedAt ?? 0))
        ? state.lastEpisode
        : existing.lastEpisode

    store.releases[releaseKey] = {
      releaseTitle: state.releaseTitle || existing.releaseTitle,
      lastEpisode: nextLast,
      episodes: mergedEpisodes
    }
    importedCount += 1
  }

  if (importedCount > 0) {
    persistStore(store)
  }

  return importedCount
}

export function saveEpisodeProgress(payload: SaveProgressPayload): ReleasePlaybackState {
  const store = loadStore()
  const releaseKey = String(payload.releaseId)
  const episodeKey = String(payload.position)
  const now = Date.now()

  const current: ReleasePlaybackState = store.releases[releaseKey] ?? {
    lastEpisode: null,
    episodes: {}
  }

  if (payload.releaseTitle?.trim()) {
    current.releaseTitle = payload.releaseTitle.trim()
  }

  const prevEpisode = current.episodes[episodeKey]
  const safeDuration = Math.max(0, Number.isFinite(payload.durationSec) ? payload.durationSec : 0)
  const safeTime = Math.max(0, Number.isFinite(payload.timeSec) ? payload.timeSec : 0)
  const autoWatched = safeDuration > 0 && safeTime / safeDuration >= WATCHED_THRESHOLD
  const isWatched =
    payload.isWatched !== undefined
      ? payload.isWatched
      : Boolean(prevEpisode?.isWatched || autoWatched)

  current.episodes[episodeKey] = {
    position: payload.position,
    timeSec: safeTime,
    durationSec: safeDuration,
    isWatched,
    updatedAt: now
  }

  current.lastEpisode = {
    typeId: payload.typeId,
    typeName: payload.typeName,
    sourceId: payload.sourceId,
    sourceName: payload.sourceName,
    position: payload.position,
    name: payload.name,
    timeSec: safeTime,
    durationSec: safeDuration,
    updatedAt: now
  }

  store.releases[releaseKey] = current
  persistStore(store)
  return getReleasePlaybackState(payload.releaseId)
}

export function toggleEpisodeWatched(
  releaseId: number,
  position: number,
  isWatched: boolean
): ReleasePlaybackState {
  const store = loadStore()
  const releaseKey = String(releaseId)
  const episodeKey = String(position)
  const now = Date.now()

  const current: ReleasePlaybackState = store.releases[releaseKey] ?? {
    lastEpisode: null,
    episodes: {}
  }

  const prevEpisode = current.episodes[episodeKey]
  current.episodes[episodeKey] = {
    position,
    timeSec: prevEpisode?.timeSec ?? 0,
    durationSec: prevEpisode?.durationSec ?? 0,
    isWatched,
    updatedAt: now
  }

  store.releases[releaseKey] = current
  persistStore(store)
  return getReleasePlaybackState(releaseId)
}
