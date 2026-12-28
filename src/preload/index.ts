import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IPC_CHANNELS, type AnixartApi } from '@shared/ipc'
import type { PlaybackSettings, SaveProgressPayload } from '@shared/types/player'
import type { ReleaseCommentSort, ReleaseFilterRequest } from '@shared/types/release'

const anixart: AnixartApi = {
  filterReleases: (page: number, filter?: ReleaseFilterRequest) =>
    ipcRenderer.invoke(IPC_CHANNELS.CATALOG_FILTER, page, filter),
  searchReleases: (page: number, query: string, searchBy?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.CATALOG_SEARCH, page, query, searchBy),
  getRelease: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.RELEASE_GET, id),
  getRelatedReleases: (relatedId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_RELATED, relatedId, page),
  getReleaseComments: (releaseId: number, page: number, sort?: ReleaseCommentSort) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_COMMENTS, releaseId, page, sort),
  getReleaseVideos: (releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_VIDEOS, releaseId),
  getEpisodeTypes: (releaseId: number) => ipcRenderer.invoke(IPC_CHANNELS.EPISODE_TYPES, releaseId),
  getEpisodeSources: (releaseId: number, typeId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.EPISODE_SOURCES, releaseId, typeId),
  getEpisodes: (releaseId: number, typeId: number, sourceId: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.EPISODE_LIST, releaseId, typeId, sourceId, sort),
  getConfigUrls: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_URLS),
  extractEpisodeStreams: (url: string, sourceName?: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYER_EXTRACT, url, sourceName),
  getReleasePlaybackState: (releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_GET_RELEASE_STATE, releaseId),
  saveEpisodeProgress: (payload: SaveProgressPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_SAVE_PROGRESS, payload),
  toggleEpisodeWatched: (releaseId: number, position: number, isWatched: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_TOGGLE_WATCHED, releaseId, position, isWatched),
  getPlaybackSettings: () => ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_GET_SETTINGS),
  updatePlaybackSettings: (partialSettings: Partial<PlaybackSettings>) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_UPDATE_SETTINGS, partialSettings)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('anixart', anixart)
  } catch (error) {
    console.error(error)
  }
} else {
  const globalWindow = window as unknown as {
    electron: typeof electronAPI
    anixart: AnixartApi
  }
  globalWindow.electron = electronAPI
  globalWindow.anixart = anixart
}
