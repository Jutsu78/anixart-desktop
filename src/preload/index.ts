import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IPC_CHANNELS, type AnixartApi } from '@shared/ipc'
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
  getConfigUrls: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_URLS)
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
