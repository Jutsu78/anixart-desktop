import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseMutationResult
} from '@tanstack/react-query'
import type { AnixartPageableResponse, AnixartResponse } from '@shared/types/api'
import type { BookmarkListStatus, BookmarkSort, CollectionItem } from '@shared/types/auth'
import type { Release } from '@shared/types/release'
import { AUTH_SESSION_QUERY_KEY } from './useAuth'
import { unwrapIpcResult } from './useCatalog'

const PAGE_SIZE = 25

function getNextPage<T>(
  lastPage: AnixartPageableResponse<T>,
  allPages: AnixartPageableResponse<T>[]
): number | undefined {
  if (lastPage.total_page_count > 0 && lastPage.current_page + 1 < lastPage.total_page_count) {
    return lastPage.current_page + 1
  }
  const loadedCount = allPages.reduce((sum, page) => sum + page.content.length, 0)
  if (
    lastPage.content.length >= PAGE_SIZE &&
    (lastPage.total_count === 0 || loadedCount < lastPage.total_count)
  ) {
    return allPages.length
  }
  return undefined
}

export function useBookmarkList(
  status: BookmarkListStatus,
  sort: BookmarkSort,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['bookmarks', 'list', status, sort],
    initialPageParam: 0,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getBookmarkList(status, pageParam, sort)),
    getNextPageParam: getNextPage
  })
}

export function useFavoritesList(
  sort: BookmarkSort,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['bookmarks', 'favorites', sort],
    initialPageParam: 0,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getFavorites(pageParam, sort)),
    getNextPageParam: getNextPage
  })
}

export function useHistoryList(
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['bookmarks', 'history'],
    initialPageParam: 0,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) => unwrapIpcResult(await window.anixart.getHistory(pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useFavoriteCollections(
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['bookmarks', 'collections'],
    initialPageParam: 0,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getFavoriteCollections(pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useRemoveFromHistory(): UseMutationResult<AnixartResponse, Error, number> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (releaseId: number) =>
      unwrapIpcResult(await window.anixart.removeFromHistory(releaseId)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bookmarks', 'history'] })
    }
  })
}

interface SetListStatusArgs {
  releaseId: number
  status: 0 | BookmarkListStatus
  previousStatus?: number | null
}

export function useSetReleaseListStatus(): UseMutationResult<
  AnixartResponse,
  Error,
  SetListStatusArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ releaseId, status, previousStatus }: SetListStatusArgs) =>
      unwrapIpcResult(await window.anixart.setReleaseListStatus(releaseId, status, previousStatus)),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['release', 'details', variables.releaseId] }),
        queryClient.invalidateQueries({ queryKey: ['bookmarks'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

interface ToggleFavoriteArgs {
  releaseId: number
  isFavorite: boolean
}

export function useToggleReleaseFavorite(): UseMutationResult<
  AnixartResponse,
  Error,
  ToggleFavoriteArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ releaseId, isFavorite }: ToggleFavoriteArgs) =>
      unwrapIpcResult(await window.anixart.toggleReleaseFavorite(releaseId, isFavorite)),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['release', 'details', variables.releaseId] }),
        queryClient.invalidateQueries({ queryKey: ['bookmarks', 'favorites'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

interface SetVoteArgs {
  releaseId: number
  vote: number
}

export function useSetReleaseVote(): UseMutationResult<AnixartResponse, Error, SetVoteArgs> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ releaseId, vote }: SetVoteArgs) =>
      unwrapIpcResult(await window.anixart.setReleaseVote(releaseId, vote)),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['release', 'details', variables.releaseId] })
    }
  })
}

export function useDeleteReleaseVote(): UseMutationResult<AnixartResponse, Error, number> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (releaseId: number) =>
      unwrapIpcResult(await window.anixart.deleteReleaseVote(releaseId)),
    onSuccess: async (_data, releaseId) => {
      await queryClient.invalidateQueries({ queryKey: ['release', 'details', releaseId] })
    }
  })
}

interface SetEpisodeWatchedArgs {
  releaseId: number
  sourceId: number
  position: number
  isWatched: boolean
  addToHistory?: boolean
}

export function useSetEpisodeWatched(): UseMutationResult<
  AnixartResponse,
  Error,
  SetEpisodeWatchedArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      releaseId,
      sourceId,
      position,
      isWatched,
      addToHistory
    }: SetEpisodeWatchedArgs) =>
      unwrapIpcResult(
        await window.anixart.setEpisodeWatched(
          releaseId,
          sourceId,
          position,
          isWatched,
          addToHistory
        )
      ),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['episode', 'list', variables.releaseId] }),
        queryClient.invalidateQueries({ queryKey: ['bookmarks', 'history'] }),
        queryClient.invalidateQueries({ queryKey: ['release', 'details', variables.releaseId] })
      ])
    }
  })
}
