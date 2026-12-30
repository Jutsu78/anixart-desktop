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
import type { AnixartPageableResponse } from '@shared/types/api'
import type { Episode, EpisodeSource, EpisodeType } from '@shared/types/episode'
import type {
  Release,
  ReleaseComment,
  ReleaseCommentAddPayload,
  ReleaseCommentAddResponse,
  ReleaseCommentSort,
  ReleaseVideosResponse
} from '@shared/types/release'
import { unwrapIpcResult } from './useCatalog'

const PAGE_SIZE = 25

export function useReleaseDetails(releaseId: number): UseQueryResult<Release, Error> {
  return useQuery({
    queryKey: ['release', 'details', releaseId],
    staleTime: 60_000,
    queryFn: async () => {
      const response = unwrapIpcResult(await window.anixart.getRelease(releaseId))
      if (!response.release) {
        throw new Error('Релиз не найден')
      }
      return response.release
    }
  })
}

export function useRelatedReleases(
  relatedId: number | null | undefined,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['release', 'related', relatedId],
    initialPageParam: 0,
    enabled: enabled && relatedId != null,
    staleTime: 120_000,
    queryFn: async ({ pageParam }) => {
      if (relatedId == null) {
        throw new Error('Не указан идентификатор франшизы')
      }
      return unwrapIpcResult(await window.anixart.getRelatedReleases(relatedId, pageParam))
    },
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.total_page_count > 0 && lastPage.current_page + 1 < lastPage.total_page_count) {
        return lastPage.current_page + 1
      }
      const loadedCount = allPages.reduce((sum, page) => sum + page.content.length, 0)
      if (lastPage.content.length >= PAGE_SIZE && loadedCount < lastPage.total_count) {
        return allPages.length
      }
      return undefined
    }
  })
}

export function useReleaseComments(
  releaseId: number,
  sort: ReleaseCommentSort
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<ReleaseComment>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['release', 'comments', releaseId, sort],
    initialPageParam: 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getReleaseComments(releaseId, pageParam, sort)),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.total_page_count > 0 && lastPage.current_page + 1 < lastPage.total_page_count) {
        return lastPage.current_page + 1
      }
      if (lastPage.content.length >= PAGE_SIZE) {
        return allPages.length
      }
      return undefined
    }
  })
}

export function useAddReleaseComment(): UseMutationResult<
  ReleaseCommentAddResponse,
  Error,
  { releaseId: number; payload: ReleaseCommentAddPayload }
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ releaseId, payload }) =>
      unwrapIpcResult(await window.anixart.addReleaseComment(releaseId, payload)),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['release', 'comments', variables.releaseId] }),
        queryClient.invalidateQueries({ queryKey: ['release', 'details', variables.releaseId] })
      ])
    }
  })
}

export function useReleaseVideos(releaseId: number): UseQueryResult<ReleaseVideosResponse, Error> {
  return useQuery({
    queryKey: ['release', 'videos', releaseId],
    staleTime: 120_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getReleaseVideos(releaseId))
  })
}

export function useEpisodeTypes(
  releaseId: number,
  enabled: boolean
): UseQueryResult<EpisodeType[], Error> {
  return useQuery({
    queryKey: ['episode', 'types', releaseId],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const response = unwrapIpcResult(await window.anixart.getEpisodeTypes(releaseId))
      return response.types
    }
  })
}

export function useEpisodeSources(
  releaseId: number,
  typeId: number | null,
  enabled: boolean
): UseQueryResult<EpisodeSource[], Error> {
  return useQuery({
    queryKey: ['episode', 'sources', releaseId, typeId],
    enabled: enabled && typeId != null,
    staleTime: 60_000,
    queryFn: async () => {
      if (typeId == null) {
        return []
      }
      const response = unwrapIpcResult(await window.anixart.getEpisodeSources(releaseId, typeId))
      return response.sources
    }
  })
}

export function useEpisodes(
  releaseId: number,
  typeId: number | null,
  sourceId: number | null,
  enabled: boolean
): UseQueryResult<Episode[], Error> {
  return useQuery({
    queryKey: ['episode', 'list', releaseId, typeId, sourceId],
    enabled: enabled && typeId != null && sourceId != null,
    staleTime: 60_000,
    queryFn: async () => {
      if (typeId == null || sourceId == null) {
        return []
      }
      const response = unwrapIpcResult(
        await window.anixart.getEpisodes(releaseId, typeId, sourceId)
      )
      return response.episodes
    }
  })
}
