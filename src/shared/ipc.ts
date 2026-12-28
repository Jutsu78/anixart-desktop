import type { AnixartConfigUrlsResponse, AnixartPageableResponse, IpcResult } from './types/api'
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
  CATALOG_FILTER: 'catalog:filter',
  CATALOG_SEARCH: 'catalog:search',
  RELEASE_GET: 'release:get',
  RELEASE_RELATED: 'release:related',
  RELEASE_COMMENTS: 'release:comments',
  RELEASE_VIDEOS: 'release:videos',
  EPISODE_TYPES: 'episode:types',
  EPISODE_SOURCES: 'episode:sources',
  EPISODE_LIST: 'episode:list',
  CONFIG_URLS: 'config:urls',
  PLAYER_EXTRACT: 'player:extract',
  PLAYBACK_GET_RELEASE_STATE: 'playback:getReleaseState',
  PLAYBACK_SAVE_PROGRESS: 'playback:saveProgress',
  PLAYBACK_TOGGLE_WATCHED: 'playback:toggleWatched',
  PLAYBACK_GET_SETTINGS: 'playback:getSettings',
  PLAYBACK_UPDATE_SETTINGS: 'playback:updateSettings'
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
