import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { ReleaseCommentSort } from '@shared/types/release'
import { anixartClient } from '../api/client'
import { executeIpc } from './utils'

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

  ipcMain.handle(IPC_CHANNELS.RELEASE_VIDEOS, (_event, releaseId: number) =>
    executeIpc(() => anixartClient.getReleaseVideos(releaseId))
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
}
