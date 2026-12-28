import type { AnixartPageableResponse, AnixartResponse } from './api'
import type { Release } from './release'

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
  is_online?: boolean
}

export interface ProfileRole {
  id: number
  name: string
  color: string
}

export interface ProfileBadgeCategory {
  id: number
  title: string
}

export interface ProfileBadge {
  id: number
  name: string
  description?: string | null
  type?: number
  rarity?: string | null
  category?: ProfileBadgeCategory | null
  image_url?: string | null
  image_small_url?: string | null
  image_medium_url?: string | null
  image_preview_url?: string | null
  url?: string | null
  timestamp?: number
  ownership_percentage?: number | null
  is_owned?: boolean
  is_selected?: boolean
  is_showcased?: boolean
  is_available?: boolean | null
}

export interface ProfileBadgeSection {
  id: number
  title: string
  count: number
  content: ProfileBadge[]
}

export interface WatchDynamicItem {
  id: number
  day: number
  count: number
  timestamp: number
}

export interface ProfilePreferenceTag {
  name: string
  percentage: number
}

export interface ProfileDetails {
  id: number
  login: string
  avatar: string | null
  status: string | null
  badge: ProfileBadge | null
  badges_preview?: ProfileBadge[]
  badge_count?: number
  roles?: ProfileRole[]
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
  video_count?: number
  friend_count: number
  watched_episode_count: number
  watched_time: number
  watch_dynamics?: WatchDynamicItem[]
  preferred_genres?: ProfilePreferenceTag[]
  preferred_audiences?: ProfilePreferenceTag[]
  preferred_themes?: ProfilePreferenceTag[]
  history?: Release[]
  votes?: Release[]
  friends_preview?: ProfileDetails[]
  tg_page?: string | null
  inst_page?: string | null
  tt_page?: string | null
  discord_page?: string | null
  is_sponsor: boolean
  is_verified: boolean
  is_banned: boolean
  is_private: boolean
  is_blocked?: boolean
  is_me_blocked?: boolean
  is_stats_hidden?: boolean
  is_counts_hidden?: boolean
  is_social_hidden?: boolean
  is_friend_requests_disallowed?: boolean
  friend_status?: number | null
  privilege_level?: number
  rating_score?: number
  added_date?: number
}

export interface ProfileResponse extends AnixartResponse {
  profile: ProfileDetails | null
  is_my_profile?: boolean
}

export interface ProfileLoginHistoryItem {
  id: number
  newLogin: string
  timestamp: number
}

export interface ProfileBadgeSectionsResponse extends AnixartResponse {
  sections: ProfileBadgeSection[]
  recent: ProfileBadge[]
  showcased: ProfileBadge[]
  total_count: number
  profile?: ProfileDetails | null
}

export interface ProfileBadgeCategoryPageResponse extends AnixartPageableResponse<ProfileBadge> {
  profile?: ProfileDetails | null
}

export interface ProfileBadgeEditResponse extends AnixartResponse {
  badge: ProfileBadge | null
}

export type PrivacyLevel = 0 | 1 | 2
export type PrivacyField = 'stats' | 'counts' | 'social' | 'friendRequests'

export interface ProfilePreferenceResponse extends AnixartResponse {
  avatar?: string | null
  status?: string | null
  badge?: ProfileBadge | null
  email_hint?: string | null
  is_google_bound?: boolean
  is_telegram_bound?: boolean
  is_login_changed?: boolean
  is_change_avatar_banned?: boolean
  is_change_login_banned?: boolean
  is_incognito?: boolean
  channel_id?: number | null
  privacy_stats?: PrivacyLevel
  privacy_counts?: PrivacyLevel
  privacy_social?: PrivacyLevel
  privacy_friend_requests?: PrivacyLevel
}

export interface ProfileSocialResponse extends AnixartResponse {
  tgPage?: string | null
  inst_page?: string | null
  tt_page?: string | null
  discord_page?: string | null
}

export interface ProfileSocialEditPayload {
  tgPage: string
  instPage: string
  ttPage: string
  discordPage: string
}

export interface ChangeLoginInfoResponse extends AnixartResponse {
  is_change_available: boolean
  last_change_at: number
  next_change_available_at: number
  login: string
  avatar?: string | null
}

export interface ChangeLoginResponse extends AnixartResponse {
  suggested_logins?: string[]
}

export interface ChangePasswordResponse extends AnixartResponse {
  token?: string
}

export interface ProfileBlogChannel {
  id: number
  title: string
  description: string | null
  cover: string | null
  avatar: string | null
  article_count: number
  subscriber_count: number
  creation_date: number
  is_blog: boolean
  blog_profile_id: number | null
}

export interface ProfileBlogResponse extends AnixartResponse {
  channel: ProfileBlogChannel | null
}

export interface ArticlePayloadBlock {
  id?: string
  type?: string
  data?: {
    text?: string
    caption?: string
    url?: string
    file?: {
      url?: string
    }
    items?: unknown[]
  }
}

export interface ProfileBlogArticle {
  id: number
  creation_date: number
  last_update_date: number
  vote_count: number
  comment_count: number
  repost_count: number
  is_pinned: boolean
  is_deleted: boolean
  payload?: {
    time?: number
    blocks?: ArticlePayloadBlock[]
  } | null
  channel?: ProfileBlogChannel | null
  author?: ProfileShort | null
}
