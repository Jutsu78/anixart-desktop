import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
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
import { PILL_SPRING, TAB_CONTENT_TRANSITION, TAB_CONTENT_VARIANTS } from '../utils/motion'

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
  const [slideDirection, setSlideDirection] = useState(0)
  const shouldReduceMotion = useReducedMotion()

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

  const handleSelectTab = (nextTab: HomeTabId): void => {
    const prevIndex = HOME_TAB_PRESETS.findIndex((preset) => preset.id === activeTab)
    const nextIndex = HOME_TAB_PRESETS.findIndex((preset) => preset.id === nextTab)
    if (prevIndex !== -1 && nextIndex !== -1 && prevIndex !== nextIndex) {
      setSlideDirection(nextIndex > prevIndex ? 1 : -1)
    } else {
      setSlideDirection(0)
    }
    onSelectTab(nextTab)
  }

  const effectiveDirection = shouldReduceMotion ? 0 : slideDirection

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
                  data-dark-surface={isSelected ? 'true' : undefined}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                    isSelected
                      ? 'text-white'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="home-tab-pill"
                      transition={PILL_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#4A4259]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {customFilter && (
              <button
                type="button"
                onClick={onResetFilter}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-all hover:bg-[#222226] hover:text-white active:scale-[0.98]"
              >
                <X className="h-3.5 w-3.5" />
                Сбросить
              </button>
            )}

            <button
              type="button"
              onClick={onOpenFilter}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all active:scale-[0.98] ${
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

      <div className="flex-1 overflow-x-hidden overflow-y-auto px-6 py-5">
        <ContinueBanner onOpenRelease={onOpenReleaseById} onContinueRelease={onContinueRelease} />

        <AnimatePresence mode="wait" initial={false} custom={effectiveDirection}>
          <motion.div
            key={customFilter ? `custom-${filterChips.join('|')}` : activeTab}
            custom={effectiveDirection}
            variants={TAB_CONTENT_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={TAB_CONTENT_TRANSITION}
          >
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
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
