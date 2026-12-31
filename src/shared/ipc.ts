import type {
  AnixartConfigUrlsResponse,
  AnixartPageableResponse,
  AnixartResponse,
  IpcResult
} from './types/api'
import type {
  AuthCodeStepResult,
  AuthResendResult,
  AuthSessionState,
  BookmarkListStatus,
  BookmarkSort,
  CollectionItem,
  ResendRestorePasswordPayload,
  ResendSignUpPayload,
  RestorePasswordPayload,
  SignUpPayload,
  VerifyRestorePasswordPayload,
  VerifySignUpPayload
} from './types/auth'
import type {
  CollectionDetailsResponse,
  CollectionHubResponse,
  CollectionReleaseActionResponse,
  CollectionSort,
  CreateCollectionPayload,
  CreateCollectionResponse,
  DiscoverHubResponse,
  ScheduleResponse
} from './types/discover'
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
  ChangeLoginInfoResponse,
  ChangeLoginResponse,
  ChangePasswordResponse,
  PrivacyField,
  PrivacyLevel,
  ProfileBadgeCategoryPageResponse,
  ProfileBadgeEditResponse,
  ProfileBadgeSectionsResponse,
  ProfileBlogArticle,
  ProfileBlogResponse,
  ProfileDetails,
  ProfileLoginHistoryItem,
  ProfilePreferenceResponse,
  ProfileResponse,
  ProfileSocialEditPayload,
  ProfileSocialResponse
} from './types/profile'
import type {
  Release,
  ReleaseComment,
  ReleaseCommentAddPayload,
  ReleaseCommentAddResponse,
  ReleaseCommentSort,
  ReleaseDetailsResponse,
  ReleaseFilterRequest,
  ReleaseVideo,
  ReleaseVideosResponse
} from './types/release'
import type {
  AppMetaInfo,
  AppSettings,
  CacheStats,
  ExportBookmarksResult,
  ImportBookmarksResult,
  NotificationPreferenceResponse,
  NotificationPrefKey,
  StorageStats,
  UpdateCheckResult
} from './types/settings'
import type { UpdaterState } from './types/updater'

