import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  Bookmark,
  Check,
  Clock,
  Film,
  Layers,
  Loader2,
  LogIn,
  RefreshCw,
  Shuffle,
  Star,
  Trash2,
  User
} from 'lucide-react'
import type { BookmarkListStatus, BookmarkSort, CollectionItem } from '@shared/types/auth'
import type { Release } from '@shared/types/release'
import { CatalogGrid } from '../components/CatalogGrid'
import {
  useBookmarkList,
  useFavoriteCollections,
  useFavoritesList,
  useHistoryList,
  useRemoveFromHistory
} from '../hooks/useBookmarks'
import { flattenUniqueReleases } from '../hooks/useCatalog'
import { BOOKMARK_STATUS_STYLES, type BookmarkStatusId } from '../styles/theme'
import { formatHistoryTime, pluralize } from '../utils/format'

interface BookmarksPageProps {
  isAuthenticated: boolean
  activeTab: BookmarksTabId
  onSelectTab: (tab: BookmarksTabId) => void
  onOpenAuth: () => void
  onSelectRelease: (release: Release) => void
}

export type BookmarksTabId =
  | 'collections'
  | 'history'
  | 'favorites'
  | 'watching'
  | 'planned'
  | 'completed'
  | 'hold'
  | 'dropped'

interface BookmarksTabDef {
  id: BookmarksTabId
  label: string
  statusId?: BookmarkListStatus
}

const BOOKMARKS_TABS: readonly BookmarksTabDef[] = [
  { id: 'collections', label: 'Коллекции' },
  { id: 'history', label: 'История' },
  { id: 'favorites', label: 'Избранное' },
  { id: 'watching', label: 'Смотрю', statusId: 1 },
  { id: 'planned', label: 'В планах', statusId: 2 },
  { id: 'completed', label: 'Просмотрено', statusId: 3 },
  { id: 'hold', label: 'Отложено', statusId: 4 },
  { id: 'dropped', label: 'Брошено', statusId: 5 }
]

const BOOKMARK_SORT_OPTIONS: readonly { value: BookmarkSort; label: string }[] = [
  { value: 1, label: 'По добавлению (новые)' },
  { value: 2, label: 'По добавлению (старые)' },
  { value: 3, label: 'По году (новые)' },
  { value: 4, label: 'По году (старые)' },
  { value: 5, label: 'По алфавиту (А–Я)' },
  { value: 6, label: 'По алфавиту (Я–А)' }
]

function formatHistoryEpisodes(release: Release): string {
  const released = release.episodes_released
  const total = release.episodes_total
  if (released != null && total != null && released > 0 && released < total) {
    return `${released} из ${total} эп`
  }
  if (total != null && total > 0) {
    return `${total} эп`
  }
  if (released != null && released > 0) {
    return `${released} эп`
  }
  return '? эп'
}

interface HistoryCardProps {
  release: Release
  isRemoving: boolean
  onSelect: (release: Release) => void
  onRemove: (releaseId: number) => void
}

