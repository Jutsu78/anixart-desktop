import { app, type BrowserWindow, screen } from 'electron'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'

export interface WindowState {
  width: number
  height: number
  x?: number
  y?: number
  isMaximized: boolean
}

export const DEFAULT_WINDOW_WIDTH = 1280
export const DEFAULT_WINDOW_HEIGHT = 800
export const MIN_WINDOW_WIDTH = 960
export const MIN_WINDOW_HEIGHT = 640

const MIN_VISIBLE_WIDTH = 100
const MIN_VISIBLE_HEIGHT = 60
const SAVE_DEBOUNCE_MS = 300

function getWindowStatePath(): string {
  return join(app.getPath('userData'), 'window-state.json')
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function clampDimensionsToWorkArea(
  width: number,
  height: number,
  workAreaWidth: number,
  workAreaHeight: number
): { width: number; height: number } {
  const safeMaxW = Math.max(MIN_WINDOW_WIDTH, workAreaWidth)
  const safeMaxH = Math.max(MIN_WINDOW_HEIGHT, workAreaHeight)
  const clampedW = Math.min(Math.max(Math.round(width), MIN_WINDOW_WIDTH), safeMaxW)
  const clampedH = Math.min(Math.max(Math.round(height), MIN_WINDOW_HEIGHT), safeMaxH)
  return {
    width: Math.min(clampedW, workAreaWidth > 0 ? workAreaWidth : clampedW),
    height: Math.min(clampedH, workAreaHeight > 0 ? workAreaHeight : clampedH)
  }
}

function isVisibleOnAnyDisplay(x: number, y: number, width: number, height: number): boolean {
  const displays = screen.getAllDisplays()
  for (const display of displays) {
    const wa = display.workArea
    const overlapW = Math.min(x + width, wa.x + wa.width) - Math.max(x, wa.x)
    const overlapH = Math.min(y + height, wa.y + wa.height) - Math.max(y, wa.y)
    if (overlapW >= MIN_VISIBLE_WIDTH && overlapH >= MIN_VISIBLE_HEIGHT) {
      return true
    }
  }
  return false
}

export function loadWindowState(): WindowState {
  const primary = screen.getPrimaryDisplay()
  const primarySize = primary.workAreaSize

  const fallbackDims = clampDimensionsToWorkArea(
    DEFAULT_WINDOW_WIDTH,
    DEFAULT_WINDOW_HEIGHT,
    primarySize.width,
    primarySize.height
  )
  const fallback: WindowState = {
    width: fallbackDims.width,
    height: fallbackDims.height,
    isMaximized: false
  }

  let parsed: Partial<WindowState>
  try {
    const raw = readFileSync(getWindowStatePath(), 'utf8')
    parsed = JSON.parse(raw) as Partial<WindowState>
  } catch {
    return fallback
  }

  const rawWidth = isFiniteNumber(parsed.width) ? parsed.width : DEFAULT_WINDOW_WIDTH
  const rawHeight = isFiniteNumber(parsed.height) ? parsed.height : DEFAULT_WINDOW_HEIGHT
  const isMaximized = Boolean(parsed.isMaximized)
  const width = Math.max(MIN_WINDOW_WIDTH, Math.round(rawWidth))
  const height = Math.max(MIN_WINDOW_HEIGHT, Math.round(rawHeight))

  if (isFiniteNumber(parsed.x) && isFiniteNumber(parsed.y)) {
    const x = Math.round(parsed.x)
    const y = Math.round(parsed.y)
    if (isVisibleOnAnyDisplay(x, y, width, height)) {
      return {
        width,
        height,
        x,
        y,
        isMaximized
      }
    }
  }

  const fitted = clampDimensionsToWorkArea(width, height, primarySize.width, primarySize.height)
  return {
    width: fitted.width,
    height: fitted.height,
    isMaximized
  }
}

export function saveWindowState(state: WindowState): void {
  const filePath = getWindowStatePath()
  const tempPath = `${filePath}.tmp`
  const payload = JSON.stringify(state, null, 2)

  try {
    mkdirSync(dirname(filePath), { recursive: true })
    try {
      writeFileSync(tempPath, payload, 'utf8')
      renameSync(tempPath, filePath)
    } catch {
      writeFileSync(filePath, payload, 'utf8')
    }
  } catch {
    return
  }
}

export function trackWindowState(win: BrowserWindow, initialState: WindowState): void {
  let saveTimer: NodeJS.Timeout | null = null
  let lastNormalBounds: { width: number; height: number; x?: number; y?: number } = {
    width: initialState.width,
    height: initialState.height,
    x: initialState.x,
    y: initialState.y
  }
  let lastMaximized = initialState.isMaximized

  const clearTimer = (): void => {
    if (saveTimer !== null) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
  }

  const captureNormalBounds = (): void => {
    if (win.isDestroyed() || win.isMinimized() || win.isMaximized() || win.isFullScreen()) {
      return
    }
    const bounds = win.getNormalBounds()
    if (
      bounds.width >= MIN_WINDOW_WIDTH &&
      bounds.height >= MIN_WINDOW_HEIGHT &&
      bounds.x > -30000 &&
      bounds.y > -30000
    ) {
      lastNormalBounds = {
        width: bounds.width,
        height: bounds.height,
        x: bounds.x,
        y: bounds.y
      }
    }
  }

  const persistNow = (maximizedOverride?: boolean): void => {
    clearTimer()
    const isMaximized =
      maximizedOverride !== undefined
        ? maximizedOverride
        : !win.isDestroyed() && !win.isFullScreen()
          ? win.isMaximized()
          : lastMaximized
    lastMaximized = isMaximized

    const nextState: WindowState = {
      width: lastNormalBounds.width,
      height: lastNormalBounds.height,
      isMaximized
    }
    if (lastNormalBounds.x !== undefined && lastNormalBounds.y !== undefined) {
      nextState.x = lastNormalBounds.x
      nextState.y = lastNormalBounds.y
    }
    saveWindowState(nextState)
  }

  const scheduleSave = (): void => {
    captureNormalBounds()
    clearTimer()
    saveTimer = setTimeout(() => {
      saveTimer = null
      persistNow()
    }, SAVE_DEBOUNCE_MS)
  }

  win.on('resize', scheduleSave)
  win.on('move', scheduleSave)

  win.on('maximize', () => {
    persistNow(true)
  })

  win.on('unmaximize', () => {
    captureNormalBounds()
    persistNow(false)
  })

  win.on('close', () => {
    captureNormalBounds()
    persistNow()
  })
}
