import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { IPC_CHANNELS, type AnixartApi } from '@shared/ipc'
import type {
  BookmarkListStatus,
  BookmarkSort,
  ResendRestorePasswordPayload,
  ResendSignUpPayload,
  RestorePasswordPayload,
  SignUpPayload,
  VerifyRestorePasswordPayload,
  VerifySignUpPayload
} from '@shared/types/auth'
import type { CollectionSort, CreateCollectionPayload } from '@shared/types/discover'
import type { PlaybackSettings, SaveProgressPayload } from '@shared/types/player'
import type { PrivacyField, PrivacyLevel, ProfileSocialEditPayload } from '@shared/types/profile'
import type {
  ReleaseCommentAddPayload,
  ReleaseCommentSort,
  ReleaseFilterRequest
} from '@shared/types/release'
import type { AppSettings, NotificationPrefKey } from '@shared/types/settings'
import type { UpdaterState } from '@shared/types/updater'

const anixart: AnixartApi = {
  getSession: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_SESSION),
  signIn: (login: string, password: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_IN, login, password),
  signInWithToken: (token: string, profileId?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_IN_WITH_TOKEN, token, profileId),
  signOut: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_OUT),
  signUp: (payload: SignUpPayload) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_SIGN_UP, payload),
  verifySignUp: (payload: VerifySignUpPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_VERIFY, payload),
  resendSignUpCode: (payload: ResendSignUpPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_RESEND, payload),
  restorePassword: (payload: RestorePasswordPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_RESTORE, payload),
  verifyRestorePassword: (payload: VerifyRestorePasswordPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_RESTORE_VERIFY, payload),
  resendRestoreCode: (payload: ResendRestorePasswordPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUTH_RESTORE_RESEND, payload),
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
  getDiscoverHub: () => ipcRenderer.invoke(IPC_CHANNELS.DISCOVER_HUB),
  getDiscoverWatching: (page: number) => ipcRenderer.invoke(IPC_CHANNELS.DISCOVER_WATCHING, page),
  getDiscoverRecommendations: (page: number, previousPage?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.DISCOVER_RECOMMENDATIONS, page, previousPage),
  getSchedule: () => ipcRenderer.invoke(IPC_CHANNELS.SCHEDULE_GET),
  getRandomRelease: () => ipcRenderer.invoke(IPC_CHANNELS.RELEASE_RANDOM),
  getCollectionHub: () => ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_HUB),
  getCollections: (page: number, sort?: CollectionSort, previousPage?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_ALL, page, sort, previousPage),
  searchCollections: (page: number, query: string, searchBy?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_SEARCH, page, query, searchBy),
  getCollectionDetails: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_GET, id),
  getCollectionReleases: (id: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_RELEASES, id, page),
  toggleCollectionFavorite: (id: number, isFavorite: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_TOGGLE_FAVORITE, id, isFavorite),
  createCollection: (payload: CreateCollectionPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_CREATE, payload),
  getReleaseCollections: (releaseId: number, page: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_BY_RELEASE, releaseId, page, sort),
  getMyCollectionsForRelease: (releaseId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_MY_BY_RELEASE, releaseId, page),
  addReleaseToMyCollection: (collectionId: number, releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_MY_RELEASE_ADD, collectionId, releaseId),
  removeReleaseFromMyCollection: (collectionId: number, releaseId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.COLLECTION_MY_RELEASE_REMOVE, collectionId, releaseId),
  getRelease: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.RELEASE_GET, id),
  getRelatedReleases: (relatedId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_RELATED, relatedId, page),
  getReleaseComments: (releaseId: number, page: number, sort?: ReleaseCommentSort) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_COMMENTS, releaseId, page, sort),
  addReleaseComment: (releaseId: number, payload: ReleaseCommentAddPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.RELEASE_ADD_COMMENT, releaseId, payload),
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
  getAllPlaybackStates: () => ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_GET_ALL_STATES),
  saveEpisodeProgress: (payload: SaveProgressPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_SAVE_PROGRESS, payload),
  toggleEpisodeWatched: (releaseId: number, position: number, isWatched: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_TOGGLE_WATCHED, releaseId, position, isWatched),
  getPlaybackSettings: () => ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_GET_SETTINGS),
  updatePlaybackSettings: (partialSettings: Partial<PlaybackSettings>) =>
    ipcRenderer.invoke(IPC_CHANNELS.PLAYBACK_UPDATE_SETTINGS, partialSettings),
  getProfile: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_GET, id),
  getProfileLoginHistory: (profileId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_LOGIN_HISTORY, profileId, page),
  getProfileFriends: (profileId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_FRIENDS, profileId, page),
  getProfileVotes: (profileId: number, page: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_VOTES, profileId, page, sort),
  getProfileCollections: (profileId: number, page: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_COLLECTIONS, profileId, page, sort),
  getProfileComments: (profileId: number, page: number, sort?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_COMMENTS, profileId, page, sort),
  getProfileVideos: (profileId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_VIDEOS, profileId, page),
  getProfileBadges: (profileId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BADGES, profileId),
  getProfileBadgeCategory: (profileId: number, categoryId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BADGE_CATEGORY, profileId, categoryId, page),
  selectProfileBadge: (badgeId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BADGE_SELECT, badgeId),
  removeProfileBadge: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BADGE_REMOVE),
  getProfileBlog: (profileId: number) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BLOG, profileId),
  getProfileBlogArticles: (channelId: number, page: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BLOG_ARTICLES, channelId, page),
  getProfilePreferences: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_PREFERENCES),
  getProfileSocials: (profileId?: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_SOCIAL, profileId),
  editProfileStatus: (status: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_EDIT_STATUS, status),
  editProfileSocials: (payload: ProfileSocialEditPayload) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_EDIT_SOCIAL, payload),
  editProfilePrivacy: (field: PrivacyField, permission: PrivacyLevel) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_EDIT_PRIVACY, field, permission),
  getBlocklist: (page: number) => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BLOCKLIST, page),
  removeFromBlocklist: (profileId: number) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_BLOCKLIST_REMOVE, profileId),
  getChangeLoginInfo: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_LOGIN_INFO),
  changeLogin: (newLogin: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_CHANGE_LOGIN, newLogin),
  changePassword: (currentPassword: string, newPassword: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.PROFILE_CHANGE_PASSWORD, currentPassword, newPassword),
  pickAndUploadAvatar: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_PICK_UPLOAD_AVATAR),
  deleteAvatar: () => ipcRenderer.invoke(IPC_CHANNELS.PROFILE_DELETE_AVATAR),
  getAppSettings: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
  updateAppSettings: (partial: Partial<AppSettings>) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, partial),
  getAppMeta: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_META),
  getNotificationPrefs: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_NOTIFICATION_PREFS),
  updateNotificationPref: (key: NotificationPrefKey) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE_NOTIFICATION_PREFS, key),
  getCacheStats: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_CACHE_STATS),
  clearCache: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CLEAR_CACHE),
  clearWebCache: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CLEAR_WEB_CACHE),
  getStorageStats: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_STORAGE_STATS),
  pickDownloadDir: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_PICK_DOWNLOAD_DIR),
  clearDownloads: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CLEAR_DOWNLOADS),
  exportBookmarks: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_EXPORT_BOOKMARKS),
  importBookmarks: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_IMPORT_BOOKMARKS),
  checkUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CHECK_UPDATES),
  setPlayerOverlayMode: (active: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_SET_PLAYER_OVERLAY_MODE, active),
  isWindowFullscreen: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_IS_FULLSCREEN),
  onWindowFullscreenChange: (callback: (isFullscreen: boolean) => void) => {
    const listener = (_event: IpcRendererEvent, isFullscreen: boolean): void => {
      callback(Boolean(isFullscreen))
    }
    ipcRenderer.on(IPC_CHANNELS.WINDOW_FULLSCREEN_CHANGED, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.WINDOW_FULLSCREEN_CHANGED, listener)
    }
  },
  getUpdaterState: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_GET_STATE),
  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_CHECK),
  installUpdateAndRestart: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_INSTALL_AND_RESTART),
  onUpdaterStatusChanged: (callback: (state: UpdaterState) => void) => {
    const listener = (_event: IpcRendererEvent, state: UpdaterState): void => {
      callback(state)
    }
    ipcRenderer.on(IPC_CHANNELS.UPDATER_STATUS_CHANGED, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UPDATER_STATUS_CHANGED, listener)
    }
  }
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
