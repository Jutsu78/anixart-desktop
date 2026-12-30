import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import {
  checkForUpdates,
  getUpdaterState,
  installUpdateAndRestart
} from '../services/updaterService'
import { executeIpc } from './utils'

export function registerUpdaterHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.UPDATER_GET_STATE, () => executeIpc(async () => getUpdaterState()))

  ipcMain.handle(IPC_CHANNELS.UPDATER_CHECK, () => executeIpc(() => checkForUpdates()))

  ipcMain.handle(IPC_CHANNELS.UPDATER_INSTALL_AND_RESTART, () =>
    executeIpc(async () => installUpdateAndRestart())
  )
}
