export const DEFAULT_ANIXART_BASE_URL = 'https://api-s.anixsekai.com'

export type QueryParamValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryParamValue>

export const ANIXART_ENDPOINTS = {
  configUrls: '/config/urls',
  filterReleases: (page: number): string => `/filter/${page}`,
  searchReleases: (page: number): string => `/search/releases/${page}`,
  release: (id: number): string => `/release/${id}`,
  relatedReleases: (relatedId: number, page: number): string => `/related/${relatedId}/${page}`,
  releaseComments: (releaseId: number, page: number): string =>
    `/release/comment/all/${releaseId}/${page}`,
  releaseVideos: (releaseId: number): string => `/video/release/${releaseId}`,
  episodeTypes: (releaseId: number): string => `/episode/${releaseId}`,
  episodeSources: (releaseId: number, typeId: number): string => `/episode/${releaseId}/${typeId}`,
  episodes: (releaseId: number, typeId: number, sourceId: number): string =>
    `/episode/${releaseId}/${typeId}/${sourceId}`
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
