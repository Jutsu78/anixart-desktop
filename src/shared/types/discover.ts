import type { AnixartResponse } from './api'
import type { CollectionItem } from './auth'
import type { Release, ReleaseComment } from './release'

export interface InterestingItem {
  id: number
  title: string
  description: string
  image: string
  type: number
  action: string
  image_animation?: string | null
  is_hidden?: boolean
}

export interface DiscoverHubResponse extends AnixartResponse {
  interesting: InterestingItem[] | null
  watching: Release[] | null
  discussing: Release[] | null
  collections: CollectionItem[] | null
  recommendations: Release[] | null
  comments: ReleaseComment[] | null
  recommendations_page?: number
  collections_page?: number
  collections_page_count?: number
}

export type ScheduleDayKey =
  'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'

export interface ScheduleResponse extends AnixartResponse {
  monday: Release[]
  tuesday: Release[]
  wednesday: Release[]
  thursday: Release[]
  friday: Release[]
  saturday: Release[]
  sunday: Release[]
}

export type CollectionSort = 1 | 2 | 3 | 4 | 5

export interface CollectionHubResponse extends AnixartResponse {
  weekly: CollectionItem[] | null
  my: CollectionItem[] | null
  my_count: number
  recommended: CollectionItem[] | null
}

export interface CollectionDetailsResponse extends AnixartResponse {
  collection: CollectionItem | null
  watching_count: number
  plan_count: number
  completed_count: number
  hold_on_count: number
  dropped_count: number
}

export interface CreateCollectionPayload {
  title: string
  description: string
  is_private: boolean
  releases?: number[]
}

export interface CreateCollectionResponse extends AnixartResponse {
  collection: CollectionItem | null
}

export interface CollectionReleaseActionResponse extends AnixartResponse {
  collection: CollectionItem | null
}
