import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type {
  PlaybackSettings,
  ReleasePlaybackState,
  SaveProgressPayload,
  VideoExtractResult
} from '@shared/types/player'
import { unwrapIpcResult } from './useCatalog'

export const FALLBACK_PLAYBACK_SETTINGS: PlaybackSettings = {
  playerMode: 'builtin',
  qualityPriority: 'max',
  skipMode: 'auto',
  customSkipSec: 85,
  autoSkipSegments: false,
  seekStepSec: 10,
  autoPlayNext: true,
  continueFromLast: true,
  unverifiedSources: true,
  kodikQuality: 'high',
  aspectRatio: 'contain',
  playbackRate: 1,
  volume: 1,
  anime4kPreset: 'off',
  anime4kTier: 'light',
  videoFilters: {
    brightness: 100,
    contrast: 100,
    saturation: 100
  }
}

export function usePlaybackSettings(): UseQueryResult<PlaybackSettings, Error> {
  return useQuery({
    queryKey: ['playback', 'settings'],
    staleTime: Infinity,
    queryFn: async () => unwrapIpcResult(await window.anixart.getPlaybackSettings())
  })
}

export function useUpdatePlaybackSettings(): UseMutationResult<
  PlaybackSettings,
  Error,
  Partial<PlaybackSettings>
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (partial: Partial<PlaybackSettings>) =>
      unwrapIpcResult(await window.anixart.updatePlaybackSettings(partial)),
    onSuccess: (updated) => {
      queryClient.setQueryData(['playback', 'settings'], updated)
      void queryClient.invalidateQueries({ queryKey: ['settings', 'app'] })
    }
  })
}

export function useReleasePlaybackState(
  releaseId: number
): UseQueryResult<ReleasePlaybackState, Error> {
  return useQuery({
    queryKey: ['playback', 'release', releaseId],
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getReleasePlaybackState(releaseId))
  })
}

export function useAllPlaybackStates(
  enabled = true
): UseQueryResult<Record<string, ReleasePlaybackState>, Error> {
  return useQuery({
    queryKey: ['playback', 'all'],
    enabled,
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getAllPlaybackStates())
  })
}

export function useSaveEpisodeProgress(): UseMutationResult<
  ReleasePlaybackState,
  Error,
  SaveProgressPayload
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: SaveProgressPayload) =>
      unwrapIpcResult(await window.anixart.saveEpisodeProgress(payload)),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(['playback', 'release', variables.releaseId], updated)
      void queryClient.invalidateQueries({ queryKey: ['playback', 'all'] })
    }
  })
}

interface ToggleWatchedArgs {
  releaseId: number
  position: number
  isWatched: boolean
}

export function useToggleEpisodeWatched(): UseMutationResult<
  ReleasePlaybackState,
  Error,
  ToggleWatchedArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ releaseId, position, isWatched }: ToggleWatchedArgs) =>
      unwrapIpcResult(await window.anixart.toggleEpisodeWatched(releaseId, position, isWatched)),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(['playback', 'release', variables.releaseId], updated)
      void queryClient.invalidateQueries({ queryKey: ['playback', 'all'] })
    }
  })
}

export function useExtractEpisodeStreams(
  url: string | null,
  sourceName?: string
): UseQueryResult<VideoExtractResult, Error> {
  return useQuery({
    queryKey: ['player', 'extract', url, sourceName],
    enabled: Boolean(url),
    staleTime: 5 * 60_000,
    retry: 1,
    queryFn: async () => {
      if (!url) {
        throw new Error('Отсутствует ссылка на серию')
      }
      return unwrapIpcResult(await window.anixart.extractEpisodeStreams(url, sourceName))
    }
  })
}
