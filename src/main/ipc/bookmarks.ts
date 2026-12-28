import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { BookmarkListStatus, BookmarkSort } from '@shared/types/auth'
import { anixartClient } from '../api/client'
import { executeIpc } from './utils'

export function registerBookmarksHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.BOOKMARKS_GET_LIST,
    (_event, status: BookmarkListStatus, page: number, sort: BookmarkSort = 1) =>
      executeIpc(() => anixartClient.getProfileList(status, page, sort))
  )

  ipcMain.handle(
    IPC_CHANNELS.BOOKMARKS_GET_FAVORITES,
    (_event, page: number, sort: BookmarkSort = 1) =>
      executeIpc(() => anixartClient.getFavorites(page, sort))
  )

  ipcMain.handle(IPC_CHANNELS.BOOKMARKS_GET_HISTORY, (_event, page: number) =>
    executeIpc(() => anixartClient.getHistory(page))
  )

  ipcMain.handle(IPC_CHANNELS.BOOKMARKS_GET_FAVORITE_COLLECTIONS, (_event, page: number) =>
    executeIpc(() => anixartClient.getFavoriteCollections(page))
  )

  ipcMain.handle(IPC_CHANNELS.BOOKMARKS_REMOVE_FROM_HISTORY, (_event, releaseId: number) =>
    executeIpc(() => anixartClient.removeHistory(releaseId))
  )
}
