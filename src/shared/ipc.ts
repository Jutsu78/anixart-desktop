import type {
  AnixartConfigUrlsResponse,
  AnixartPageableResponse,
  AnixartResponse,
  IpcResult
} from './types/api'
import type {
  AuthSessionState,
  BookmarkListStatus,
  BookmarkSort,
  CollectionItem
} from './types/auth'
import type {
  EpisodeSourcesResponse,
  EpisodesResponse,
  EpisodeTypesResponse
} from './types/episode'
import type {
  PlaybackSettings,
  ReleasePlaybackState,
  SaveProgressPayload,
  VideoExtractResult
} from './types/player'
import type {
  Release,
  ReleaseComment,
  ReleaseCommentSort,
  ReleaseDetailsResponse,
  ReleaseFilterRequest,
  ReleaseVideosResponse
} from './types/release'

export const IPC_CHANNELS = {
  AUTH_GET_SESSION: 'auth:getSession',
  AUTH_SIGN_IN: 'auth:signIn',
  AUTH_SIGN_IN_WITH_TOKEN: 'auth:signInWithToken',
  AUTH_SIGN_OUT: 'auth:signOut',
  BOOKMARKS_GET_LIST: 'bookmarks:getList',
  BOOKMARKS_GET_FAVORITES: 'bookmarks:getFavorites',
  BOOKMARKS_GET_HISTORY: 'bookmarks:getHistory',
  BOOKMARKS_GET_FAVORITE_COLLECTIONS: 'bookmarks:getFavoriteCollections',
  BOOKMARKS_REMOVE_FROM_HISTORY: 'bookmarks:removeFromHistory',
  CATALOG_FILTER: 'catalog:filter',
  CATALOG_SEARCH: 'catalog:search',
  RELEASE_GET: 'release:get',
  RELEASE_RELATED: 'release:related',
  RELEASE_COMMENTS: 'release:comments',
  RELEASE_VIDEOS: 'release:videos',
  RELEASE_SET_LIST_STATUS: 'release:setListStatus',
  RELEASE_TOGGLE_FAVORITE: 'release:toggleFavorite',
  RELEASE_SET_VOTE: 'release:setVote',
  RELEASE_DELETE_VOTE: 'release:deleteVote',
  EPISODE_TYPES: 'episode:types',
  EPISODE_SOURCES: 'episode:sources',
  EPISODE_LIST: 'episode:list',
  EPISODE_SET_WATCHED: 'episode:setWatched',
  CONFIG_URLS: 'config:urls',
  PLAYER_EXTRACT: 'player:extract',
  PLAYBACK_GET_RELEASE_STATE: 'playback:getReleaseState',
  PLAYBACK_SAVE_PROGRESS: 'playback:saveProgress',
  PLAYBACK_TOGGLE_WATCHED: 'playback:toggleWatched',
  PLAYBACK_GET_SETTINGS: 'playback:getSettings',
  PLAYBACK_UPDATE_SETTINGS: 'playback:updateSettings'
} as const

export interface AnixartApi {
  getSession: () => Promise<IpcResult<AuthSessionState>>
  signIn: (login: string, password: string) => Promise<IpcResult<AuthSessionState>>
  signInWithToken: (token: string, profileId?: number) => Promise<IpcResult<AuthSessionState>>
  signOut: () => Promise<IpcResult<AuthSessionState>>
  getBookmarkList: (
    status: BookmarkListStatus,
    page: number,
    sort?: BookmarkSort
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getFavorites: (
    page: number,
    sort?: BookmarkSort
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getHistory: (page: number) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getFavoriteCollections: (
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  removeFromHistory: (releaseId: number) => Promise<IpcResult<AnixartResponse>>
  filterReleases: (
    page: number,
    filter?: ReleaseFilterRequest
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  searchReleases: (
    page: number,
    query: string,
    searchBy?: number
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getRelease: (id: number) => Promise<IpcResult<ReleaseDetailsResponse>>
  getRelatedReleases: (
    relatedId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getReleaseComments: (
    releaseId: number,
    page: number,
    sort?: ReleaseCommentSort
  ) => Promise<IpcResult<AnixartPageableResponse<ReleaseComment>>>
  getReleaseVideos: (releaseId: number) => Promise<IpcResult<ReleaseVideosResponse>>
  setReleaseListStatus: (
    releaseId: number,
    status: 0 | BookmarkListStatus,
    previousStatus?: number | null
  ) => Promise<IpcResult<AnixartResponse>>
  toggleReleaseFavorite: (
    releaseId: number,
    isFavorite: boolean
  ) => Promise<IpcResult<AnixartResponse>>
  setReleaseVote: (releaseId: number, vote: number) => Promise<IpcResult<AnixartResponse>>
  deleteReleaseVote: (releaseId: number) => Promise<IpcResult<AnixartResponse>>
  getEpisodeTypes: (releaseId: number) => Promise<IpcResult<EpisodeTypesResponse>>
  getEpisodeSources: (
    releaseId: number,
    typeId: number
  ) => Promise<IpcResult<EpisodeSourcesResponse>>
  getEpisodes: (
    releaseId: number,
    typeId: number,
    sourceId: number,
    sort?: number
  ) => Promise<IpcResult<EpisodesResponse>>
  setEpisodeWatched: (
    releaseId: number,
    sourceId: number,
    position: number,
    isWatched: boolean,
    addToHistory?: boolean
  ) => Promise<IpcResult<AnixartResponse>>
  getConfigUrls: () => Promise<IpcResult<AnixartConfigUrlsResponse>>
  extractEpisodeStreams: (
    url: string,
    sourceName?: string
  ) => Promise<IpcResult<VideoExtractResult>>
  getReleasePlaybackState: (releaseId: number) => Promise<IpcResult<ReleasePlaybackState>>
  saveEpisodeProgress: (payload: SaveProgressPayload) => Promise<IpcResult<ReleasePlaybackState>>
  toggleEpisodeWatched: (
    releaseId: number,
    position: number,
    isWatched: boolean
  ) => Promise<IpcResult<ReleasePlaybackState>>
  getPlaybackSettings: () => Promise<IpcResult<PlaybackSettings>>
  updatePlaybackSettings: (
    partialSettings: Partial<PlaybackSettings>
  ) => Promise<IpcResult<PlaybackSettings>>
}