export const IPC_CHANNELS = {
  AUTH_GET_SESSION: 'auth:getSession',
  AUTH_SIGN_IN: 'auth:signIn',
  AUTH_SIGN_IN_WITH_TOKEN: 'auth:signInWithToken',
  AUTH_SIGN_OUT: 'auth:signOut',
  AUTH_SIGN_UP: 'auth:signUp',
  AUTH_VERIFY: 'auth:verify',
  AUTH_RESEND: 'auth:resend',
  AUTH_RESTORE: 'auth:restore',
  AUTH_RESTORE_VERIFY: 'auth:restoreVerify',
  AUTH_RESTORE_RESEND: 'auth:restoreResend',
  BOOKMARKS_GET_LIST: 'bookmarks:getList',
  BOOKMARKS_GET_FAVORITES: 'bookmarks:getFavorites',
  BOOKMARKS_GET_HISTORY: 'bookmarks:getHistory',
  BOOKMARKS_GET_FAVORITE_COLLECTIONS: 'bookmarks:getFavoriteCollections',
  BOOKMARKS_REMOVE_FROM_HISTORY: 'bookmarks:removeFromHistory',
  CATALOG_FILTER: 'catalog:filter',
  CATALOG_SEARCH: 'catalog:search',
  DISCOVER_HUB: 'discover:hub',
  DISCOVER_WATCHING: 'discover:watching',
  DISCOVER_RECOMMENDATIONS: 'discover:recommendations',
  SCHEDULE_GET: 'schedule:get',
  RELEASE_RANDOM: 'release:random',
  COLLECTION_HUB: 'collection:hub',
  COLLECTION_ALL: 'collection:all',
  COLLECTION_SEARCH: 'collection:search',
  COLLECTION_GET: 'collection:get',
  COLLECTION_RELEASES: 'collection:releases',
  COLLECTION_TOGGLE_FAVORITE: 'collection:toggleFavorite',
  COLLECTION_CREATE: 'collection:create',
  COLLECTION_BY_RELEASE: 'collection:byRelease',
  COLLECTION_MY_BY_RELEASE: 'collection:myByRelease',
  COLLECTION_MY_RELEASE_ADD: 'collection:myReleaseAdd',
  COLLECTION_MY_RELEASE_REMOVE: 'collection:myReleaseRemove',
  RELEASE_GET: 'release:get',
  RELEASE_RELATED: 'release:related',
  RELEASE_COMMENTS: 'release:comments',
  RELEASE_ADD_COMMENT: 'release:addComment',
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
  PLAYBACK_GET_ALL_STATES: 'playback:getAllStates',
  PLAYBACK_SAVE_PROGRESS: 'playback:saveProgress',
  PLAYBACK_TOGGLE_WATCHED: 'playback:toggleWatched',
  PLAYBACK_GET_SETTINGS: 'playback:getSettings',
  PLAYBACK_UPDATE_SETTINGS: 'playback:updateSettings',
  PROFILE_GET: 'profile:get',
  PROFILE_LOGIN_HISTORY: 'profile:loginHistory',
  PROFILE_FRIENDS: 'profile:friends',
  PROFILE_VOTES: 'profile:votes',
  PROFILE_COLLECTIONS: 'profile:collections',
  PROFILE_COMMENTS: 'profile:comments',
  PROFILE_VIDEOS: 'profile:videos',
  PROFILE_BADGES: 'profile:badges',
  PROFILE_BADGE_CATEGORY: 'profile:badgeCategory',
  PROFILE_BADGE_SELECT: 'profile:badgeSelect',
  PROFILE_BADGE_REMOVE: 'profile:badgeRemove',
  PROFILE_BLOG: 'profile:blog',
  PROFILE_BLOG_ARTICLES: 'profile:blogArticles',
  PROFILE_PREFERENCES: 'profile:preferences',
  PROFILE_SOCIAL: 'profile:social',
  PROFILE_EDIT_STATUS: 'profile:editStatus',
  PROFILE_EDIT_SOCIAL: 'profile:editSocial',
  PROFILE_EDIT_PRIVACY: 'profile:editPrivacy',
  PROFILE_BLOCKLIST: 'profile:blocklist',
  PROFILE_BLOCKLIST_REMOVE: 'profile:blocklistRemove',
  PROFILE_LOGIN_INFO: 'profile:loginInfo',
  PROFILE_CHANGE_LOGIN: 'profile:changeLogin',
  PROFILE_CHANGE_PASSWORD: 'profile:changePassword',
  PROFILE_PICK_UPLOAD_AVATAR: 'profile:pickUploadAvatar',
  PROFILE_DELETE_AVATAR: 'profile:deleteAvatar',
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',
  SETTINGS_GET_META: 'settings:getMeta',
  SETTINGS_GET_NOTIFICATION_PREFS: 'settings:getNotificationPrefs',
  SETTINGS_UPDATE_NOTIFICATION_PREFS: 'settings:updateNotificationPrefs',
  SETTINGS_GET_CACHE_STATS: 'settings:getCacheStats',
  SETTINGS_CLEAR_CACHE: 'settings:clearCache',
  SETTINGS_CLEAR_WEB_CACHE: 'settings:clearWebCache',
  SETTINGS_GET_STORAGE_STATS: 'settings:getStorageStats',
  SETTINGS_PICK_DOWNLOAD_DIR: 'settings:pickDownloadDir',
  SETTINGS_CLEAR_DOWNLOADS: 'settings:clearDownloads',
  SETTINGS_EXPORT_BOOKMARKS: 'settings:exportBookmarks',
  SETTINGS_IMPORT_BOOKMARKS: 'settings:importBookmarks',
  SETTINGS_CHECK_UPDATES: 'settings:checkUpdates',
  WINDOW_SET_PLAYER_OVERLAY_MODE: 'window:setPlayerOverlayMode',
  WINDOW_IS_FULLSCREEN: 'window:isFullscreen',
  WINDOW_FULLSCREEN_CHANGED: 'window:fullscreenChanged',
  UPDATER_GET_STATE: 'updater:getState',
  UPDATER_CHECK: 'updater:check',
  UPDATER_INSTALL_AND_RESTART: 'updater:installAndRestart',
  UPDATER_STATUS_CHANGED: 'updater:statusChanged'
} as const

