import { BrowserWindow, nativeTheme } from 'electron'
import type { AppSettings } from '@shared/types/settings'
import { getAppSettings } from './settingsStore'

export const TITLE_BAR_HEIGHT = 32

export interface WindowThemeOverlayColors {
  color: string
  symbolColor: string
}

let darkPlayerOverlayActive = false

export function resolveWindowThemeColors(
  appSettings: AppSettings,
  isDarkPlayerActive = false
): WindowThemeOverlayColors {
  if (isDarkPlayerActive) {
    return {
      color: '#0A0A0C',
      symbolColor: '#E4E4E7'
    }
  }

  const isDark =
    appSettings.themeMode === 'dark' ||
    (appSettings.themeMode === 'system' && nativeTheme.shouldUseDarkColors)

  if (!isDark) {
    return {
      color: '#F6F6F8',
      symbolColor: '#18181B'
    }
  }

  if (appSettings.amoledBlack) {
    return {
      color: '#000000',
      symbolColor: '#E4E4E7'
    }
  }

  return {
    color: '#0E0E10',
    symbolColor: '#E4E4E7'
  }
}

export function applyWindowThemeOverlay(
  win: BrowserWindow,
  appSettings: AppSettings,
  isDarkPlayerActive?: boolean
): void {
  if (win.isDestroyed()) {
    return
  }

  const effectivePlayerOverlay =
    isDarkPlayerActive !== undefined ? isDarkPlayerActive : darkPlayerOverlayActive
  const { color, symbolColor } = resolveWindowThemeColors(appSettings, effectivePlayerOverlay)

  win.setBackgroundColor(color)

  if (process.platform === 'win32') {
    try {
      win.setTitleBarOverlay({
        color,
        symbolColor,
        height: TITLE_BAR_HEIGHT
      })
    } catch {
      return
    }
  }
}

export function setWindowPlayerOverlayMode(win: BrowserWindow | null, active: boolean): void {
  darkPlayerOverlayActive = active
  const settings = getAppSettings()
  if (win && !win.isDestroyed()) {
    applyWindowThemeOverlay(win, settings, active)
    return
  }
  for (const candidate of BrowserWindow.getAllWindows()) {
    applyWindowThemeOverlay(candidate, settings, active)
  }
}

export function syncAllWindowsThemeOverlay(appSettings?: AppSettings): void {
  const settings = appSettings ?? getAppSettings()
  for (const win of BrowserWindow.getAllWindows()) {
    applyWindowThemeOverlay(win, settings)
  }
}
