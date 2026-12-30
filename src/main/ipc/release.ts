import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { BookmarkListStatus } from '@shared/types/auth'
import type { ReleaseCommentAddPayload, ReleaseCommentSort } from '@shared/types/release'
import { anixartClient } from '../api/client'
import { executeIpc } from './utils'

function isValidBookmarkStatus(value: number | null | undefined): value is BookmarkListStatus {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

export function registerReleaseHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.RELEASE_GET, (_event, id: number) =>
    executeIpc(() => anixartClient.getRelease(id))
  )

  ipcMain.handle(IPC_CHANNELS.RELEASE_RELATED, (_event, relatedId: number, page: number) =>
    executeIpc(() => anixartClient.getRelatedReleases(relatedId, page))
  )

  ipcMain.handle(
    IPC_CHANNELS.RELEASE_COMMENTS,
    (_event, releaseId: number, page: number, sort: ReleaseCommentSort = 3) =>
      executeIpc(() => anixartClient.getReleaseComments(releaseId, page, sort))
  )

  ipcMain.handle(
    IPC_CHANNELS.RELEASE_ADD_COMMENT,
    (_event, releaseId: number, payload: ReleaseCommentAddPayload) =>
      executeIpc(() => anixartClient.addReleaseComment(releaseId, payload))
  )

  ipcMain.handle(IPC_CHANNELS.RELEASE_VIDEOS, (_event, releaseId: number) =>
    executeIpc(() => anixartClient.getReleaseVideos(releaseId))
  )

  ipcMain.handle(
    IPC_CHANNELS.RELEASE_SET_LIST_STATUS,
    (_event, releaseId: number, status: 0 | BookmarkListStatus, previousStatus?: number | null) =>
      executeIpc(async () => {
        if (status === 0) {
          if (isValidBookmarkStatus(previousStatus)) {
            return anixartClient.removeFromProfileList(previousStatus, releaseId)
          }
          return { code: 0 }
        }
        return anixartClient.addToProfileList(status, releaseId)
      })
  )

  ipcMain.handle(
    IPC_CHANNELS.RELEASE_TOGGLE_FAVORITE,
    (_event, releaseId: number, isFavorite: boolean) =>
      executeIpc(() =>
        isFavorite ? anixartClient.addFavorite(releaseId) : anixartClient.removeFavorite(releaseId)
      )
  )

  ipcMain.handle(IPC_CHANNELS.RELEASE_SET_VOTE, (_event, releaseId: number, vote: number) =>
    executeIpc(() => anixartClient.setReleaseVote(releaseId, vote))
  )

  ipcMain.handle(IPC_CHANNELS.RELEASE_DELETE_VOTE, (_event, releaseId: number) =>
    executeIpc(() => anixartClient.deleteReleaseVote(releaseId))
  )

  ipcMain.handle(IPC_CHANNELS.EPISODE_TYPES, (_event, releaseId: number) =>
    executeIpc(() => anixartClient.getEpisodeTypes(releaseId))
  )

  ipcMain.handle(IPC_CHANNELS.EPISODE_SOURCES, (_event, releaseId: number, typeId: number) =>
    executeIpc(() => anixartClient.getEpisodeSources(releaseId, typeId))
  )

  ipcMain.handle(
    IPC_CHANNELS.EPISODE_LIST,
    (_event, releaseId: number, typeId: number, sourceId: number, sort?: number) =>
      executeIpc(() => anixartClient.getEpisodes(releaseId, typeId, sourceId, sort))
  )

  ipcMain.handle(
    IPC_CHANNELS.EPISODE_SET_WATCHED,
    (
      _event,
      releaseId: number,
      sourceId: number,
      position: number,
      isWatched: boolean,
      addToHistory = false
    ) =>
      executeIpc(async () => {
        const res = isWatched
          ? await anixartClient.markEpisodeWatched(releaseId, sourceId, position)
          : await anixartClient.markEpisodeUnwatched(releaseId, sourceId, position)

        if (isWatched && addToHistory) {
          try {
            await anixartClient.addHistory(releaseId, sourceId, position)
          } catch {
            return res
          }
        }
        return res
      })
  )
}
