import { readdir, readFile, rm, stat, statfs, writeFile } from 'fs/promises'
import { join } from 'path'
import { app, BrowserWindow, dialog, ipcMain, nativeTheme, session } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { BookmarkListStatus } from '@shared/types/auth'
import type { PlaybackSettings, ReleasePlaybackState } from '@shared/types/player'
import type {
  AppMetaInfo,
  AppSettings,
  CacheStats,
  ExportBookmarksResult,
  ImportBookmarksResult,
  NotificationPreferenceResponse,
  NotificationPrefKey,
  StorageStats,
  UpdateCheckResult
} from '@shared/types/settings'
import { anixartClient } from '../api/client'
import { applyAlternativeConnectionMode } from '../services/connectionManager'
import {
  getAllPlaybackStates,
  mergePlaybackStates,
  updatePlaybackSettings
} from '../services/playbackStore'
import { getAppSettings, updateAppSettings } from '../services/settingsStore'
import { syncAllWindowsThemeOverlay } from '../services/windowTheme'
import { executeIpc } from './utils'

const GITHUB_RELEASES_API = 'https://api.github.com/repos/Jutsu78/anixart-desktop/releases/latest'
const GITHUB_RELEASES_PAGE = 'https://github.com/Jutsu78/anixart-desktop/releases'

const BOOKMARK_STATUSES: readonly BookmarkListStatus[] = [1, 2, 3, 4, 5]

interface BookmarkBackupRelease {
  id: number
  title: string
  status?: BookmarkListStatus
  isFavorite?: boolean
}

interface BookmarkBackupFile {
  version: number
  exportedAt: string
  bookmarks: BookmarkBackupRelease[]
  playbackStates: Record<string, ReleasePlaybackState>
}

async function computeDirectoryBytes(dirPath: string, depth = 0): Promise<number> {
  if (depth > 3) {
    return 0
  }
  let total = 0
  try {
    const entries = await readdir(dirPath, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dirPath, entry.name)
      if (entry.isDirectory()) {
        total += await computeDirectoryBytes(fullPath, depth + 1)
      } else if (entry.isFile()) {
        try {
          const info = await stat(fullPath)
          total += info.size
        } catch {
          continue
        }
      }
    }
  } catch {
    return 0
  }
  return total
}

function compareSemver(a: string, b: string): number {
  const cleanA = a
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const cleanB = b
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const len = Math.max(cleanA.length, cleanB.length)
  for (let i = 0; i < len; i += 1) {
    const diff = (cleanA[i] ?? 0) - (cleanB[i] ?? 0)
    if (diff !== 0) {
      return diff
    }
  }
  return 0
}

function extractPlaybackPatch(partial: Partial<AppSettings>): Partial<PlaybackSettings> {
  const patch: Partial<PlaybackSettings> = {}
  if (partial.playerMode !== undefined) patch.playerMode = partial.playerMode
  if (partial.qualityPriority !== undefined) patch.qualityPriority = partial.qualityPriority
  if (partial.skipMode !== undefined) patch.skipMode = partial.skipMode
  if (partial.customSkipSec !== undefined) patch.customSkipSec = partial.customSkipSec
  if (partial.autoSkipSegments !== undefined) patch.autoSkipSegments = partial.autoSkipSegments
  if (partial.seekStepSec !== undefined) patch.seekStepSec = partial.seekStepSec
  if (partial.autoPlayNext !== undefined) patch.autoPlayNext = partial.autoPlayNext
  if (partial.continueFromLast !== undefined) patch.continueFromLast = partial.continueFromLast
  if (partial.unverifiedSources !== undefined) patch.unverifiedSources = partial.unverifiedSources
  if (partial.kodikQuality !== undefined) patch.kodikQuality = partial.kodikQuality
  if (partial.anime4kPreset !== undefined) patch.anime4kPreset = partial.anime4kPreset
  if (partial.anime4kTier !== undefined) patch.anime4kTier = partial.anime4kTier
  if (partial.videoFilters !== undefined) patch.videoFilters = partial.videoFilters
  return patch
}

