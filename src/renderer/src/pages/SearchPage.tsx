import { useMemo } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { CatalogGrid } from '../components/CatalogGrid'
import { flattenUniqueReleases, useSearchReleases } from '../hooks/useCatalog'
import { useDebounce } from '../hooks/useDebounce'

interface SearchPageProps {
  query: string
  onQueryChange: (value: string) => void
  onOpenFilter: () => void
  onSelectRelease: (release: Release) => void
}

export function SearchPage({
  query,
  onQueryChange,
  onOpenFilter,
  onSelectRelease
}: SearchPageProps): React.JSX.Element {
  const debouncedQuery = useDebounce(query, 400)
  const trimmedQuery = debouncedQuery.trim()
  const searchResult = useSearchReleases(trimmedQuery)
  const releases = useMemo(
    () => flattenUniqueReleases(searchResult.data?.pages),
    [searchResult.data?.pages]
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder="Поиск аниме"
              autoFocus
              className="w-full rounded-full border border-white/[0.08] bg-[#18181B] py-2.5 pr-10 pl-11 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22]"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#2A2A30] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFilter}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Фильтр</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {trimmedQuery.length === 0 ? (
          <div className="mx-auto my-20 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#222226] text-zinc-300">
              <Search className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-zinc-100">Поиск по каталогу</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Введите название аниме на русском или оригинальном языке, либо воспользуйтесь
              фильтром.
            </p>
            <button
              type="button"
              onClick={onOpenFilter}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2B2B31]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Открыть фильтр
            </button>
          </div>
        ) : (
          <CatalogGrid
            releases={releases}
            isLoading={searchResult.isPending}
            isError={searchResult.isError}
            errorMessage={searchResult.error?.message}
            hasNextPage={Boolean(searchResult.hasNextPage)}
            isFetchingNextPage={searchResult.isFetchingNextPage}
            emptyTitle="Ничего не найдено"
            emptyDescription={`По запросу «${trimmedQuery}» релизы не найдены.`}
            onRetry={() => {
              void searchResult.refetch()
            }}
            onLoadMore={() => {
              void searchResult.fetchNextPage()
            }}
            onSelectRelease={onSelectRelease}
          />
        )}
      </div>
    </div>
  )
}
