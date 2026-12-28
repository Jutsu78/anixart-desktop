import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IPC_CHANNELS, type AnixartApi } from '@shared/ipc'
import type { BookmarkListStatus, BookmarkSort } from '@shared/types/auth'
import type { PlaybackSettings, SaveProgressPayload } from '@shared/types/player'
import type { ReleaseCommentSort, ReleaseFilterRequest } from '@shared/types/release'

const anixart: AnixartApi = {
  getSession: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_SESSION),
  signIn: (login: string, password: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_IN, login, password),
  signInWithToken: (token: string, profileId?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_IN_WITH_TOKEN, token, profileId),
  signOut: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_OUT),
  getBookmarkList: (status: BookmarkListStatus, page: number, sort?: BookmarkSort) =>
    ipcRenderer.invoke(IPC_CHANNELS.BOOKMARKS_GET_LIST, status, page, sort),
  getFavorites: (page: number, sort?: BookmarkSort) =>
    ipcRenderer.invoke(IPC_CHANNELS.BOOKMARKS_GET_FAVORITES, page, sort),
  getHistory: (page: number) => ipcRenderer.invoke(IPC_CHANNELS.BOOKMARKS_GET_HISTORY, page),
  getFavoriteCollections: (page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.BOOKMARKS_GET_FAVORITE_COLLECTIONS, page),
  removeFromHistory: (releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.BOOKMARKS_REMOVE_FROM_HISTORY, releaseId),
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
  setReleaseListStatus: (
    releaseId: number,
    status: 0 | BookmarkListStatus,
    previousStatus?: number | null
  ) => ipcRenderer.invoke(IPC_CHANNELS.RELEASE_SET_LIST_STATUS, releaseId, status, previousStatus),
  toggleReleaseFavorite: (releaseId: number, isFavorite: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_TOGGLE_FAVORITE, releaseId, isFavorite),
  setReleaseVote: (releaseId: number, vote: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_SET_VOTE, releaseId, vote),
  deleteReleaseVote: (releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_DELETE_VOTE, releaseId),
  getEpisodeTypes: (releaseId: number) => ipcRenderer.invoke(IPC_CHANNELS.EPISODE_TYPES, releaseId),
  getEpisodeSources: (releaseId: number, typeId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.EPISODE_SOURCES, releaseId, typeId),
  getEpisodes: (releaseId: number, typeId: number, sourceId: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.EPISODE_LIST, releaseId, typeId, sourceId, sort),
  setEpisodeWatched: (
    releaseId: number,
    sourceId: number,
    position: number,
    isWatched: boolean,
    addToHistory?: boolean
  ) =>
    ipcRenderer.invoke(
      IPC_CHANNELS.EPISODE_SET_WATCHED,
      releaseId,
      sourceId,
      position,
      isWatched,
      addToHistory
    ),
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
