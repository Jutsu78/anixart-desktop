import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { ReleaseFilterRequest } from '@shared/types/release'
import { anixartClient } from '../api/client'
import { executeIpc } from './utils'

export function registerCatalogHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.CATALOG_FILTER,
    (_event, page: number, filter: ReleaseFilterRequest = {}) =>
      executeIpc(() => anixartClient.getFilterReleases(page, filter))
  )

  ipcMain.handle(IPC_CHANNELS.CATALOG_SEARCH, (_event, page: number, query: string, searchBy = 0) =>
    executeIpc(() => anixartClient.searchReleases(page, { query, searchBy }))
  )

  ipcMain.handle(IPC_CHANNELS.CONFIG_URLS, () => executeIpc(() => anixartClient.getConfigUrls()))
}
