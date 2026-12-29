import type { AnixartResponse } from './api'
import type { ProfileDetails, ProfileShort } from './profile'

export interface ProfileToken {
  id: number
  token: string
}

export interface SignInResponse extends AnixartResponse {
  profile: ProfileDetails | null
  profileToken: ProfileToken | null
}

export interface AuthSessionState {
  isAuthenticated: boolean
  profileId: number | null
  login: string | null
  profile: ProfileDetails | null
}

export type BookmarkListStatus = 1 | 2 | 3 | 4 | 5
export type BookmarkSort = 1 | 2 | 3 | 4 | 5 | 6

export interface CollectionReleasePreview {
  id: number
  image: string | null
}

export interface CollectionItem {
  id: number
  title: string
  description: string | null
  image: string | null
  cover_animation?: string | null
  creator: ProfileShort | null
  release_count: number | null
  watched_count: number | null
  favorites_count: number
  comment_count: number
  is_favorite: boolean
  is_private: boolean
  has_release?: boolean | null
  releases_preview?: CollectionReleasePreview[] | null
  creation_date: number
  last_update_date: number
}