function HistoryCard({
  release,
  isRemoving,
  onSelect,
  onRemove
}: HistoryCardProps): React.JSX.Element {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setImageLoaded(true)
    }
  }, [])

  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const showRating = release.status?.id !== 3 && release.grade != null && release.grade > 0
  const bookmark =
    release.profile_list_status != null && release.profile_list_status in BOOKMARK_STATUS_STYLES
      ? BOOKMARK_STATUS_STYLES[release.profile_list_status as BookmarkStatusId]
      : null

  const epLabel =
    release.last_view_episode_name?.trim() ||
    release.last_view_episode?.name?.trim() ||
    (release.last_view_episode?.position != null
      ? `${release.last_view_episode.position} серия`
      : null)
  const typeName = release.last_view_episode_type_name?.trim() || null
  const episodeSummary = [epLabel, typeName].filter(Boolean).join(' • ') || 'Просмотр открыт'
  const watchedTimeText = formatHistoryTime(release.last_view_timestamp)

  return (
    <div className="group flex gap-3.5 rounded-2xl border border-white/[0.08] bg-[#18181B] p-3 transition-colors hover:border-white/[0.15] hover:bg-[#222226]">
      <button
        type="button"
        onClick={() => onSelect(release)}
        className="relative aspect-[2/3] w-[104px] shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#222226] sm:w-[112px]"
      >
        {!imageLoaded && !imageError && release.image && (
          <div className="absolute inset-0 animate-pulse bg-[#28282E]" />
        )}

        {release.image && !imageError ? (
          <img
            key={release.image}
            ref={handleImageRef}
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`h-full w-full object-cover transition-opacity duration-200 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-7 w-7" />
          </div>
        )}

        {bookmark && (
          <span
            className="absolute inset-x-1.5 bottom-1.5 truncate rounded-full px-2 py-0.5 text-center text-[10px] leading-tight font-semibold shadow-md"
            style={{ backgroundColor: bookmark.color, color: bookmark.textColor }}
          >
            {bookmark.badgeLabel}
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelect(release)}
              className="min-w-0 flex-1 cursor-pointer text-left"
            >
              <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold text-zinc-100 group-hover:text-white">
                {title}
              </h3>
            </button>

            <button
              type="button"
              disabled={isRemoving}
              onClick={() => onRemove(release.id)}
              title="Удалить из истории"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-red-500/15 hover:text-red-300 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-zinc-400">
            <span>{formatHistoryEpisodes(release)}</span>
            {showRating && release.grade != null && (
              <>
                <span className="text-zinc-600">•</span>
                <span className="inline-flex items-center gap-1 text-zinc-200">
                  {release.grade.toFixed(1)}
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                </span>
              </>
            )}
            {release.is_favorite && (
              <Bookmark className="ml-0.5 h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(release)}
          className="mt-3 flex cursor-pointer flex-col gap-1.5 text-left"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <Check className="h-3.5 w-3.5 shrink-0 text-[#E54D62]" />
            <span className="truncate">{episodeSummary}</span>
          </div>

          {watchedTimeText && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Clock className="h-3.5 w-3.5 shrink-0 text-teal-400" />
              <span className="truncate">{watchedTimeText}</span>
            </div>
          )}
        </button>
      </div>
    </div>
  )
}

interface CollectionCardProps {
  collection: CollectionItem
}

function CollectionCard({ collection }: CollectionCardProps): React.JSX.Element {
  const [coverError, setCoverError] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#18181B] transition-colors hover:border-white/[0.15] hover:bg-[#222226]">
      <div className="relative aspect-video w-full overflow-hidden bg-[#222226]">
        {collection.image && !coverError ? (
          <img
            src={collection.image}
            alt={collection.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setCoverError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Layers className="h-8 w-8" />
          </div>
        )}

        {collection.release_count != null && (
          <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-zinc-100 backdrop-blur-sm">
            {pluralize(collection.release_count, 'релиз', 'релиза', 'релизов')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h3 className="line-clamp-2 text-sm font-semibold text-white">{collection.title}</h3>
          {collection.description?.trim() && (
            <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
              {collection.description.trim()}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-500">
              {collection.creator?.avatar && !avatarError ? (
                <img
                  src={collection.creator.avatar}
                  alt={collection.creator.login}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-3 w-3" />
              )}
            </div>
            <span className="truncate">{collection.creator?.login || 'Автор'}</span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 text-zinc-400">
            <Bookmark className="h-3 w-3" />
            {collection.favorites_count}
          </span>
        </div>
      </div>
    </article>
  )
}

export function BookmarksPage({
  isAuthenticated,
  activeTab,
  onSelectTab,
  onOpenAuth,
  onSelectRelease
}: BookmarksPageProps): React.JSX.Element {
  const [sort, setSort] = useState<BookmarkSort>(1)

  const activeTabDef = useMemo(
    () => BOOKMARKS_TABS.find((tab) => tab.id === activeTab) ?? BOOKMARKS_TABS[3],
    [activeTab]
  )

  const listStatus: BookmarkListStatus = activeTabDef.statusId ?? 1
  const isListTab = activeTabDef.statusId !== undefined
  const isFavoritesTab = activeTab === 'favorites'
  const isHistoryTab = activeTab === 'history'
  const isCollectionsTab = activeTab === 'collections'

  const listQuery = useBookmarkList(listStatus, sort, isAuthenticated && isListTab)
  const favoritesQuery = useFavoritesList(sort, isAuthenticated && isFavoritesTab)
  const historyQuery = useHistoryList(isAuthenticated && isHistoryTab)
  const collectionsQuery = useFavoriteCollections(isAuthenticated && isCollectionsTab)
  const removeFromHistory = useRemoveFromHistory()

  const activeReleaseQuery = isFavoritesTab ? favoritesQuery : listQuery
  const listReleases = useMemo(
    () => flattenUniqueReleases(activeReleaseQuery.data?.pages),
    [activeReleaseQuery.data?.pages]
  )
  const historyReleases = useMemo(
    () => flattenUniqueReleases(historyQuery.data?.pages),
    [historyQuery.data?.pages]
  )
  const collections = useMemo(() => {
    const pages = collectionsQuery.data?.pages
    if (!pages) {
      return []
    }
    const seen = new Set<number>()
    const items: CollectionItem[] = []
    for (const page of pages) {
      for (const col of page.content) {
        if (!seen.has(col.id)) {
          seen.add(col.id)
          items.push(col)
        }
      }
    }
    return items
  }, [collectionsQuery.data?.pages])

  if (!isAuthenticated) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4">
          <h1 className="text-lg font-semibold text-white">Закладки</h1>
        </header>

        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#222226] text-zinc-200">
              <Bookmark className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-white">Войдите в аккаунт Anixart</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Закладки, избранное, история просмотров и коллекции синхронизируются с вашим аккаунтом
              и мобильным приложением.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {Object.values(BOOKMARK_STATUS_STYLES).map((status) => (
                <span
                  key={status.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 text-xs font-medium text-zinc-200"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  {status.label}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-2.5 text-sm font-semibold text-[#111113] transition-colors hover:bg-white"
            >
              <LogIn className="h-4 w-4" />
              Войти в аккаунт
            </button>
          </div>
        </div>
      </div>
    )
  }

  const totalCount = activeReleaseQuery.data?.pages[0]?.total_count ?? listReleases.length

  const handleOpenRandom = (): void => {
    if (listReleases.length === 0) {
      return
    }
    const index = Math.floor(Math.random() * listReleases.length)
    onSelectRelease(listReleases[index])
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 space-y-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-3.5 backdrop-blur-md">
        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
          {BOOKMARKS_TABS.map((tab) => {
            const isSelected = tab.id === activeTab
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

        {(isListTab || isFavoritesTab) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-400">
              {totalCount.toLocaleString('ru-RU')} всего
            </span>

            <div className="flex items-center gap-2">
              <select
                value={sort}
                onChange={(event) => setSort(Number(event.target.value) as BookmarkSort)}
                aria-label="Сортировка списка"
                className="cursor-pointer rounded-full border border-white/[0.08] bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-[#4A4259]"
              >
                {BOOKMARK_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#18181B] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={listReleases.length === 0}
                onClick={handleOpenRandom}
                title="Случайный релиз из списка"
                aria-label="Случайный релиз"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isListTab || isFavoritesTab ? (
          <CatalogGrid
            releases={listReleases}
            isLoading={activeReleaseQuery.isPending}
            isError={activeReleaseQuery.isError}
            errorMessage={activeReleaseQuery.error?.message}
            hasNextPage={Boolean(activeReleaseQuery.hasNextPage)}
            isFetchingNextPage={activeReleaseQuery.isFetchingNextPage}
            emptyTitle="Ой, а тут ничего нет!"
            emptyDescription={
              isFavoritesTab
                ? 'Добавляй любимые релизы в избранное, чтобы быстро возвращаться к ним.'
                : `В списке «${activeTabDef.label}» пока нет ни одного релиза.`
            }
            onRetry={() => {
              void activeReleaseQuery.refetch()
            }}
            onLoadMore={() => {
              void activeReleaseQuery.fetchNextPage()
            }}
            onSelectRelease={onSelectRelease}
          />
        ) : isHistoryTab ? (
          historyQuery.isPending ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-40 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                />
              ))}
            </div>
          ) : historyQuery.isError && historyReleases.length === 0 ? (
            <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
              <AlertCircle className="h-7 w-7 text-red-400" />
              <h2 className="mt-3 text-base font-semibold text-white">
                Не удалось загрузить историю
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">{historyQuery.error?.message}</p>
              <button
                type="button"
                onClick={() => {
                  void historyQuery.refetch()
                }}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-sm font-medium text-[#111113]"
              >
                <RefreshCw className="h-4 w-4" />
                Повторить
              </button>
            </div>
          ) : historyReleases.length === 0 ? (
            <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
              <h2 className="text-base font-semibold text-white">Ой, а тут ничего нет!</h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Здесь будут появляться просмотренные вами релизы и последние серии.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                {historyReleases.map((release) => (
                  <HistoryCard
                    key={release.id}
                    release={release}
                    isRemoving={removeFromHistory.isPending}
                    onSelect={onSelectRelease}
                    onRemove={(id) => removeFromHistory.mutate(id)}
                  />
                ))}
              </div>

              {historyQuery.hasNextPage && (
                <div className="flex justify-center pb-4">
                  <button
                    type="button"
                    disabled={historyQuery.isFetchingNextPage}
                    onClick={() => {
                      void historyQuery.fetchNextPage()
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:opacity-60"
                  >
                    {historyQuery.isFetchingNextPage ? (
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
        ) : collectionsQuery.isPending ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="h-60 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
              />
            ))}
          </div>
        ) : collectionsQuery.isError && collections.length === 0 ? (
          <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
            <AlertCircle className="h-7 w-7 text-red-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              Не удалось загрузить коллекции
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">{collectionsQuery.error?.message}</p>
            <button
              type="button"
              onClick={() => {
                void collectionsQuery.refetch()
              }}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-sm font-medium text-[#111113]"
            >
              <RefreshCw className="h-4 w-4" />
              Повторить
            </button>
          </div>
        ) : collections.length === 0 ? (
          <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-8 text-center">
            <h2 className="text-base font-semibold text-white">Ой, а тут ничего нет!</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Добавляй понравившиеся коллекции в избранное, чтобы не потерять
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {collections.map((collection) => (
                <CollectionCard key={collection.id} collection={collection} />
              ))}
            </div>

            {collectionsQuery.hasNextPage && (
              <div className="flex justify-center pb-4">
                <button
                  type="button"
                  disabled={collectionsQuery.isFetchingNextPage}
                  onClick={() => {
                    void collectionsQuery.fetchNextPage()
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:opacity-60"
                >
                  {collectionsQuery.isFetchingNextPage ? (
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
      </div>
    </div>
  )
}
