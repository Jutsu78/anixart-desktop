import {
  useInfiniteQuery,
  type InfiniteData,
  type UseInfiniteQueryResult
} from '@tanstack/react-query'
import type { AnixartPageableResponse, IpcResult } from '@shared/types/api'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'

const PAGE_SIZE = 25

type ReleasesInfiniteResult = UseInfiniteQueryResult<
  InfiniteData<AnixartPageableResponse<Release>, number>,
  Error
>

export function unwrapIpcResult<T>(result: IpcResult<T>): T {
  if (result.ok) {
    return result.data
  }

  const details: string[] = []
  if (result.error.code !== undefined) {
    details.push(`код ${result.error.code}`)
  }
  if (result.error.httpStatus !== undefined) {
    details.push(`HTTP ${result.error.httpStatus}`)
  }

  const suffix = details.length > 0 ? ` (${details.join(', ')})` : ''
  throw new Error(`${result.error.message}${suffix}`)
}

function getNextReleasePage(
  lastPage: AnixartPageableResponse<Release>,
  allPages: AnixartPageableResponse<Release>[]
): number | undefined {
  if (lastPage.total_page_count > 0 && lastPage.current_page + 1 < lastPage.total_page_count) {
    return lastPage.current_page + 1
  }

  if (lastPage.content.length >= PAGE_SIZE) {
    return allPages.length
  }

  return undefined
}

export function flattenUniqueReleases(
  pages: AnixartPageableResponse<Release>[] | undefined
): Release[] {
  if (!pages) {
    return []
  }

  const seen = new Set<number>()
  const items: Release[] = []

  for (const page of pages) {
    for (const release of page.content) {
      if (!seen.has(release.id)) {
        seen.add(release.id)
        items.push(release)
      }
    }
  }

  return items
}

export function useFilterReleases(
  filter: ReleaseFilterRequest,
  enabled = true
): ReleasesInfiniteResult {
  return useInfiniteQuery({
    queryKey: ['catalog', 'filter', filter],
    initialPageParam: 0,
    enabled,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) => {
      const result = await window.anixart.filterReleases(pageParam, filter)
      return unwrapIpcResult(result)
    },
    getNextPageParam: getNextReleasePage
  })
}

export function useSearchReleases(query: string, searchBy = 0): ReleasesInfiniteResult {
  const trimmed = query.trim()

  return useInfiniteQuery({
    queryKey: ['catalog', 'search', trimmed, searchBy],
    initialPageParam: 0,
    enabled: trimmed.length > 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) => {
      const result = await window.anixart.searchReleases(pageParam, trimmed, searchBy)
      return unwrapIpcResult(result)
    },
    getNextPageParam: getNextReleasePage
  })
}
