import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { ReleaseCard } from '../components/ReleaseCard'
import { flattenUniqueReleases, useFilterReleases } from '../hooks/useCatalog'
import { PILL_SPRING, TAB_CONTENT_TRANSITION, TAB_CONTENT_VARIANTS } from '../utils/motion'

type PopularTabId = 'ongoing' | 'completed' | 'movies' | 'ova'

interface PopularTabDef {
  id: PopularTabId
  label: string
  filter: ReleaseFilterRequest
}

const POPULAR_TABS: readonly PopularTabDef[] = [
  { id: 'ongoing', label: 'Онгоинги', filter: { status_id: 2, sort: 3 } },
  { id: 'completed', label: 'Завершенные', filter: { status_id: 1, sort: 3 } },
  { id: 'movies', label: 'Фильмы', filter: { category_id: 2, sort: 3 } },
  { id: 'ova', label: 'OVA', filter: { category_id: 3, sort: 3 } }
]

interface PopularPageProps {
  onBack: () => void
  onSelectRelease: (release: Release) => void
}

export function PopularPage({ onBack, onSelectRelease }: PopularPageProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<PopularTabId>('ongoing')
  const [slideDirection, setSlideDirection] = useState(0)
  const shouldReduceMotion = useReducedMotion()

  const currentTab = useMemo(
    () => POPULAR_TABS.find((tab) => tab.id === activeTab) ?? POPULAR_TABS[0],
    [activeTab]
  )

  const query = useFilterReleases(currentTab.filter)
  const releases = useMemo(() => flattenUniqueReleases(query.data?.pages), [query.data?.pages])

  const handleSelectTab = (nextTab: PopularTabId): void => {
    const prevIdx = POPULAR_TABS.findIndex((t) => t.id === activeTab)
    const nextIdx = POPULAR_TABS.findIndex((t) => t.id === nextTab)
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      setSlideDirection(nextIdx > prevIdx ? 1 : -1)
    } else {
      setSlideDirection(0)
    }
    setActiveTab(nextTab)
  }

  const effectiveDirection = shouldReduceMotion ? 0 : slideDirection

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 space-y-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-all hover:bg-[#222226] hover:text-white active:scale-[0.96]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-lg font-semibold text-white">Популярное</h1>
        </div>

        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
          {POPULAR_TABS.map((tab) => {
            const isSelected = tab.id === activeTab
            return (
              <button
                key={tab.id}
                type="button"
                data-dark-surface={isSelected ? 'true' : undefined}
                onClick={() => handleSelectTab(tab.id)}
                className={`relative shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                  isSelected
                    ? 'text-white'
                    : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="popular-tab-pill"
                    transition={PILL_SPRING}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[#4A4259]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </header>

      <div className="flex-1 overflow-x-hidden overflow-y-auto px-6 py-5">
        <AnimatePresence mode="wait" initial={false} custom={effectiveDirection}>
          <motion.div
            key={activeTab}
            custom={effectiveDirection}
            variants={TAB_CONTENT_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={TAB_CONTENT_TRANSITION}
          >
            {query.isPending ? (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {Array.from({ length: 8 }, (_, idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                  />
                ))}
              </div>
            ) : query.isError && releases.length === 0 ? (
              <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
                <AlertCircle className="h-7 w-7 text-red-400" />
                <h2 className="mt-3 text-base font-semibold text-white">
                  Не удалось загрузить популярное
                </h2>
                <p className="mt-1.5 text-sm text-zinc-400">{query.error?.message}</p>
                <button
                  type="button"
                  onClick={() => {
                    void query.refetch()
                  }}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Повторить
                </button>
              </div>
            ) : (
              <div className="space-y-6 pb-6">
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {releases.map((release, index) => {
                    const rank = index + 1
                    const rankTone =
                      rank === 1
                        ? 'text-amber-300'
                        : rank === 2
                          ? 'text-zinc-200'
                          : rank === 3
                            ? 'text-orange-300'
                            : 'text-zinc-500'

                    return (
                      <div key={release.id} className="flex items-stretch gap-3">
                        <div
                          className={`flex w-10 shrink-0 items-center justify-center text-2xl font-bold tabular-nums select-none ${rankTone}`}
                        >
                          {rank}
                        </div>
                        <div className="min-w-0 flex-1">
                          <ReleaseCard release={release} onSelect={onSelectRelease} />
                        </div>
                      </div>
                    )
                  })}
                </div>

                {query.hasNextPage && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={query.isFetchingNextPage}
                      onClick={() => {
                        void query.fetchNextPage()
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:opacity-60"
                    >
                      {query.isFetchingNextPage ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Загрузка...
                        </>
                      ) : (
                        'Загрузить ещё'
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
