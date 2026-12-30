import { app, shell, BrowserWindow, nativeTheme } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { IPC_CHANNELS } from '@shared/ipc'
import icon from '../../resources/icon.png?asset'
import { anixartClient } from './api/client'
import { registerIpcHandlers } from './ipc/register'
import { loadAuthSession } from './services/authStore'
import { applyAlternativeConnectionMode } from './services/connectionManager'
import { getAppSettings } from './services/settingsStore'
import { initAutoUpdater, scheduleStartupUpdateCheck } from './services/updaterService'
import { isAdBlockedUrl, isEmbedHost, setupNetworkInterceptors } from './services/videoNetwork'
import {
  loadWindowState,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  trackWindowState
} from './services/windowStateStore'
import {
  applyWindowThemeOverlay,
  resolveWindowThemeColors,
  setWindowPlayerOverlayMode,
  syncAllWindowsThemeOverlay,
  TITLE_BAR_HEIGHT
} from './services/windowTheme'

function isEmbedReferrer(rawUrl: string | undefined): boolean {
  if (!rawUrl) {
    return false
  }
  try {
    const parsed = new URL(rawUrl)
    return isEmbedHost(parsed.hostname)
  } catch {
    return false
  }
}

function resolveWindowIcon(): string {
  const fileName = process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  const candidates = [
    join(__dirname, '../../resources', fileName),
    join(__dirname, '../../build', fileName),
    join(process.resourcesPath, 'app.asar.unpacked/resources', fileName),
    join(process.resourcesPath, fileName)
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }
  return icon
}

function createWindow(): void {
  const windowState = loadWindowState()
  const appSettings = getAppSettings()
  const overlayColors = resolveWindowThemeColors(appSettings, false)
  const isWin = process.platform === 'win32'

  const mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: MIN_WINDOW_WIDTH,
    minHeight: MIN_WINDOW_HEIGHT,
    title: 'Anixart',
    backgroundColor: overlayColors.color,
    show: false,
    autoHideMenuBar: true,
    icon: resolveWindowIcon(),
    ...(isWin
      ? {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: {
            color: overlayColors.color,
            symbolColor: overlayColors.symbolColor,
            height: TITLE_BAR_HEIGHT
          }
        }
      : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  trackWindowState(mainWindow, windowState)

  let htmlFullscreen = false
  const emitFullscreen = (): void => {
    if (mainWindow.isDestroyed()) {
      return
    }
    const active = mainWindow.isFullScreen() || htmlFullscreen
    mainWindow.webContents.send(IPC_CHANNELS.WINDOW_FULLSCREEN_CHANGED, active)
  }

  mainWindow.on('enter-full-screen', emitFullscreen)
  mainWindow.on('leave-full-screen', emitFullscreen)
  mainWindow.on('enter-html-full-screen', () => {
    htmlFullscreen = true
    emitFullscreen()
  })
  mainWindow.on('leave-html-full-screen', () => {
    htmlFullscreen = false
    emitFullscreen()
  })

  mainWindow.on('closed', () => {
    setWindowPlayerOverlayMode(null, false)
  })

  mainWindow.on('ready-to-show', () => {
    applyWindowThemeOverlay(mainWindow, getAppSettings())
    if (windowState.isMaximized) {
      mainWindow.maximize()
    }
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    const settings = getAppSettings()
    if (settings.webPlayerAdBlock) {
      if (isAdBlockedUrl(details.url) || isEmbedReferrer(details.referrer?.url)) {
        return { action: 'deny' }
      }
    }

    if (details.url.startsWith('https://') || details.url.startsWith('http://')) {
      void shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  const initialSettings = getAppSettings()
  nativeTheme.themeSource = initialSettings.themeMode
  electronApp.setAppUserModelId('com.anixart.desktop')

  nativeTheme.on('updated', () => {
    syncAllWindowsThemeOverlay()
  })

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const savedSession = loadAuthSession()
  if (savedSession) {
    anixartClient.setToken(savedSession.token)
  }

  void applyAlternativeConnectionMode(initialSettings.alternativeConnection)
  setupNetworkInterceptors()
  initAutoUpdater()
  registerIpcHandlers()
  createWindow()
  scheduleStartupUpdateCheck()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
