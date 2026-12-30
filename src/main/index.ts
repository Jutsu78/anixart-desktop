import { app, shell, BrowserWindow, nativeTheme } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { anixartClient } from './api/client'
import { registerIpcHandlers } from './ipc/register'
import { loadAuthSession } from './services/authStore'
import { applyAlternativeConnectionMode } from './services/connectionManager'
import { getAppSettings } from './services/settingsStore'
import { isAdBlockedUrl, isEmbedHost, setupNetworkInterceptors } from './services/videoNetwork'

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

function resolveWindowBg(): string {
  const settings = getAppSettings()
  if (settings.themeMode === 'light') {
    return '#F6F6F8'
  }
  if (settings.amoledBlack) {
    return '#000000'
  }
  return '#0E0E10'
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
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: 'Anixart',
    backgroundColor: resolveWindowBg(),
    show: false,
    autoHideMenuBar: true,
    icon: resolveWindowIcon(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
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

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const savedSession = loadAuthSession()
  if (savedSession) {
    anixartClient.setToken(savedSession.token)
  }

  void applyAlternativeConnectionMode(initialSettings.alternativeConnection)
  setupNetworkInterceptors()
  registerIpcHandlers()
  createWindow()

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
