import { BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import { setWindowPlayerOverlayMode } from '../services/windowTheme'
import { executeIpc } from './utils'

export function registerWindowHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.WINDOW_SET_PLAYER_OVERLAY_MODE, (event, active: boolean) =>
    executeIpc(async () => {
      const win = BrowserWindow.fromWebContents(event.sender)
      setWindowPlayerOverlayMode(win, Boolean(active))
      return { active: Boolean(active) }
    })
  )

  ipcMain.handle(IPC_CHANNELS.WINDOW_IS_FULLSCREEN, (event) =>
    executeIpc(async () => {
      const win = BrowserWindow.fromWebContents(event.sender)
      return { isFullscreen: Boolean(win?.isFullScreen()) }
    })
  )
}
