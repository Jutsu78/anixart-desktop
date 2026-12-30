import { app, BrowserWindow } from 'electron'
import { autoUpdater, type ProgressInfo, type UpdateInfo } from 'electron-updater'
import { IPC_CHANNELS } from '@shared/ipc'
import type { UpdaterState } from '@shared/types/updater'
import { getAppSettings } from './settingsStore'

const GITHUB_OWNER = 'Jutsu78'
const GITHUB_REPO = 'anixart-desktop'
const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`
const STARTUP_CHECK_DELAY_MS = 5000

let initialized = false
let startupTimer: NodeJS.Timeout | null = null

let currentState: UpdaterState = {
  status: 'idle',
  currentVersion: app.getVersion(),
  latestVersion: null,
  releaseNotes: null,
  releaseUrl: GITHUB_RELEASES_PAGE,
  progress: null,
  error: null,
  checkedAt: null
}

function normalizeVersion(raw: string | null | undefined): string | null {
  if (!raw) {
    return null
  }
  const cleaned = raw.trim().replace(/^v/i, '')
  return cleaned.length > 0 ? cleaned : null
}

function compareSemver(a: string, b: string): number {
  const partsA = a
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const partsB = b
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const length = Math.max(partsA.length, partsB.length)
  for (let i = 0; i < length; i += 1) {
    const diff = (partsA[i] ?? 0) - (partsB[i] ?? 0)
    if (diff !== 0) {
      return diff
    }
  }
  return 0
}

function buildReleaseTagUrl(version: string | null | undefined): string {
  const normalized = normalizeVersion(version)
  if (!normalized) {
    return GITHUB_RELEASES_PAGE
  }
  return `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${normalized}`
}

function cleanNotesText(raw: string): string | null {
  const text = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#39;/gi, "'")
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return text.length > 0 ? text : null
}

function formatReleaseNotes(notes: UpdateInfo['releaseNotes']): string | null {
  if (!notes) {
    return null
  }
  if (typeof notes === 'string') {
    return cleanNotesText(notes)
  }
  if (Array.isArray(notes)) {
    const chunks = notes
      .map((entry) => {
        const cleaned = entry.note ? cleanNotesText(entry.note) : null
        if (!cleaned) {
          return null
        }
        return entry.version
          ? `v${normalizeVersion(entry.version) ?? entry.version}\n${cleaned}`
          : cleaned
      })
      .filter((item): item is string => Boolean(item))
    return chunks.length > 0 ? chunks.join('\n\n') : null
  }
  return null
}

function formatUpdaterError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '')
  const lower = raw.toLowerCase()

  if (lower.includes('latest.yml') || lower.includes('blockmap')) {
    return 'В последнем релизе GitHub отсутствует файл метаданных latest.yml.'
  }
  if (
    lower.includes('no published versions') ||
    lower.includes('http status 404') ||
    lower.includes('404')
  ) {
    return 'На GitHub пока нет опубликованных релизов.'
  }
  if (lower.includes('403') || lower.includes('rate limit')) {
    return 'Превышен лимит запросов к GitHub API. Попробуйте позже.'
  }
  if (
    lower.includes('err_internet_disconnected') ||
    lower.includes('enotfound') ||
    lower.includes('err_name_not_resolved') ||
    lower.includes('network')
  ) {
    return 'Нет подключения к интернету или сервер GitHub недоступен.'
  }
  if (lower.includes('etimedout') || lower.includes('timeout') || lower.includes('aborterror')) {
    return 'Превышено время ожидания ответа от сервера обновлений.'
  }
  if (
    lower.includes('econnreset') ||
    lower.includes('econnrefused') ||
    lower.includes('err_connection')
  ) {
    return 'Соединение с сервером обновлений было прервано.'
  }
  if (lower.includes('sha512') || lower.includes('checksum')) {
    return 'Ошибка проверки целостности загруженного файла обновления.'
  }
  if (lower.includes('eperm') || lower.includes('eacces')) {
    return 'Недостаточно прав для сохранения файлов обновления.'
  }
  return 'Не удалось проверить наличие обновлений. Попробуйте позже.'
}

function cloneState(state: UpdaterState): UpdaterState {
  return {
    ...state,
    progress: state.progress ? { ...state.progress } : null
  }
}

function setState(patch: Partial<UpdaterState>): UpdaterState {
  currentState = {
    ...currentState,
    currentVersion: app.getVersion(),
    ...patch
  }
  const snapshot = cloneState(currentState)
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.UPDATER_STATUS_CHANGED, snapshot)
    }
  }
  return snapshot
}

export function getUpdaterState(): UpdaterState {
  return cloneState({
    ...currentState,
    currentVersion: app.getVersion()
  })
}

export function initAutoUpdater(): void {
  if (initialized) {
    return
  }
  initialized = true

  currentState = {
    ...currentState,
    currentVersion: app.getVersion()
  }

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false
  autoUpdater.logger = null

  autoUpdater.on('checking-for-update', () => {
    setState({
      status: 'checking',
      error: null,
      progress: null
    })
  })

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    const latestVersion = normalizeVersion(info.version)
    setState({
      status: 'available',
      latestVersion,
      releaseNotes: formatReleaseNotes(info.releaseNotes),
      releaseUrl: buildReleaseTagUrl(latestVersion),
      progress: {
        percent: 0,
        transferred: 0,
        total: 0,
        bytesPerSecond: 0
      },
      error: null,
      checkedAt: Date.now()
    })
  })

  autoUpdater.on('update-not-available', () => {
    setState({
      status: 'up-to-date',
      latestVersion: null,
      releaseNotes: null,
      releaseUrl: GITHUB_RELEASES_PAGE,
      progress: null,
      error: null,
      checkedAt: Date.now()
    })
  })

  autoUpdater.on('download-progress', (progressInfo: ProgressInfo) => {
    const percent = Math.max(0, Math.min(100, Math.round(progressInfo.percent * 10) / 10))
    setState({
      status: 'downloading',
      progress: {
        percent,
        transferred: Math.max(0, progressInfo.transferred),
        total: Math.max(0, progressInfo.total),
        bytesPerSecond: Math.max(0, progressInfo.bytesPerSecond)
      },
      error: null
    })
  })

  autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
    const latestVersion = normalizeVersion(info.version) ?? currentState.latestVersion
    setState({
      status: 'downloaded',
      latestVersion,
      releaseNotes: formatReleaseNotes(info.releaseNotes) ?? currentState.releaseNotes,
      releaseUrl: buildReleaseTagUrl(latestVersion),
      progress: currentState.progress
        ? {
            ...currentState.progress,
            percent: 100,
            transferred: currentState.progress.total
          }
        : null,
      error: null,
      checkedAt: Date.now()
    })
  })

  autoUpdater.on('error', (error: Error) => {
    setState({
      status: 'error',
      progress: null,
      error: formatUpdaterError(error),
      checkedAt: Date.now()
    })
  })
}

async function checkUpdatesInDevMode(): Promise<UpdaterState> {
  const version = app.getVersion()
  setState({
    status: 'checking',
    error: null,
    progress: null
  })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)

  try {
    const response = await fetch(GITHUB_RELEASES_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `anixart-desktop/${version}`
      },
      signal: controller.signal
    })

    if (response.status === 404) {
      return setState({
        status: 'up-to-date',
        latestVersion: null,
        releaseNotes: null,
        releaseUrl: GITHUB_RELEASES_PAGE,
        progress: null,
        error: null,
        checkedAt: Date.now()
      })
    }

    if (!response.ok) {
      return setState({
        status: 'error',
        progress: null,
        error:
          response.status === 403
            ? 'Превышен лимит запросов к GitHub API. Попробуйте позже.'
            : `Сервер GitHub вернул ошибку HTTP ${response.status}.`,
        checkedAt: Date.now()
      })
    }

    const payload = (await response.json()) as {
      tag_name?: string
      body?: string | null
      html_url?: string
    }
    const latestVersion = normalizeVersion(payload.tag_name)
    const releaseUrl = payload.html_url || buildReleaseTagUrl(latestVersion)
    const hasUpdate = latestVersion ? compareSemver(latestVersion, version) > 0 : false

    if (hasUpdate && latestVersion) {
      return setState({
        status: 'dev-mode',
        latestVersion,
        releaseNotes: payload.body ? cleanNotesText(payload.body) : null,
        releaseUrl,
        progress: null,
        error: null,
        checkedAt: Date.now()
      })
    }

    return setState({
      status: 'up-to-date',
      latestVersion: null,
      releaseNotes: null,
      releaseUrl,
      progress: null,
      error: null,
      checkedAt: Date.now()
    })
  } catch (error) {
    return setState({
      status: 'error',
      progress: null,
      error: formatUpdaterError(error),
      checkedAt: Date.now()
    })
  } finally {
    clearTimeout(timer)
  }
}

export async function checkForUpdates(): Promise<UpdaterState> {
  initAutoUpdater()

  if (
    currentState.status === 'checking' ||
    currentState.status === 'available' ||
    currentState.status === 'downloading' ||
    currentState.status === 'downloaded'
  ) {
    return getUpdaterState()
  }

  if (!app.isPackaged) {
    return checkUpdatesInDevMode()
  }

  setState({
    status: 'checking',
    error: null,
    progress: null
  })

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    if (getUpdaterState().status === 'checking') {
      return setState({
        status: 'error',
        progress: null,
        error: formatUpdaterError(error),
        checkedAt: Date.now()
      })
    }
  }

  return getUpdaterState()
}

export function installUpdateAndRestart(): { launched: boolean } {
  if (currentState.status !== 'downloaded') {
    return { launched: false }
  }
  setImmediate(() => {
    autoUpdater.quitAndInstall(false, true)
  })
  return { launched: true }
}

export function scheduleStartupUpdateCheck(): void {
  if (startupTimer !== null) {
    clearTimeout(startupTimer)
    startupTimer = null
  }
  if (!getAppSettings().autoCheckUpdates) {
    return
  }
  startupTimer = setTimeout(() => {
    startupTimer = null
    if (getAppSettings().autoCheckUpdates && currentState.status === 'idle') {
      void checkForUpdates()
    }
  }, STARTUP_CHECK_DELAY_MS)
}
