import { useMemo } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { CatalogGrid } from '../components/CatalogGrid'
import { ContinueBanner } from '../components/ContinueBanner'
import type { WatchInitialSelection } from '../components/WatchModal'
import {
  AGE_RATING_OPTIONS,
  CATEGORY_OPTIONS,
  countActiveFilterFields,
  HOME_TAB_PRESETS,
  SEASON_LABELS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  type HomeTabId
} from '../constants/catalog'
import { flattenUniqueReleases, useFilterReleases } from '../hooks/useCatalog'

interface HomePageProps {
  activeTab: HomeTabId
  customFilter: ReleaseFilterRequest | null
  onSelectTab: (tab: HomeTabId) => void
  onOpenFilter: () => void
  onResetFilter: () => void
  onSelectRelease: (release: Release) => void
  onOpenReleaseById: (releaseId: number) => void
  onContinueRelease: (releaseId: number, selection: WatchInitialSelection) => void
}

function buildFilterSummaryChips(filter: ReleaseFilterRequest): string[] {
  const chips: string[] = []

  if (filter.country) {
    chips.push(`Страна: ${filter.country}`)
  }

  if (filter.category_id != null) {
    const label = CATEGORY_OPTIONS.find((item) => item.value === filter.category_id)?.label
    if (label) chips.push(`Категория: ${label}`)
  }

  if (filter.status_id != null) {
    const label = STATUS_OPTIONS.find((item) => item.value === filter.status_id)?.label
    if (label) chips.push(`Статус: ${label}`)
  }

  if (filter.season != null && SEASON_LABELS[filter.season]) {
    chips.push(`Сезон: ${SEASON_LABELS[filter.season]}`)
  }

  if (filter.start_year != null || filter.end_year != null) {
    const from = filter.start_year ?? '...'
    const to = filter.end_year ?? '...'
    chips.push(`Года: ${from}–${to}`)
  }

  if (filter.genres && filter.genres.length > 0) {
    chips.push(`Жанры: ${filter.genres.join(', ')}`)
  }

  if (filter.age_ratings && filter.age_ratings.length > 0) {
    const labels = filter.age_ratings
      .map((id) => AGE_RATING_OPTIONS.find((item) => item.value === id)?.label)
      .filter((item): item is string => Boolean(item))
    if (labels.length > 0) {
      chips.push(`Возраст: ${labels.join(', ')}`)
    }
  }

  if (filter.sort != null && filter.sort !== 0) {
    const label = SORT_OPTIONS.find((item) => item.value === filter.sort)?.label
    if (label) chips.push(`Сортировка: ${label}`)
  }

  return chips
}

export function HomePage({
  activeTab,
  customFilter,
  onSelectTab,
  onOpenFilter,
  onResetFilter,
  onSelectRelease,
  onOpenReleaseById,
  onContinueRelease
}: HomePageProps): React.JSX.Element {
  const activePreset = useMemo(
    () => HOME_TAB_PRESETS.find((preset) => preset.id === activeTab) ?? HOME_TAB_PRESETS[0],
    [activeTab]
  )

  const effectiveFilter = customFilter ?? activePreset.filter
  const activeFilterCount = countActiveFilterFields(customFilter)
  const filterChips = useMemo(
    () => (customFilter ? buildFilterSummaryChips(customFilter) : []),
    [customFilter]
  )

  const query = useFilterReleases(effectiveFilter)
  const releases = useMemo(() => flattenUniqueReleases(query.data?.pages), [query.data?.pages])

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
            {HOME_TAB_PRESETS.map((tab) => {
              const isSelected = !customFilter && tab.id === activeTab

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#4A4259] text-white'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {customFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Сбросить
              </button>
            )}

            <button
              type="button"
              onClick={onOpenFilter}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                customFilter
                  ? 'bg-[#4A4259] text-white hover:bg-[#584E6A]'
                  : 'border border-white/[0.08] bg-[#18181B] text-zinc-200 hover:bg-[#222226]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Фильтр</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {filterChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#18181B] px-2.5 py-1 text-[11px] text-zinc-300"
              >
                {chip}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <ContinueBanner onOpenRelease={onOpenReleaseById} onContinueRelease={onContinueRelease} />

        <CatalogGrid
          releases={releases}
          isLoading={query.isPending}
          isError={query.isError}
          errorMessage={query.error?.message}
          hasNextPage={Boolean(query.hasNextPage)}
          isFetchingNextPage={query.isFetchingNextPage}
          emptyTitle="Ничего не найдено"
          emptyDescription="Попробуйте изменить параметры фильтра или выбрать другую вкладку."
          onRetry={() => {
            void query.refetch()
          }}
          onLoadMore={() => {
            void query.fetchNextPage()
          }}
          onSelectRelease={onSelectRelease}
        />
      </div>
    </div>
  )
}
