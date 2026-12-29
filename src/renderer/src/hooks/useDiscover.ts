import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type { AnixartPageableResponse, AnixartResponse } from '@shared/types/api'
import type { CollectionItem } from '@shared/types/auth'
import type {
  CollectionDetailsResponse,
  CollectionHubResponse,
  CollectionReleaseActionResponse,
  CollectionSort,
  CreateCollectionPayload,
  CreateCollectionResponse,
  DiscoverHubResponse,
  ScheduleResponse
} from '@shared/types/discover'
import type { Release, ReleaseDetailsResponse } from '@shared/types/release'
import { unwrapIpcResult } from './useCatalog'

const PAGE_SIZE = 25

function getNextPage<T>(
  lastPage: AnixartPageableResponse<T>,
  allPages: AnixartPageableResponse<T>[]
): number | undefined {
  if (lastPage.total_page_count > 0) {
    return lastPage.current_page + 1 < lastPage.total_page_count
      ? lastPage.current_page + 1
      : undefined
  }
  if (lastPage.content.length >= PAGE_SIZE) {
    return allPages.length
  }
  return undefined
}

export function flattenUniqueCollections(
  pages: AnixartPageableResponse<CollectionItem>[] | undefined
): CollectionItem[] {
  if (!pages) {
    return []
  }
  const seen = new Set<number>()
  const list: CollectionItem[] = []
  for (const page of pages) {
    for (const item of page.content) {
      if (!seen.has(item.id)) {
        seen.add(item.id)
        list.push(item)
      }
    }
  }
  return list
}

export function useDiscoverHub(): UseQueryResult<DiscoverHubResponse, Error> {
  return useQuery({
    queryKey: ['discover', 'hub'],
    staleTime: 2 * 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getDiscoverHub())
  })
}

export function useDiscoverWatching(
  enabled = true
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['discover', 'watching'],
    initialPageParam: 0,
    enabled,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getDiscoverWatching(pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useDiscoverRecommendations(
  enabled = true
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['discover', 'recommendations'],
    initialPageParam: 0,
    enabled,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getDiscoverRecommendations(pageParam, pageParam - 1)),
    getNextPageParam: getNextPage
  })
}

export function useSchedule(): UseQueryResult<ScheduleResponse, Error> {
  return useQuery({
    queryKey: ['discover', 'schedule'],
    staleTime: 5 * 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getSchedule())
  })
}

export function useRandomRelease(): UseMutationResult<ReleaseDetailsResponse, Error, void> {
  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.getRandomRelease())
  })
}

export function useCollectionHub(): UseQueryResult<CollectionHubResponse, Error> {
  return useQuery({
    queryKey: ['collections', 'hub'],
    staleTime: 2 * 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getCollectionHub())
  })
}

export function useCollectionsList(
  sort: CollectionSort,
  enabled = true
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['collections', 'all', sort],
    initialPageParam: 0,
    enabled,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getCollections(pageParam, sort, pageParam - 1)),
    getNextPageParam: getNextPage
  })
}

export function useSearchCollections(
  query: string
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  const trimmed = query.trim()

  return useInfiniteQuery({
    queryKey: ['collections', 'search', trimmed],
    initialPageParam: 0,
    enabled: trimmed.length > 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.searchCollections(pageParam, trimmed, 0)),
    getNextPageParam: getNextPage
  })
}

export function useCollectionDetails(
  collectionId: number
): UseQueryResult<CollectionDetailsResponse, Error> {
  return useQuery({
    queryKey: ['collections', 'details', collectionId],
    enabled: collectionId > 0,
    staleTime: 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getCollectionDetails(collectionId))
  })
}

export function useCollectionReleases(
  collectionId: number
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['collections', 'releases', collectionId],
    initialPageParam: 0,
    enabled: collectionId > 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getCollectionReleases(collectionId, pageParam)),
    getNextPageParam: getNextPage
  })
}

interface ToggleCollectionFavoriteArgs {
  collectionId: number
  isFavorite: boolean
}

export function useToggleCollectionFavorite(): UseMutationResult<
  AnixartResponse,
  Error,
  ToggleCollectionFavoriteArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ collectionId, isFavorite }: ToggleCollectionFavoriteArgs) =>
      unwrapIpcResult(await window.anixart.toggleCollectionFavorite(collectionId, isFavorite)),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['collections', 'details', variables.collectionId]
        }),
        queryClient.invalidateQueries({ queryKey: ['bookmarks', 'collections'] }),
        queryClient.invalidateQueries({ queryKey: ['collections', 'hub'] }),
        queryClient.invalidateQueries({ queryKey: ['discover', 'hub'] })
      ])
    }
  })
}

export function useCreateCollection(): UseMutationResult<
  CreateCollectionResponse,
  Error,
  CreateCollectionPayload
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateCollectionPayload) =>
      unwrapIpcResult(await window.anixart.createCollection(payload)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
        queryClient.invalidateQueries({ queryKey: ['profile', 'collections'] })
      ])
    }
  })
}

export function useReleaseCollections(
  releaseId: number,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['collections', 'byRelease', releaseId],
    initialPageParam: 0,
    enabled: enabled && releaseId > 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getReleaseCollections(releaseId, pageParam, 1)),
    getNextPageParam: getNextPage
  })
}

export function useMyCollectionsForRelease(
  releaseId: number,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['collections', 'myByRelease', releaseId],
    initialPageParam: 0,
    enabled: enabled && releaseId > 0,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getMyCollectionsForRelease(releaseId, pageParam)),
    getNextPageParam: getNextPage
  })
}

interface ToggleReleaseInCollectionArgs {
  collectionId: number
  releaseId: number
  add: boolean
}

export function useToggleReleaseInMyCollection(): UseMutationResult<
  CollectionReleaseActionResponse,
  Error,
  ToggleReleaseInCollectionArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ collectionId, releaseId, add }: ToggleReleaseInCollectionArgs) =>
      unwrapIpcResult(
        add
          ? await window.anixart.addReleaseToMyCollection(collectionId, releaseId)
          : await window.anixart.removeReleaseFromMyCollection(collectionId, releaseId)
      ),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['collections', 'myByRelease', variables.releaseId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['collections', 'byRelease', variables.releaseId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['collections', 'details', variables.collectionId]
        }),
        queryClient.invalidateQueries({
          queryKey: ['collections', 'releases', variables.collectionId]
        }),
        queryClient.invalidateQueries({ queryKey: ['collections', 'hub'] }),
        queryClient.invalidateQueries({
          queryKey: ['release', 'details', variables.releaseId]
        })
      ])
    }
  })
}
