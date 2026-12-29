import { app } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import type { AppSettings } from '@shared/types/settings'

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
    downloadQuality: 'ask',
    downloadDir: defaultDownloadDir,
    imageCacheLimitMb: 5120,
    webPlayerAdBlock: true,
    resourceSaverMode: false,
    alternativeConnection: 'always'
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
  return { ...loadSettingsInternal() }
}

export function updateAppSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettingsInternal()
  const next: AppSettings = {
    ...current,
    ...partial
  }
  cachedSettings = next
  persistSettings(next)
  return { ...next }
}
