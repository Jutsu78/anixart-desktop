import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type {
  AppMetaInfo,
  AppSettings,
  CacheStats,
  ExportBookmarksResult,
  ImportBookmarksResult,
  NotificationPreferenceResponse,
  NotificationPrefKey,
  StorageStats,
  UpdateCheckResult
} from '@shared/types/settings'
import { unwrapIpcResult } from './useCatalog'

export const FALLBACK_APP_SETTINGS: AppSettings = {
  themeMode: 'dark',
  amoledBlack: false,
  appIcon: 'default',
  releaseViewMode: 'list',
  defaultHomeTab: 'anime',
  defaultBookmarksTab: 'favorites',
  showContinueBanner: true,
  profileWatchTimeFormat: 'days_hours',
  compactSidebar: false,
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
  anime4kPreset: 'off',
  anime4kTier: 'light',
  videoFilters: {
    brightness: 100,
    contrast: 100,
    saturation: 100
  },
  downloadQuality: 'ask',
  downloadDir: '',
  imageCacheLimitMb: 5120,
  webPlayerAdBlock: true,
  resourceSaverMode: false,
  alternativeConnection: 'always',
  autoCheckUpdates: false
}

export function useAppSettings(): UseQueryResult<AppSettings, Error> {
  return useQuery({
    queryKey: ['settings', 'app'],
    staleTime: Infinity,
    queryFn: async () => unwrapIpcResult(await window.anixart.getAppSettings())
  })
}

export function useUpdateAppSettings(): UseMutationResult<
  AppSettings,
  Error,
  Partial<AppSettings>
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (partial: Partial<AppSettings>) =>
      unwrapIpcResult(await window.anixart.updateAppSettings(partial)),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(['settings', 'app'], updated)
      void queryClient.invalidateQueries({ queryKey: ['playback', 'settings'] })
      if (variables.alternativeConnection !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ['catalog'] })
        void queryClient.invalidateQueries({ queryKey: ['discover'] })
      }
    }
  })
}

export function useAppMeta(): UseQueryResult<AppMetaInfo, Error> {
  return useQuery({
    queryKey: ['settings', 'meta'],
    staleTime: Infinity,
    queryFn: async () => unwrapIpcResult(await window.anixart.getAppMeta())
  })
}

export function useNotificationPrefs(
  enabled: boolean
): UseQueryResult<NotificationPreferenceResponse, Error> {
  return useQuery({
    queryKey: ['settings', 'notifications'],
    enabled,
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getNotificationPrefs())
  })
}

export function useToggleNotificationPref(): UseMutationResult<
  NotificationPreferenceResponse,
  Error,
  NotificationPrefKey
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (key: NotificationPrefKey) =>
      unwrapIpcResult(await window.anixart.updateNotificationPref(key)),
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings', 'notifications'], updated)
    }
  })
}

export function useCacheStats(enabled: boolean): UseQueryResult<CacheStats, Error> {
  return useQuery({
    queryKey: ['settings', 'cacheStats'],
    enabled,
    staleTime: 10_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getCacheStats())
  })
}

export function useClearCache(): UseMutationResult<CacheStats, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.clearCache()),
    onSuccess: (updated) => {
      queryClient.setQueryData(['settings', 'cacheStats'], updated)
    }
  })
}

export function useClearWebCache(): UseMutationResult<{ ok: boolean }, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.clearWebCache()),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'cacheStats'] })
    }
  })
}

export function useStorageStats(enabled: boolean): UseQueryResult<StorageStats, Error> {
  return useQuery({
    queryKey: ['settings', 'storageStats'],
    enabled,
    staleTime: 15_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getStorageStats())
  })
}

export function usePickDownloadDir(): UseMutationResult<AppSettings | null, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.pickDownloadDir()),
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData(['settings', 'app'], updated)
        void queryClient.invalidateQueries({ queryKey: ['settings', 'storageStats'] })
      }
    }
  })
}

export function useClearDownloads(): UseMutationResult<{ clearedBytes: number }, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.clearDownloads()),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'storageStats'] })
    }
  })
}

export function useExportBookmarks(): UseMutationResult<ExportBookmarksResult | null, Error, void> {
  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.exportBookmarks())
  })
}

export function useImportBookmarks(): UseMutationResult<ImportBookmarksResult | null, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.importBookmarks()),
    onSuccess: (res) => {
      if (res) {
        void queryClient.invalidateQueries({ queryKey: ['playback'] })
        void queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      }
    }
  })
}

export function useCheckUpdates(): UseMutationResult<UpdateCheckResult, Error, void> {
  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.checkUpdates())
  })
}
