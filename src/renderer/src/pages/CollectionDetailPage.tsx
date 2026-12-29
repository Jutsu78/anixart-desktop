import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Calendar,
  Layers,
  Lock,
  MessageCircle,
  RefreshCw,
  User
} from 'lucide-react'
import type { Release } from '@shared/types/release'
import { CatalogGrid } from '../components/CatalogGrid'
import { flattenUniqueReleases } from '../hooks/useCatalog'
import {
  useCollectionDetails,
  useCollectionReleases,
  useToggleCollectionFavorite
} from '../hooks/useDiscover'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'
import { formatApiText, formatRussianCompact, formatUnixDate, pluralize } from '../utils/format'

interface CollectionDetailPageProps {
  collectionId: number
  isAuthenticated: boolean
  onBack: () => void
  onOpenAuth: () => void
  onOpenRelease: (releaseId: number) => void
  onOpenProfile: (profileId: number) => void
}

export function CollectionDetailPage({
  collectionId,
  isAuthenticated,
  onBack,
  onOpenAuth,
  onOpenRelease,
  onOpenProfile
}: CollectionDetailPageProps): React.JSX.Element {
  const [coverError, setCoverError] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const [actionHint, setActionHint] = useState<string | null>(null)

  const detailsQuery = useCollectionDetails(collectionId)
  const releasesQuery = useCollectionReleases(collectionId)
  const toggleFavorite = useToggleCollectionFavorite()

  const releases = useMemo(
    () => flattenUniqueReleases(releasesQuery.data?.pages),
    [releasesQuery.data?.pages]
  )

  const details = detailsQuery.data
  const collection = details?.collection ?? null

  const statusBreakdown = useMemo(() => {
    if (!details) {
      return []
    }
    return [
      {
        label: BOOKMARK_STATUS_STYLES[1].label,
        count: details.watching_count || 0,
        color: BOOKMARK_STATUS_STYLES[1].color
      },
      {
        label: BOOKMARK_STATUS_STYLES[2].label,
        count: details.plan_count || 0,
        color: BOOKMARK_STATUS_STYLES[2].color
      },
      {
        label: BOOKMARK_STATUS_STYLES[3].label,
        count: details.completed_count || 0,
        color: BOOKMARK_STATUS_STYLES[3].color
      },
      {
        label: BOOKMARK_STATUS_STYLES[4].label,
        count: details.hold_on_count || 0,
        color: BOOKMARK_STATUS_STYLES[4].color
      },
      {
        label: BOOKMARK_STATUS_STYLES[5].label,
        count: details.dropped_count || 0,
        color: BOOKMARK_STATUS_STYLES[5].color
      }
    ].filter((item) => item.count > 0)
  }, [details])

  const totalBreakdown = useMemo(
    () => statusBreakdown.reduce((sum, item) => sum + item.count, 0),
    [statusBreakdown]
  )

  if (detailsQuery.isPending) {
    return (
      <div className="flex h-full flex-col overflow-y-auto px-6 py-6">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#222226]"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад
          </button>
          <div className="h-56 animate-pulse rounded-3xl border border-white/[0.08] bg-[#18181B]" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }, (_, idx) => (
              <div
                key={idx}
                className="h-44 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (detailsQuery.isError || !collection) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-400" />
          <h2 className="mt-3 text-base font-semibold text-white">
            Не удалось загрузить коллекцию
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            {detailsQuery.error?.message || 'Коллекция не найдена или удалена.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31]"
            >
              Назад
            </button>
            <button
              type="button"
              onClick={() => {
                void detailsQuery.refetch()
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Повторить
            </button>
          </div>
        </div>
      </div>
    )
  }

  const descriptionText = formatApiText(collection.description)
  const totalReleases =
    collection.release_count ?? releasesQuery.data?.pages[0]?.total_count ?? releases.length

  const handleToggleFavorite = (): void => {
    if (!isAuthenticated) {
      onOpenAuth()
      return
    }
    setActionHint(null)
    toggleFavorite.mutate(
      { collectionId: collection.id, isFavorite: !collection.is_favorite },
      {
        onError: (err) => setActionHint(err.message)
      }
    )
  }

  const handleSelectRelease = (release: Release): void => {
    onOpenRelease(release.id)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="relative overflow-hidden border-b border-white/[0.08]">
          {collection.image && !coverError && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={collection.image}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full scale-110 object-cover opacity-20 blur-3xl"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0E0E10]/70 via-[#0E0E10]/85 to-[#0E0E10]" />
            </div>
          )}

          <div className="relative mx-auto max-w-6xl px-6 py-6">
            <div className="mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B]/90 px-4 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Назад
              </button>
              <span className="text-xs text-zinc-500">Коллекция #{collection.id}</span>
            </div>

            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#222226] shadow-2xl md:w-80">
                {collection.image && !coverError ? (
                  <img
                    src={collection.image}
                    alt={collection.title}
                    referrerPolicy="no-referrer"
                    onError={() => setCoverError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-600">
                    <Layers className="h-10 w-10" />
                  </div>
                )}
                {collection.is_private && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 backdrop-blur-sm">
                    <Lock className="h-3 w-3" />
                    Приватная
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-4">
                <div>
                  <h1 className="text-2xl leading-tight font-bold text-white">
                    {collection.title}
                  </h1>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400">
                    {collection.creator && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile(collection.creator!.id)}
                        className="inline-flex cursor-pointer items-center gap-2 text-zinc-200 transition-colors hover:text-white hover:underline"
                      >
                        <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-500">
                          {collection.creator.avatar && !avatarError ? (
                            <img
                              src={collection.creator.avatar}
                              alt={collection.creator.login}
                              referrerPolicy="no-referrer"
                              onError={() => setAvatarError(true)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <span className="font-medium">{collection.creator.login}</span>
                      </button>
                    )}

                    <span>{pluralize(totalReleases, 'релиз', 'релиза', 'релизов')}</span>

                    <span className="inline-flex items-center gap-1">
                      <Bookmark className="h-3.5 w-3.5" />
                      {formatRussianCompact(Math.max(0, collection.favorites_count))}
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {formatRussianCompact(Math.max(0, collection.comment_count))}
                    </span>

                    {collection.creation_date > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatUnixDate(collection.creation_date)}
                      </span>
                    )}
                  </div>
                </div>

                {descriptionText && (
                  <p className="text-sm leading-relaxed whitespace-pre-line text-zinc-300">
                    {descriptionText}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={toggleFavorite.isPending}
                    onClick={handleToggleFavorite}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      collection.is_favorite
                        ? 'border-amber-500/45 bg-amber-500/20 text-amber-300 hover:bg-amber-500/25'
                        : 'border-transparent bg-[#EAEAEA] text-[#111113] hover:bg-white'
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${collection.is_favorite ? 'fill-current text-[#F59E0B]' : ''}`}
                    />
                    {collection.is_favorite ? 'В избранном' : 'В избранное'}
                  </button>
                </div>

                {actionHint && <p className="text-xs text-red-300">{actionHint}</p>}

                {totalBreakdown > 0 && (
                  <div className="max-w-lg space-y-2 pt-1">
                    <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.08]">
                      {statusBreakdown.map((item) => (
                        <div
                          key={item.label}
                          style={{
                            width: `${(item.count / totalBreakdown) * 100}%`,
                            backgroundColor: item.color
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-400">
                      {statusBreakdown.map((item) => (
                        <span key={item.label} className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.label}: <strong className="text-zinc-200">{item.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-6 py-6">
          <CatalogGrid
            releases={releases}
            isLoading={releasesQuery.isPending}
            isError={releasesQuery.isError}
            errorMessage={releasesQuery.error?.message}
            hasNextPage={Boolean(releasesQuery.hasNextPage)}
            isFetchingNextPage={releasesQuery.isFetchingNextPage}
            emptyTitle="В коллекции пока нет релизов"
            emptyDescription="Автор ещё не добавил аниме в эту подборку."
            onRetry={() => {
              void releasesQuery.refetch()
            }}
            onLoadMore={() => {
              void releasesQuery.fetchNextPage()
            }}
            onSelectRelease={handleSelectRelease}
          />
        </div>
      </div>
    </div>
  )
}
