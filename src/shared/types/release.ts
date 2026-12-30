import type { AnixartResponse } from './api'
import type { ProfileShort } from './profile'

export interface ReleaseCategory {
  id: number
  name: string
}

export interface ReleaseStatus {
  id: number
  name: string
}

export interface ReleaseRelated {
  id: number
  name: string
  name_ru: string | null
  description: string | null
  image: string | null
  images: string[] | null
  release_count: number
}

export interface ReleaseEpisodeLastUpdate {
  last_episode_update_date: number
  last_episode_update_name: string | null
  last_episode_source_update_id: number
  last_episode_source_update_name: string | null
  last_episode_type_update_id: number
  lastEpisodeTypeUpdateName: string | null
}

export interface ReleaseVideoBanner {
  name: string
  image: string
  value: string
  action_id: number
  is_new: boolean
}

export interface ReleaseComment {
  id: number
  profile: ProfileShort
  message: string
  timestamp: number
  type: number
  vote: number
  parent_comment_id: number | null
  vote_count: number
  likes_count: number
  is_spoiler: boolean
  is_edited: boolean
  is_deleted: boolean
  is_reply: boolean
  reply_count: number
  can_like: boolean
  posted_at_episode?: number | null
  release?: Release | null
}

export type ReleaseCommentSort = 1 | 2 | 3

export interface ReleaseCommentAddPayload {
  message: string
  spoiler?: boolean
  parentCommentId?: number | null
  replyToProfileId?: number | null
}

export interface ReleaseCommentAddResponse extends AnixartResponse {
  comment?: ReleaseComment | null
}

export interface ReleaseVideoCategory {
  id: number
  name: string
}

export interface ReleaseVideoHosting {
  id: number
  name: string
  icon: string | null
}

export interface ReleaseVideo {
  id: number
  title: string | null
  image: string | null
  url: string
  player_url: string | null
  timestamp: number
  category: ReleaseVideoCategory | null
  hosting: ReleaseVideoHosting | null
  is_favorite?: boolean
  favorites_count?: number
}

export interface ReleaseVideoBlock {
  category: ReleaseVideoCategory
  videos: ReleaseVideo[]
}

export interface ReleaseStreamingPlatform {
  id: number
  name: string
  icon: string | null
  url: string
  position: number
}

export interface ReleaseVideosResponse extends AnixartResponse {
  blocks: ReleaseVideoBlock[]
  last_videos: ReleaseVideo[]
  streaming_platforms: ReleaseStreamingPlatform[]
  can_appeal?: boolean
}

export interface Release {
  id: number
  title_ru: string | null
  title_original: string | null
  title_alt: string | null
  poster: string | null
  image: string | null
  description: string | null
  note: string | null
  genres: string | null
  year: string | null
  country: string | null
  studio: string | null
  source: string | null
  author: string | null
  director: string | null
  translators: string | null
  release_date: string | null
  grade: number | null
  rating: number
  vote_count: number
  vote_1_count: number
  vote_2_count: number
  vote_3_count: number
  vote_4_count: number
  vote_5_count: number
  your_vote: number | null
  my_vote?: number | null
  voted_at?: number | null
  episodes_released: number | null
  episodes_total: number | null
  duration: number
  season: number
  broadcast: number
  status: ReleaseStatus | null
  category: ReleaseCategory | null
  related: ReleaseRelated | null
  is_favorite: boolean
  is_viewed: boolean
  is_adult: boolean
  is_deleted: boolean
  is_play_disabled: boolean
  is_tpp_disabled: boolean
  is_view_blocked: boolean
  profile_list_status: number | null
  status_id: number
  age_rating: number
  creation_date: number
  last_update_date: number
  aired_on_date: number
  last_view_timestamp: number
  last_view_episode?: {
    position?: number
    name?: string | null
    sourceId?: number
    source?:
      | {
          id?: number
          name?: string
          type?:
            | {
                id?: number
                name?: string
              }
            | number
            | null
        }
      | number
      | null
  } | null
  last_view_episode_name?: string | null
  last_view_episode_type_name?: string | null
  favorites_count: number
  watching_count: number
  plan_count: number
  completed_count: number
  hold_on_count: number
  dropped_count: number
  comment_count: number
  comments_count: number
  collection_count: number
  related_count: number
  screenshots: string[]
  screenshot_images: string[]
  comments?: ReleaseComment[]
  video_banners?: ReleaseVideoBanner[]
  related_releases: Release[]
  recommended_releases: Release[]
  episode_last_update: ReleaseEpisodeLastUpdate | null
}

export interface ReleaseFilterRequest {
  sort?: number | null
  status_id?: number | null
  category_id?: number | null
  genres?: string[] | null
  start_year?: number | null
  end_year?: number | null
  country?: string | null
  studio?: string | null
  season?: number | null
  episodes_from?: number | null
  episodes_to?: number | null
  episode_duration_from?: number | null
  episode_duration_to?: number | null
  age_ratings?: number[] | null
  is_genres_exclude_mode_enabled?: boolean
  profile_list_exclusions?: number[] | null
  types?: number[] | null
}

export interface ReleaseSearchRequest {
  query: string
  searchBy?: number
}

export interface ReleaseSearchV2Response extends AnixartResponse {
  related: ReleaseRelated | null
  releases: Release[]
}

export interface ReleaseDetailsResponse extends AnixartResponse {
  release: Release | null
}
