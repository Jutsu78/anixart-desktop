import type { AnixartConfigUrlsResponse, AnixartPageableResponse, IpcResult } from './types/api'
import type {
  EpisodeSourcesResponse,
  EpisodesResponse,
  EpisodeTypesResponse
} from './types/episode'
import type { Release, ReleaseDetailsResponse, ReleaseFilterRequest } from './types/release'

export const IPC_CHANNELS = {
  CATALOG_FILTER: 'catalog:filter',
  CATALOG_SEARCH: 'catalog:search',
  RELEASE_GET: 'release:get',
  EPISODE_TYPES: 'episode:types',
  EPISODE_SOURCES: 'episode:sources',
  EPISODE_LIST: 'episode:list',
  CONFIG_URLS: 'config:urls'
} as const

export interface AnixartApi {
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
  getConfigUrls: () => Promise<IpcResult<AnixartConfigUrlsResponse>>
}
