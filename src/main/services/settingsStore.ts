import { app } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import type { VideoFilters } from '@shared/types/player'
import type { AppSettings } from '@shared/types/settings'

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

let cachedSettings: AppSettings | null = null

function getDefaultDownloadDir(): string {
  try {
    return app.getPath('downloads')
  } catch {
    return ''
  }
}

export function createDefaultAppSettings(): AppSettings {
  const defaultDownloadDir = getDefaultDownloadDir()

  return {
    themeMode: 'dark',
    amoledBlack: false,
    appIcon: 'default',
    releaseViewMode: 'list',
    defaultHomeTab: 'anime',
    defaultBookmarksTab: 'favorites',
    showContinueBanner: true,
    profileWatchTimeFormat: 'days_hours',
    compactSidebar: false,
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
    anime4kPreset: 'off',
    anime4kTier: 'light',
    videoFilters: { ...DEFAULT_VIDEO_FILTERS },
    downloadQuality: 'ask',
    downloadDir: defaultDownloadDir,
    imageCacheLimitMb: 5120,
    webPlayerAdBlock: true,
    resourceSaverMode: false,
    alternativeConnection: 'always',
    autoCheckUpdates: false
  }
}

function getSettingsPath(): string {
  return join(app.getPath('userData'), 'app-settings.json')
}

function loadSettingsInternal(): AppSettings {
  if (cachedSettings) {
    return cachedSettings
  }

  const defaults = createDefaultAppSettings()
  const filePath = getSettingsPath()
  try {
    const raw = readFileSync(filePath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    cachedSettings = {
      ...defaults,
      ...parsed,
      videoFilters: normalizeVideoFilters(parsed.videoFilters),
      downloadDir: parsed.downloadDir?.trim() ? parsed.downloadDir : defaults.downloadDir
    }
  } catch {
    cachedSettings = defaults
  }

  return cachedSettings
}

function persistSettings(next: AppSettings): void {
  const filePath = getSettingsPath()
  const tempPath = `${filePath}.tmp`
  const payload = JSON.stringify(next, null, 2)

  mkdirSync(dirname(filePath), { recursive: true })
  try {
    writeFileSync(tempPath, payload, 'utf8')
    renameSync(tempPath, filePath)
  } catch {
    writeFileSync(filePath, payload, 'utf8')
  }
}

export function getAppSettings(): AppSettings {
  const current = loadSettingsInternal()
  return {
    ...current,
    videoFilters: { ...current.videoFilters }
  }
}

export function updateAppSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettingsInternal()
  const next: AppSettings = {
    ...current,
    ...partial,
    videoFilters: partial.videoFilters
      ? normalizeVideoFilters({ ...current.videoFilters, ...partial.videoFilters })
      : { ...current.videoFilters }
  }
  cachedSettings = next
  persistSettings(next)
  return {
    ...next,
    videoFilters: { ...next.videoFilters }
  }
}
