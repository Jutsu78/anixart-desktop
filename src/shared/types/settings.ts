import type { AnixartResponse } from './api'
import type {
  Anime4KPreset,
  Anime4KTier,
  PlayerMode,
  QualityPriority,
  SkipMode,
  VideoFilters
} from './player'

export type ThemeMode = 'dark' | 'light' | 'system'
export type AppIconId = 'default' | 'classic' | 'dream' | 'frost'
export type ReleaseViewMode = 'list' | 'grid'
export type WatchTimeFormat = 'days_hours' | 'hours' | 'minutes'
export type SeekStepSec = 5 | 10 | 15 | 30
export type KodikQualityPref = 'high' | 'medium' | 'low'
export type DownloadQualityPref = 'ask' | 'max' | '720' | '480' | '360'
export type AlternativeConnectionMode = 'auto' | 'always' | 'never'

export type DefaultHomeTab =
  'anime' | 'donghua' | 'latest' | 'announce' | 'completed' | 'movies' | 'ova'

export type DefaultBookmarksTab =
  | 'collections'
  | 'history'
  | 'favorites'
  | 'watching'
  | 'planned'
  | 'completed'
  | 'hold'
  | 'dropped'

export interface AppSettings {
  themeMode: ThemeMode
  amoledBlack: boolean
  appIcon: AppIconId
  releaseViewMode: ReleaseViewMode
  defaultHomeTab: DefaultHomeTab
  defaultBookmarksTab: DefaultBookmarksTab
  showContinueBanner: boolean
  profileWatchTimeFormat: WatchTimeFormat
  compactSidebar: boolean
  playerMode: PlayerMode
  qualityPriority: QualityPriority
  skipMode: SkipMode
  customSkipSec: number
  autoSkipSegments: boolean
  seekStepSec: SeekStepSec
  autoPlayNext: boolean
  continueFromLast: boolean
  unverifiedSources: boolean
  kodikQuality: KodikQualityPref
  anime4kPreset: Anime4KPreset
  anime4kTier: Anime4KTier
  videoFilters: VideoFilters
  downloadQuality: DownloadQualityPref
  downloadDir: string
  imageCacheLimitMb: number
  webPlayerAdBlock: boolean
  resourceSaverMode: boolean
  alternativeConnection: AlternativeConnectionMode
  autoCheckUpdates: boolean
}

export type NotificationPrefKey =
  | 'episode'
  | 'firstEpisode'
  | 'relatedRelease'
  | 'comment'
  | 'article'
  | 'myArticleComment'
  | 'myCollectionComment'
  | 'reportProcess'

export interface NotificationPreferences {
  is_episode_notifications_enabled: boolean
  is_first_episode_notification_enabled: boolean
  is_related_release_notifications_enabled: boolean
  is_comment_notifications_enabled: boolean
  is_article_notifications_enabled: boolean
  is_my_article_comment_notifications_enabled: boolean
  is_my_collection_comment_notifications_enabled: boolean
  is_report_process_notifications_enabled: boolean
}

export interface NotificationPreferenceResponse extends AnixartResponse, NotificationPreferences {}

export interface CacheStats {
  cacheBytes: number
  appDataBytes: number
  limitMb: number
}

export interface StorageStats {
  downloadDir: string
  freeBytes: number
  totalBytes: number
  downloadsBytes: number
}

export interface ExportBookmarksResult {
  filePath: string
  exportedReleases: number
  exportedLocalStates: number
}

export interface ImportBookmarksResult {
  filePath: string
  importedLocalStates: number
  syncedBookmarks: number
}

export interface UpdateCheckResult {
  currentVersion: string
  latestVersion: string | null
  hasUpdate: boolean
  releaseUrl: string
  error?: string
}

export interface AppMetaInfo {
  version: string
  platform: string
}