export function registerSettingsHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, () => executeIpc(async () => getAppSettings()))

  ipcMain.handle(IPC_CHANNELS.SETTINGS_UPDATE, (_event, partial: Partial<AppSettings>) =>
    executeIpc(async () => {
      const updated = updateAppSettings(partial)

      const playbackPatch = extractPlaybackPatch(partial)
      if (Object.keys(playbackPatch).length > 0) {
        updatePlaybackSettings(playbackPatch)
      }

      if (partial.themeMode !== undefined) {
        nativeTheme.themeSource = updated.themeMode
      }

      if (partial.themeMode !== undefined || partial.amoledBlack !== undefined) {
        syncAllWindowsThemeOverlay(updated)
      }

      if (partial.alternativeConnection !== undefined) {
        await applyAlternativeConnectionMode(updated.alternativeConnection)
      }

      return updated
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_META, () =>
    executeIpc<AppMetaInfo>(async () => ({
      version: app.getVersion(),
      platform: process.platform
    }))
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_NOTIFICATION_PREFS, () =>
    executeIpc<NotificationPreferenceResponse>(() => anixartClient.getNotificationPreferences())
  )

  ipcMain.handle(
    IPC_CHANNELS.SETTINGS_UPDATE_NOTIFICATION_PREFS,
    (_event, key: NotificationPrefKey) =>
      executeIpc<NotificationPreferenceResponse>(async () => {
        await anixartClient.toggleNotificationPreference(key)
        return anixartClient.getNotificationPreferences()
      })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_CACHE_STATS, () =>
    executeIpc<CacheStats>(async () => {
      const settings = getAppSettings()
      const cacheBytes = await session.defaultSession.getCacheSize()
      const appDataBytes = await computeDirectoryBytes(app.getPath('userData'), 1)
      return {
        cacheBytes,
        appDataBytes,
        limitMb: settings.imageCacheLimitMb
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_CLEAR_CACHE, () =>
    executeIpc(async () => {
      await session.defaultSession.clearCache()
      const settings = getAppSettings()
      const cacheBytes = await session.defaultSession.getCacheSize()
      const appDataBytes = await computeDirectoryBytes(app.getPath('userData'), 1)
      return {
        cacheBytes,
        appDataBytes,
        limitMb: settings.imageCacheLimitMb
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_CLEAR_WEB_CACHE, () =>
    executeIpc(async () => {
      await session.defaultSession.clearStorageData({
        storages: [
          'cookies',
          'localstorage',
          'indexdb',
          'shadercache',
          'cachestorage',
          'serviceworkers'
        ]
      })
      await session.defaultSession.clearCache()
      return { ok: true }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_STORAGE_STATS, () =>
    executeIpc<StorageStats>(async () => {
      const settings = getAppSettings()
      const targetDir = settings.downloadDir || app.getPath('downloads')
      const diskSpace = await statfs(targetDir)
        .then((fsInfo) => ({
          freeBytes: Number(fsInfo.bavail) * Number(fsInfo.bsize),
          totalBytes: Number(fsInfo.blocks) * Number(fsInfo.bsize)
        }))
        .catch(() => ({ freeBytes: 0, totalBytes: 0 }))

      const appDownloadsDir = join(targetDir, 'Anixart')
      const downloadsBytes = await computeDirectoryBytes(appDownloadsDir, 0)

      return {
        downloadDir: targetDir,
        freeBytes: diskSpace.freeBytes,
        totalBytes: diskSpace.totalBytes,
        downloadsBytes
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_PICK_DOWNLOAD_DIR, (event) =>
    executeIpc<AppSettings | null>(async () => {
      const parentWindow = BrowserWindow.fromWebContents(event.sender)
      const options: Electron.OpenDialogOptions = {
        title: 'Выберите папку для загрузок',
        defaultPath: getAppSettings().downloadDir || app.getPath('downloads'),
        properties: ['openDirectory', 'createDirectory']
      }
      const picked = parentWindow
        ? await dialog.showOpenDialog(parentWindow, options)
        : await dialog.showOpenDialog(options)

      if (picked.canceled || picked.filePaths.length === 0) {
        return null
      }

      return updateAppSettings({ downloadDir: picked.filePaths[0] })
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_CLEAR_DOWNLOADS, () =>
    executeIpc<{ clearedBytes: number }>(async () => {
      const settings = getAppSettings()
      const targetDir = settings.downloadDir || app.getPath('downloads')
      const appDownloadsDir = join(targetDir, 'Anixart')
      const clearedBytes = await computeDirectoryBytes(appDownloadsDir, 0)
      try {
        await rm(appDownloadsDir, { recursive: true, force: true })
      } catch {
        return { clearedBytes: 0 }
      }
      return { clearedBytes }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_EXPORT_BOOKMARKS, (event) =>
    executeIpc<ExportBookmarksResult | null>(async () => {
      const parentWindow = BrowserWindow.fromWebContents(event.sender)
      const dateStamp = new Date().toISOString().slice(0, 10)
      const saveOptions: Electron.SaveDialogOptions = {
        title: 'Экспорт закладок и прогресса Anixart',
        defaultPath: join(app.getPath('downloads'), `anixart-backup-${dateStamp}.json`),
        filters: [{ name: 'JSON', extensions: ['json'] }]
      }
      const picked = parentWindow
        ? await dialog.showSaveDialog(parentWindow, saveOptions)
        : await dialog.showSaveDialog(saveOptions)

      if (picked.canceled || !picked.filePath) {
        return null
      }

      const byId = new Map<number, BookmarkBackupRelease>()
      const hasToken = Boolean(anixartClient.getToken())

      if (hasToken) {
        for (const status of BOOKMARK_STATUSES) {
          for (let page = 0; page < 10; page += 1) {
            try {
              const res = await anixartClient.getProfileList(status, page, 1)
              for (const rel of res.content) {
                const existing = byId.get(rel.id)
                byId.set(rel.id, {
                  id: rel.id,
                  title: rel.title_ru?.trim() || rel.title_original?.trim() || `Релиз #${rel.id}`,
                  status,
                  isFavorite: existing?.isFavorite ?? rel.is_favorite
                })
              }
              if (res.content.length < 25) {
                break
              }
            } catch {
              break
            }
          }
        }

        for (let page = 0; page < 10; page += 1) {
          try {
            const favRes = await anixartClient.getFavorites(page, 1)
            for (const rel of favRes.content) {
              const existing = byId.get(rel.id)
              byId.set(rel.id, {
                id: rel.id,
                title:
                  existing?.title ||
                  rel.title_ru?.trim() ||
                  rel.title_original?.trim() ||
                  `Релиз #${rel.id}`,
                status: existing?.status,
                isFavorite: true
              })
            }
            if (favRes.content.length < 25) {
              break
            }
          } catch {
            break
          }
        }
      }

      const playbackStates = getAllPlaybackStates()
      const backup: BookmarkBackupFile = {
        version: 1,
        exportedAt: new Date().toISOString(),
        bookmarks: [...byId.values()],
        playbackStates
      }

      await writeFile(picked.filePath, JSON.stringify(backup, null, 2), 'utf8')
      return {
        filePath: picked.filePath,
        exportedReleases: backup.bookmarks.length,
        exportedLocalStates: Object.keys(playbackStates).length
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_IMPORT_BOOKMARKS, (event) =>
    executeIpc<ImportBookmarksResult | null>(async () => {
      const parentWindow = BrowserWindow.fromWebContents(event.sender)
      const openOptions: Electron.OpenDialogOptions = {
        title: 'Импорт резервной копии Anixart',
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }]
      }
      const picked = parentWindow
        ? await dialog.showOpenDialog(parentWindow, openOptions)
        : await dialog.showOpenDialog(openOptions)

      if (picked.canceled || picked.filePaths.length === 0) {
        return null
      }

      const filePath = picked.filePaths[0]
      const raw = await readFile(filePath, 'utf8')
      const parsed = JSON.parse(raw) as Partial<BookmarkBackupFile>

      const importedLocalStates = parsed.playbackStates
        ? mergePlaybackStates(parsed.playbackStates)
        : 0

      let syncedBookmarks = 0
      const hasToken = Boolean(anixartClient.getToken())
      if (hasToken && Array.isArray(parsed.bookmarks)) {
        for (const item of parsed.bookmarks.slice(0, 300)) {
          if (!item || typeof item.id !== 'number') {
            continue
          }
          try {
            if (item.status && item.status >= 1 && item.status <= 5) {
              await anixartClient.addToProfileList(item.status, item.id)
              syncedBookmarks += 1
            }
            if (item.isFavorite) {
              await anixartClient.addFavorite(item.id)
            }
          } catch {
            continue
          }
        }
      }

      return {
        filePath,
        importedLocalStates,
        syncedBookmarks
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.SETTINGS_CHECK_UPDATES, () =>
    executeIpc<UpdateCheckResult>(async () => {
      const currentVersion = app.getVersion()
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 10000)

      try {
        const res = await fetch(GITHUB_RELEASES_API, {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': `anixart-desktop/${currentVersion}`
          },
          signal: controller.signal
        })

        if (res.status === 404) {
          return {
            currentVersion,
            latestVersion: null,
            hasUpdate: false,
            releaseUrl: GITHUB_RELEASES_PAGE,
            error: 'Опубликованных релизов пока нет или репозиторий недоступен'
          }
        }

        if (!res.ok) {
          return {
            currentVersion,
            latestVersion: null,
            hasUpdate: false,
            releaseUrl: GITHUB_RELEASES_PAGE,
            error: `GitHub вернул HTTP ${res.status}`
          }
        }

        const data = (await res.json()) as { tag_name?: string; html_url?: string }
        const latestTag = data.tag_name?.trim() || null
        const latestVersion = latestTag ? latestTag.replace(/^v/i, '') : null
        const hasUpdate = latestVersion ? compareSemver(latestVersion, currentVersion) > 0 : false

        return {
          currentVersion,
          latestVersion,
          hasUpdate,
          releaseUrl: data.html_url || GITHUB_RELEASES_PAGE
        }
      } catch {
        return {
          currentVersion,
          latestVersion: null,
          hasUpdate: false,
          releaseUrl: GITHUB_RELEASES_PAGE,
          error: 'Не удалось связаться с GitHub Releases'
        }
      } finally {
        clearTimeout(timer)
      }
    })
  )
}
