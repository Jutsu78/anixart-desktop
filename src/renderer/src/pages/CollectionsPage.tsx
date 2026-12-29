import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowLeft, Loader2, Plus, RefreshCw, Search, X } from 'lucide-react'
import type { CollectionItem } from '@shared/types/auth'
import type { CollectionSort } from '@shared/types/discover'
import { CollectionCard } from '../components/CollectionCard'
import { CreateCollectionModal } from '../components/CollectionModals'
import {
  flattenUniqueCollections,
  useCollectionHub,
  useCollectionsList,
  useSearchCollections
} from '../hooks/useDiscover'

const COLLECTION_SORT_OPTIONS: readonly { value: CollectionSort; label: string }[] = [
  { value: 3, label: 'Популярные за сезон' },
  { value: 4, label: 'Популярные за неделю' },
  { value: 2, label: 'Популярные за год' },
  { value: 1, label: 'Популярные за всё время' },
  { value: 5, label: 'Новые' }
]

const EMPTY_COLLECTIONS: CollectionItem[] = []

interface CollectionsPageProps {
  isAuthenticated: boolean
  onBack: () => void
  onOpenAuth: () => void
  onOpenCollection: (collectionId: number) => void
}

export function CollectionsPage({
  isAuthenticated,
  onBack,
  onOpenAuth,
  onOpenCollection
}: CollectionsPageProps): React.JSX.Element {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sort, setSort] = useState<CollectionSort>(3)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
    }, 400)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const isSearching = debouncedQuery.length > 0

  const hubQuery = useCollectionHub()
  const listQuery = useCollectionsList(sort, !isSearching)
  const searchQuery = useSearchCollections(debouncedQuery)

  const weeklyCollections = hubQuery.data?.weekly ?? EMPTY_COLLECTIONS
  const myCollections = hubQuery.data?.my ?? EMPTY_COLLECTIONS
  const recommendedCollections = hubQuery.data?.recommended ?? EMPTY_COLLECTIONS

  const catalogCollections = useMemo(
    () => flattenUniqueCollections(listQuery.data?.pages),
    [listQuery.data?.pages]
  )
  const searchResults = useMemo(
    () => flattenUniqueCollections(searchQuery.data?.pages),
    [searchQuery.data?.pages]
  )

  const totalCatalogCount = listQuery.data?.pages[0]?.total_count ?? catalogCollections.length

  const handleOpenCreate = (): void => {
    if (!isAuthenticated) {
      onOpenAuth()
      return
    }
    setCreateOpen(true)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <h1 className="text-lg font-semibold text-white">Коллекции</h1>

        <div className="relative ml-auto w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Поиск коллекций"
            className="w-full rounded-full border border-white/[0.08] bg-[#18181B] py-2 pr-9 pl-10 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-[#222226] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-6xl space-y-8 pb-8">
          {isSearching ? (
            searchQuery.isPending ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, idx) => (
                  <div
                    key={idx}
                    className="h-60 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                  />
                ))}
              </div>
            ) : searchQuery.isError ? (
              <div className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
                <AlertCircle className="h-7 w-7 text-red-400" />
                <p className="mt-3 text-sm text-zinc-300">{searchQuery.error?.message}</p>
                <button
                  type="button"
                  onClick={() => {
                    void searchQuery.refetch()
                  }}
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Повторить
                </button>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="mx-auto my-14 max-w-md rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-10 text-center">
                <h2 className="text-base font-semibold text-white">Ничего не найдено</h2>
                <p className="mt-1.5 text-sm text-zinc-400">
                  По запросу «{debouncedQuery}» коллекции не найдены.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {searchResults.map((col) => (
                    <CollectionCard key={col.id} collection={col} onSelect={onOpenCollection} />
                  ))}
                </div>

                {searchQuery.hasNextPage && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={searchQuery.isFetchingNextPage}
                      onClick={() => {
                        void searchQuery.fetchNextPage()
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 hover:bg-[#222226] disabled:opacity-60"
                    >
                      {searchQuery.isFetchingNextPage ? (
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
            )
          ) : (
            <>
              {weeklyCollections.length > 0 && (
                <section className="space-y-3.5">
                  <h2 className="text-base font-semibold text-white">Популярные за неделю</h2>
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {weeklyCollections.map((col) => (
                      <CollectionCard
                        key={col.id}
                        collection={col}
                        className="w-72 shrink-0"
                        onSelect={onOpenCollection}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">Созданные вами</h2>
                  {isAuthenticated && hubQuery.data && hubQuery.data.my_count > 0 && (
                    <span className="text-xs text-zinc-500">{hubQuery.data.my_count}</span>
                  )}
                </div>

                <div className="flex gap-4 overflow-x-auto pb-2">
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="mt-3 flex min-h-[212px] w-44 shrink-0 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/20 bg-[#18181B]/70 px-4 text-center transition-colors hover:border-[#4A4259] hover:bg-[#4A4259]/15"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#222226] text-zinc-200">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-semibold text-zinc-100">Новая</span>
                  </button>

                  {isAuthenticated &&
                    myCollections.map((col) => (
                      <CollectionCard
                        key={col.id}
                        collection={col}
                        className="w-72 shrink-0"
                        onSelect={onOpenCollection}
                      />
                    ))}
                </div>
              </section>

              {recommendedCollections.length > 0 && (
                <section className="space-y-3.5">
                  <h2 className="text-base font-semibold text-white">Под ваш вкус</h2>
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {recommendedCollections.map((col) => (
                      <CollectionCard
                        key={col.id}
                        collection={col}
                        showMatchPercent
                        className="w-72 shrink-0"
                        onSelect={onOpenCollection}
                      />
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold text-white">Все коллекции</h2>
                    {totalCatalogCount > 0 && (
                      <span className="text-xs font-medium text-zinc-500">
                        {totalCatalogCount.toLocaleString('ru-RU')} всего
                      </span>
                    )}
                  </div>

                  <select
                    value={sort}
                    onChange={(event) => setSort(Number(event.target.value) as CollectionSort)}
                    aria-label="Сортировка коллекций"
                    className="cursor-pointer rounded-full border border-white/[0.08] bg-[#18181B] px-4 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-[#4A4259]"
                  >
                    {COLLECTION_SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#18181B] text-white">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {listQuery.isPending ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-60 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                      />
                    ))}
                  </div>
                ) : listQuery.isError && catalogCollections.length === 0 ? (
                  <div className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
                    <AlertCircle className="h-7 w-7 text-red-400" />
                    <p className="mt-3 text-sm text-zinc-300">{listQuery.error?.message}</p>
                    <button
                      type="button"
                      onClick={() => {
                        void listQuery.refetch()
                      }}
                      className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Повторить
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {catalogCollections.map((col) => (
                        <CollectionCard key={col.id} collection={col} onSelect={onOpenCollection} />
                      ))}
                    </div>

                    {listQuery.hasNextPage && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          disabled={listQuery.isFetchingNextPage}
                          onClick={() => {
                            void listQuery.fetchNextPage()
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:opacity-60"
                        >
                          {listQuery.isFetchingNextPage ? (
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
              </section>
            </>
          )}
        </div>
      </div>

      <CreateCollectionModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={onOpenCollection}
      />
    </div>
  )
}