export interface AnixartApi {
  getSession: () => Promise<IpcResult<AuthSessionState>>
  signIn: (login: string, password: string) => Promise<IpcResult<AuthSessionState>>
  signInWithToken: (token: string, profileId?: number) => Promise<IpcResult<AuthSessionState>>
  signOut: () => Promise<IpcResult<AuthSessionState>>
  signUp: (payload: SignUpPayload) => Promise<IpcResult<AuthCodeStepResult>>
  verifySignUp: (payload: VerifySignUpPayload) => Promise<IpcResult<AuthSessionState>>
  resendSignUpCode: (payload: ResendSignUpPayload) => Promise<IpcResult<AuthResendResult>>
  restorePassword: (payload: RestorePasswordPayload) => Promise<IpcResult<AuthCodeStepResult>>
  verifyRestorePassword: (
    payload: VerifyRestorePasswordPayload
  ) => Promise<IpcResult<AuthSessionState>>
  resendRestoreCode: (payload: ResendRestorePasswordPayload) => Promise<IpcResult<AuthResendResult>>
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
  getDiscoverHub: () => Promise<IpcResult<DiscoverHubResponse>>
  getDiscoverWatching: (page: number) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getDiscoverRecommendations: (
    page: number,
    previousPage?: number
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getSchedule: () => Promise<IpcResult<ScheduleResponse>>
  getRandomRelease: () => Promise<IpcResult<ReleaseDetailsResponse>>
  getCollectionHub: () => Promise<IpcResult<CollectionHubResponse>>
  getCollections: (
    page: number,
    sort?: CollectionSort,
    previousPage?: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  searchCollections: (
    page: number,
    query: string,
    searchBy?: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  getCollectionDetails: (id: number) => Promise<IpcResult<CollectionDetailsResponse>>
  getCollectionReleases: (
    id: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  toggleCollectionFavorite: (id: number, isFavorite: boolean) => Promise<IpcResult<AnixartResponse>>
  createCollection: (
    payload: CreateCollectionPayload
  ) => Promise<IpcResult<CreateCollectionResponse>>
  getReleaseCollections: (
    releaseId: number,
    page: number,
    sort?: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  getMyCollectionsForRelease: (
    releaseId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  addReleaseToMyCollection: (
    collectionId: number,
    releaseId: number
  ) => Promise<IpcResult<CollectionReleaseActionResponse>>
  removeReleaseFromMyCollection: (
    collectionId: number,
    releaseId: number
  ) => Promise<IpcResult<CollectionReleaseActionResponse>>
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
  addReleaseComment: (
    releaseId: number,
    payload: ReleaseCommentAddPayload
  ) => Promise<IpcResult<ReleaseCommentAddResponse>>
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
  getAllPlaybackStates: () => Promise<IpcResult<Record<string, ReleasePlaybackState>>>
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
  getProfile: (id: number) => Promise<IpcResult<ProfileResponse>>
  getProfileLoginHistory: (
    profileId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<ProfileLoginHistoryItem>>>
  getProfileFriends: (
    profileId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<ProfileDetails>>>
  getProfileVotes: (
    profileId: number,
    page: number,
    sort?: number
  ) => Promise<IpcResult<AnixartPageableResponse<Release>>>
  getProfileCollections: (
    profileId: number,
    page: number,
    sort?: number
  ) => Promise<IpcResult<AnixartPageableResponse<CollectionItem>>>
  getProfileComments: (
    profileId: number,
    page: number,
    sort?: number
  ) => Promise<IpcResult<AnixartPageableResponse<ReleaseComment>>>
  getProfileVideos: (
    profileId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<ReleaseVideo>>>
  getProfileBadges: (profileId: number) => Promise<IpcResult<ProfileBadgeSectionsResponse>>
  getProfileBadgeCategory: (
    profileId: number,
    categoryId: number,
    page: number
  ) => Promise<IpcResult<ProfileBadgeCategoryPageResponse>>
  selectProfileBadge: (badgeId: number) => Promise<IpcResult<ProfileBadgeEditResponse>>
  removeProfileBadge: () => Promise<IpcResult<AnixartResponse>>
  getProfileBlog: (profileId: number) => Promise<IpcResult<ProfileBlogResponse>>
  getProfileBlogArticles: (
    channelId: number,
    page: number
  ) => Promise<IpcResult<AnixartPageableResponse<ProfileBlogArticle>>>
  getProfilePreferences: () => Promise<IpcResult<ProfilePreferenceResponse>>
  getProfileSocials: (profileId?: number) => Promise<IpcResult<ProfileSocialResponse>>
  editProfileStatus: (status: string) => Promise<IpcResult<ProfilePreferenceResponse>>
  editProfileSocials: (payload: ProfileSocialEditPayload) => Promise<IpcResult<AnixartResponse>>
  editProfilePrivacy: (
    field: PrivacyField,
    permission: PrivacyLevel
  ) => Promise<IpcResult<AnixartResponse>>
  getBlocklist: (page: number) => Promise<IpcResult<AnixartPageableResponse<ProfileDetails>>>
  removeFromBlocklist: (profileId: number) => Promise<IpcResult<AnixartResponse>>
  getChangeLoginInfo: () => Promise<IpcResult<ChangeLoginInfoResponse>>
  changeLogin: (newLogin: string) => Promise<IpcResult<ChangeLoginResponse>>
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<IpcResult<ChangePasswordResponse>>
  pickAndUploadAvatar: () => Promise<IpcResult<ProfilePreferenceResponse | null>>
  deleteAvatar: () => Promise<IpcResult<ProfilePreferenceResponse>>
  getAppSettings: () => Promise<IpcResult<AppSettings>>
  updateAppSettings: (partial: Partial<AppSettings>) => Promise<IpcResult<AppSettings>>
  getAppMeta: () => Promise<IpcResult<AppMetaInfo>>
  getNotificationPrefs: () => Promise<IpcResult<NotificationPreferenceResponse>>
  updateNotificationPref: (
    key: NotificationPrefKey
  ) => Promise<IpcResult<NotificationPreferenceResponse>>
  getCacheStats: () => Promise<IpcResult<CacheStats>>
  clearCache: () => Promise<IpcResult<CacheStats>>
  clearWebCache: () => Promise<IpcResult<{ ok: boolean }>>
  getStorageStats: () => Promise<IpcResult<StorageStats>>
  pickDownloadDir: () => Promise<IpcResult<AppSettings | null>>
  clearDownloads: () => Promise<IpcResult<{ clearedBytes: number }>>
  exportBookmarks: () => Promise<IpcResult<ExportBookmarksResult | null>>
  importBookmarks: () => Promise<IpcResult<ImportBookmarksResult | null>>
  checkUpdates: () => Promise<IpcResult<UpdateCheckResult>>
  setPlayerOverlayMode: (active: boolean) => Promise<IpcResult<{ active: boolean }>>
  isWindowFullscreen: () => Promise<IpcResult<{ isFullscreen: boolean }>>
  onWindowFullscreenChange: (callback: (isFullscreen: boolean) => void) => () => void
  getUpdaterState: () => Promise<IpcResult<UpdaterState>>
  checkForUpdates: () => Promise<IpcResult<UpdaterState>>
  installUpdateAndRestart: () => Promise<IpcResult<{ launched: boolean }>>
  onUpdaterStatusChanged: (callback: (state: UpdaterState) => void) => () => void
}
