import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UpdaterState } from '@shared/types/updater'
import { unwrapIpcResult } from './useCatalog'

const UPDATER_QUERY_KEY = ['updater', 'state'] as const

const FALLBACK_UPDATER_STATE: UpdaterState = {
  status: 'idle',
  currentVersion: '1.0.0',
  latestVersion: null,
  releaseNotes: null,
  releaseUrl: null,
  progress: null,
  error: null,
  checkedAt: null
}

export interface UseUpdaterResult {
  state: UpdaterState
  isCheckingOrDownloading: boolean
  isInstalling: boolean
  checkForUpdates: () => void
  installAndRestart: () => void
}

export function useUpdater(): UseUpdaterResult {
  const queryClient = useQueryClient()

  const stateQuery = useQuery<UpdaterState, Error>({
    queryKey: UPDATER_QUERY_KEY,
    staleTime: Infinity,
    queryFn: async () => unwrapIpcResult(await window.anixart.getUpdaterState())
  })

  useEffect(() => {
    const unsubscribe = window.anixart.onUpdaterStatusChanged((nextState) => {
      queryClient.setQueryData(UPDATER_QUERY_KEY, nextState)
    })
    return unsubscribe
  }, [queryClient])

  const checkMutation = useMutation<UpdaterState, Error, void>({
    mutationFn: async () => unwrapIpcResult(await window.anixart.checkForUpdates()),
    onSuccess: (nextState) => {
      queryClient.setQueryData(UPDATER_QUERY_KEY, nextState)
    }
  })

  const installMutation = useMutation<{ launched: boolean }, Error, void>({
    mutationFn: async () => unwrapIpcResult(await window.anixart.installUpdateAndRestart())
  })

  const state = stateQuery.data ?? FALLBACK_UPDATER_STATE
  const isCheckingOrDownloading =
    checkMutation.isPending ||
    state.status === 'checking' ||
    state.status === 'available' ||
    state.status === 'downloading'

  return {
    state,
    isCheckingOrDownloading,
    isInstalling: installMutation.isPending,
    checkForUpdates: () => {
      checkMutation.mutate()
    },
    installAndRestart: () => {
      installMutation.mutate()
    }
  }
}
