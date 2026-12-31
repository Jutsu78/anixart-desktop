export const DEFAULT_ANIXART_BASE_URL = 'https://api-s.anixsekai.com'
export const PRIMARY_ANIXART_BASE_URL = 'https://api.anixsekai.com'
export const MIRROR_ANIXART_BASE_URL = 'https://api-s.anixsekai.com'

export type QueryParamValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryParamValue>

export const ANIXART_ENDPOINTS = {
  configUrls: '/config/urls',
  signIn: '/auth/signIn',
  signUp: '/auth/signUp',
  verify: '/auth/verify',
  resend: '/auth/resend',
  restore: '/auth/restore',
  restoreVerify: '/auth/restore/verify',
  restoreResend: '/auth/restore/resend',
  profile: (id: number): string => `/profile/${id}`,
  profileLoginHistory: (id: number, page: number): string =>
    `/profile/login/history/all/${id}/${page}`,
  profileFriends: (id: number, page: number): string => `/profile/friend/all/${id}/${page}`,
  profileVotedReleases: (profileId: number, page: number): string =>
    `/profile/vote/release/voted/${profileId}/${page}`,
  profileCollections: (profileId: number, page: number): string =>
    `/collection/all/profile/${profileId}/${page}`,
  profileComments: (profileId: number, page: number): string =>
    `/release/comment/all/profile/${profileId}/${page}`,
  profileVideos: (profileId: number, page: number): string => `/video/profile/${profileId}/${page}`,
  profileBadgeList: (profileId: number): string => `/profile/${profileId}/badge/list`,
  profileBadgeCategory: (profileId: number, categoryId: number, page: number): string =>
    `/profile/${profileId}/badge/list/${categoryId}/${page}`,
  profileBadgeEdit: (badgeId: number): string => `/profile/preference/badge/edit/${badgeId}`,
  profileBadgeRemove: '/profile/preference/badge/remove',
  profilePreferenceMy: '/profile/preference/my',
  notificationPreferenceMy: '/profile/preference/notification/my',
  notificationEpisodeEdit: '/profile/preference/notification/episode/edit',
  notificationFirstEpisodeEdit: '/profile/preference/notification/episode/first/edit',
  notificationRelatedReleaseEdit: '/profile/preference/notification/related/release/edit',
  notificationCommentEdit: '/profile/preference/notification/comment/edit',
  notificationArticleEdit: '/profile/preference/notification/article/edit',
  notificationMyArticleCommentEdit: '/profile/preference/notification/my/article/comment/edit',
  notificationMyCollectionCommentEdit:
    '/profile/preference/notification/my/collection/comment/edit',
  notificationReportProcessEdit: '/profile/preference/notification/report/process/edit',
  profileStatusEdit: '/profile/preference/status/edit',
  profileSocialMy: '/profile/preference/social',
  profileSocialByProfile: (id: number): string => `/profile/social/${id}`,
  profileSocialEdit: '/profile/preference/social/edit',
  profilePrivacyStatsEdit: '/profile/preference/privacy/stats/edit',
  profilePrivacyCountsEdit: '/profile/preference/privacy/counts/edit',
  profilePrivacySocialEdit: '/profile/preference/privacy/social/edit',
  profilePrivacyFriendRequestsEdit: '/profile/preference/privacy/friendRequests/edit',
  profileBlocklist: (page: number): string => `/profile/blocklist/all/${page}`,
  profileBlocklistAdd: (id: number): string => `/profile/blocklist/add/${id}`,
  profileBlocklistRemove: (id: number): string => `/profile/blocklist/remove/${id}`,
  profilePasswordChange: '/profile/preference/password/change',
  profileLoginInfo: '/profile/preference/login/info',
  profileLoginChange: '/profile/preference/login/change',
  profileAvatarEdit: '/profile/preference/avatar/edit',
  profileAvatarDelete: '/profile/preference/avatar/delete',
  profileBlog: (profileId: number): string => `/channel/blog/${profileId}`,
  channelArticles: (channelId: number, page: number): string =>
    `/channel/${channelId}/article/all/${page}`,
  profileListMy: (status: number, page: number): string => `/profile/list/all/${status}/${page}`,
  profileListByProfile: (profileId: number, status: number, page: number): string =>
    `/profile/list/all/${profileId}/${status}/${page}`,
  profileListAdd: (status: number, releaseId: number): string =>
    `/profile/list/add/${status}/${releaseId}`,
  profileListDelete: (status: number, releaseId: number): string =>
    `/profile/list/delete/${status}/${releaseId}`,
  favoriteAll: (page: number): string => `/favorite/all/${page}`,
  favoriteAdd: (releaseId: number): string => `/favorite/add/${releaseId}`,
  favoriteDelete: (releaseId: number): string => `/favorite/delete/${releaseId}`,
  historyAll: (page: number): string => `/history/${page}`,
  historyAdd: (releaseId: number, sourceId: number, position: number): string =>
    `/history/add/${releaseId}/${sourceId}/${position}`,
  historyDelete: (releaseId: number): string => `/history/delete/${releaseId}`,
  favoriteCollections: (page: number): string => `/collectionFavorite/all/${page}`,
  filterReleases: (page: number): string => `/filter/${page}`,
  searchReleases: (page: number): string => `/search/releases/${page}`,
  discoverHub: '/discover/hub',
  discoverWatching: (page: number): string => `/discover/watching/${page}`,
  discoverRecommendations: (page: number): string => `/discover/recommendations/${page}`,
  schedule: '/schedule',
  releaseRandom: '/release/random',
  collectionHub: '/collection/hub',
  collectionsAll: (page: number): string => `/collection/all/${page}`,
  searchCollections: (page: number): string => `/search/collections/${page}`,
  collectionDetails: (id: number): string => `/collection/${id}`,
  collectionReleases: (id: number, page: number): string => `/collection/${id}/releases/${page}`,
  collectionFavoriteAdd: (id: number): string => `/collectionFavorite/add/${id}`,
  collectionFavoriteDelete: (id: number): string => `/collectionFavorite/delete/${id}`,
  collectionMyCreate: '/collectionMy/create',
  collectionAllForRelease: (releaseId: number, page: number): string =>
    `/collection/all/release/${releaseId}/${page}`,
  collectionMyForRelease: (releaseId: number, page: number): string =>
    `/collectionMy/all/release/${releaseId}/${page}`,
  collectionMyReleaseAdd: (collectionId: number): string =>
    `/collectionMy/release/add/${collectionId}`,
  collectionMyReleaseRemove: (collectionId: number): string =>
    `/collectionMy/release/remove/${collectionId}`,
  release: (id: number): string => `/release/${id}`,
  releaseVoteAdd: (releaseId: number, vote: number): string =>
    `/release/vote/add/${releaseId}/${vote}`,
  releaseVoteDelete: (releaseId: number): string => `/release/vote/delete/${releaseId}`,
  relatedReleases: (relatedId: number, page: number): string => `/related/${relatedId}/${page}`,
  releaseComments: (releaseId: number, page: number): string =>
    `/release/comment/all/${releaseId}/${page}`,
  releaseCommentAdd: (releaseId: number): string => `/release/comment/add/${releaseId}`,
  releaseVideos: (releaseId: number): string => `/video/release/${releaseId}`,
  episodeTypes: (releaseId: number): string => `/episode/${releaseId}`,
  episodeSources: (releaseId: number, typeId: number): string => `/episode/${releaseId}/${typeId}`,
  episodes: (releaseId: number, typeId: number, sourceId: number): string =>
    `/episode/${releaseId}/${typeId}/${sourceId}`,
  episodeWatch: (releaseId: number, sourceId: number, position: number): string =>
    `/episode/watch/${releaseId}/${sourceId}/${position}`,
  episodeUnwatch: (releaseId: number, sourceId: number, position: number): string =>
    `/episode/unwatch/${releaseId}/${sourceId}/${position}`
} as const

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function buildEndpointUrl(baseUrl: string, path: string, query?: QueryParams): string {
  const normalizedBase = normalizeBaseUrl(baseUrl)
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${normalizedBase}${normalizedPath}`)

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value))
      }
    }
  }

  return url.toString()
}
