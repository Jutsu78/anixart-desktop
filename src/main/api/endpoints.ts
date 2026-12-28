export const DEFAULT_ANIXART_BASE_URL = 'https://api-s.anixsekai.com'

export type QueryParamValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryParamValue>

export const ANIXART_ENDPOINTS = {
  configUrls: '/config/urls',
  signIn: '/auth/signIn',
  profile: (id: number): string => `/profile/${id}`,
  profilePreferenceMy: '/profile/preference/my',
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
  release: (id: number): string => `/release/${id}`,
  releaseVoteAdd: (releaseId: number, vote: number): string =>
    `/release/vote/add/${releaseId}/${vote}`,
  releaseVoteDelete: (releaseId: number): string => `/release/vote/delete/${releaseId}`,
  relatedReleases: (relatedId: number, page: number): string => `/related/${relatedId}/${page}`,
  releaseComments: (releaseId: number, page: number): string =>
    `/release/comment/all/${releaseId}/${page}`,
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
