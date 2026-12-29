export type VideoStreamType = 'hls' | 'mp4'

export interface VideoStreamSource {
  quality: string
  url: string
  type: VideoStreamType
}

export type VideoExtractResult =
  | {
      mode: 'direct'
      streams: VideoStreamSource[]
      embedUrl: string
      referer?: string
    }
  | {
      mode: 'embed'
      streams: []
      embedUrl: string
      reason?: string
    }

export type PlayerMode = 'builtin' | 'web' | 'ask'
export type QualityPriority = 'max' | 'min' | '360' | '480' | '720' | '1080'
export type SkipMode = 'auto' | 'custom'
export type AspectRatioMode = 'contain' | 'cover' | 'fill'
export type Anime4KPreset =
  'off' | 'clarity' | 'balance' | 'denoise' | 'clarity_plus' | 'balance_plus'
export type Anime4KTier = 'light' | 'optimal' | 'maximum'

export interface VideoFilters {
  brightness: number
  contrast: number
  saturation: number
}

export interface PlaybackSettings {
  playerMode: PlayerMode
  qualityPriority: QualityPriority
  skipMode: SkipMode
  customSkipSec: number
  autoSkipSegments: boolean
  seekStepSec: 5 | 10 | 15 | 30
  autoPlayNext: boolean
  continueFromLast: boolean
  unverifiedSources: boolean
  kodikQuality: 'high' | 'medium' | 'low'
  aspectRatio: AspectRatioMode
  playbackRate: number
  volume: number
  anime4kPreset: Anime4KPreset
  anime4kTier: Anime4KTier
  videoFilters: VideoFilters
}

export interface LastWatchedEpisode {
  typeId: number
  typeName: string
  sourceId: number
  sourceName: string
  position: number
  name: string
  timeSec: number
  durationSec: number
  updatedAt: number
}

export interface EpisodeProgressEntry {
  position: number
  timeSec: number
  durationSec: number
  isWatched: boolean
  updatedAt: number
}

export interface ReleasePlaybackState {
  releaseTitle?: string
  lastEpisode: LastWatchedEpisode | null
  episodes: Record<string, EpisodeProgressEntry>
}

export interface SaveProgressPayload {
  releaseId: number
  releaseTitle?: string
  typeId: number
  typeName: string
  sourceId: number
  sourceName: string
  position: number
  name: string
  timeSec: number
  durationSec: number
  isWatched?: boolean
}
