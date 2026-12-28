import type { AnixartResponse } from './api'

export interface ProfileShort {
  id: number
  login: string
  avatar: string | null
  ban_expires: number
  ban_reason: string | null
  privilege_level: number
  badge_id: number | null
  badge_name: string | null
  badge_type: number | null
  badge_url: string | null
  is_banned: boolean
  is_sponsor: boolean
  is_verified: boolean
}

export interface ProfileBadge {
  id: number
  name: string
  type?: number
  image_url?: string | null
  url?: string | null
  timestamp?: number
}

export interface ProfileDetails {
  id: number
  login: string
  avatar: string | null
  status: string | null
  badge: ProfileBadge | null
  is_online: boolean
  last_activity_time: number
  register_date: number
  watching_count: number
  plan_count: number
  completed_count: number
  hold_on_count: number
  dropped_count: number
  favorite_count: number
  comment_count: number
  collection_count: number
  friend_count: number
  watched_episode_count: number
  watched_time: number
  is_sponsor: boolean
  is_verified: boolean
  is_banned: boolean
  is_private: boolean
  rating_score?: number
}

export interface ProfileResponse extends AnixartResponse {
  profile: ProfileDetails | null
  is_my_profile?: boolean
}
