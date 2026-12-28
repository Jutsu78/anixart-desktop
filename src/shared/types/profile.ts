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
