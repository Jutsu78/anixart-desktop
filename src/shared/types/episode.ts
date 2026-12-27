import type { AnixartResponse } from './api'
import type { Release } from './release'

export interface EpisodeSegment {
  start: number
  end: number
  title: string
  is_skippable: boolean
  auto_skip: string
}

export interface EpisodeSegments {
  opening?: EpisodeSegment | null
  ending?: EpisodeSegment | null
}

export interface EpisodeType {
  id: number
  name: string
  icon: string | null
  workers: string | null
  is_sub: boolean
  channel_id: number | null
  episodes_count: number
  view_count: number
  pinned: boolean
  quality: number
}

export interface EpisodeSource {
  id: number
  name: string
  type?: EpisodeType | number | null
  episodes_count: number
  quality: number
  is_download_disabled?: boolean
  download_speed_limit?: number
}

export interface Episode {
  releaseId?: number
  sourceId?: number
  position: number
  name: string | null
  url: string
  iframe: boolean
  is_watched: boolean
  is_filler?: boolean
  addedDate?: number
  quality?: number
  playbackPosition?: number
  segments?: EpisodeSegments | null
  source?: EpisodeSource | number | null
  release?: Release | number | null
}

export interface EpisodeTypesResponse extends AnixartResponse {
  types: EpisodeType[]
}

export interface EpisodeSourcesResponse extends AnixartResponse {
  sources: EpisodeSource[]
}

export interface EpisodesResponse extends AnixartResponse {
  episodes: Episode[]
}
