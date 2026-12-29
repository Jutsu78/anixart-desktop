import { useMemo } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { CatalogGrid } from '../components/CatalogGrid'
import { flattenUniqueReleases } from '../hooks/useCatalog'
import { useDiscoverRecommendations, useDiscoverWatching } from '../hooks/useDiscover'

interface DiscoverListPageProps {
  mode: 'watching' | 'recommendations'
  onBack: () => void
  onSelectRelease: (release: Release) => void
}

export function DiscoverListPage({
  mode,
  onBack,
  onSelectRelease
}: DiscoverListPageProps): React.JSX.Element {
  const watchingQuery = useDiscoverWatching(mode === 'watching')
  const recommendationsQuery = useDiscoverRecommendations(mode === 'recommendations')

  const activeQuery = mode === 'watching' ? watchingQuery : recommendationsQuery
  const releases = useMemo(
    () => flattenUniqueReleases(activeQuery.data?.pages),
    [activeQuery.data?.pages]
  )

  const title = mode === 'watching' ? 'Смотрят сейчас' : 'Рекомендации'
  const subtitle =
    mode === 'watching' ? 'Популярное среди зрителей прямо сейчас' : 'На основе ваших оценок'

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-white">{title}</h1>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <CatalogGrid
          releases={releases}
          isLoading={activeQuery.isPending}
          isError={activeQuery.isError}
          errorMessage={activeQuery.error?.message}
          hasNextPage={Boolean(activeQuery.hasNextPage)}
          isFetchingNextPage={activeQuery.isFetchingNextPage}
          emptyTitle="Список пока пуст"
          emptyDescription={
            mode === 'recommendations'
              ? 'Продолжайте смотреть и оценивать аниме для подбора рекомендаций.'
              : 'Не удалось получить активные просмотры.'
          }
          onRetry={() => {
            void activeQuery.refetch()
          }}
          onLoadMore={() => {
            void activeQuery.fetchNextPage()
          }}
          onSelectRelease={onSelectRelease}
        />
      </div>
    </div>
  )
}
