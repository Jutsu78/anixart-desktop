import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  Film,
  History,
  Loader2,
  MoreVertical,
  Pencil,
  Play,
  RefreshCw,
  Settings,
  Star,
  ThumbsUp,
  User,
  Users
} from 'lucide-react'
import type { CollectionItem } from '@shared/types/auth'
import type { ProfileBadge, ProfileBadgeSection, ProfileDetails } from '@shared/types/profile'
import type { Release, ReleaseComment, ReleaseVideo } from '@shared/types/release'
import { CollectionCard } from '../components/CollectionCard'
import { FriendsModal, LoginHistoryModal } from '../components/ProfileModals'
import { ProfileStatsTab } from '../components/ProfileStatsTab'
import {
  useProfileBadgeCategory,
  useProfileBadges,
  useProfileCollections,
  useProfileComments,
  useProfileDetails,
  useProfileVideos,
  useProfileVotes,
  useRemoveProfileBadge,
  useSelectProfileBadge
} from '../hooks/useProfile'
import { formatRegisterDate, formatUnixDate, normalizeImageUrl, pluralize } from '../utils/format'
import {
  EASE_OUT_EXPO,
  PILL_SPRING,
  TAB_CONTENT_TRANSITION,
  TAB_CONTENT_VARIANTS
} from '../utils/motion'
import { isAllowedReleaseVideo } from '../utils/videoFilter'
import type { BookmarksTabId } from './BookmarksPage'

type ProfileTabId = 'stats' | 'votes' | 'collections' | 'comments' | 'videos' | 'badges'
type VoteSortMode = 'newest' | 'oldest' | 'rating' | 'star5' | 'star4' | 'star3' | 'star2' | 'star1'

interface ProfileTabDef {
  id: ProfileTabId
  label: string
}

const PROFILE_TABS: readonly ProfileTabDef[] = [
  { id: 'stats', label: 'Статистика' },
  { id: 'votes', label: 'Оценки' },
  { id: 'collections', label: 'Коллекции' },
  { id: 'comments', label: 'Комментарии' },
  { id: 'videos', label: 'Видео' },
  { id: 'badges', label: 'Значки' }
]

const VOTE_SORT_OPTIONS: readonly { id: VoteSortMode; label: string; apiSort: number }[] = [
  { id: 'newest', label: 'Сначала новые', apiSort: 1 },
  { id: 'oldest', label: 'Сначала старые', apiSort: 2 },
  { id: 'rating', label: 'По оценке', apiSort: 1 }
]

const VOTE_STAR_FILTERS: readonly { id: VoteSortMode; label: string; apiSort: number }[] = [
  { id: 'star5', label: '5 ★', apiSort: 3 },
  { id: 'star4', label: '4 ★', apiSort: 4 },
  { id: 'star3', label: '3 ★', apiSort: 5 },
  { id: 'star2', label: '2 ★', apiSort: 6 },
  { id: 'star1', label: '1 ★', apiSort: 7 }
]

const EMPTY_RELEASES: Release[] = []
const EMPTY_COLLECTIONS: CollectionItem[] = []
const EMPTY_COMMENTS: ReleaseComment[] = []
const EMPTY_VIDEOS: ReleaseVideo[] = []
const EMPTY_SECTIONS: ProfileBadgeSection[] = []

interface ProfilePageProps {
  profileId: number | null
  currentUserId: number | null
  isAuthenticated: boolean
  canGoBack: boolean
  onBack: () => void
  onOpenAuth: () => void
  onOpenEditProfile: () => void
  onOpenRelease: (releaseId: number) => void
  onOpenProfile: (profileId: number) => void
  onOpenCollection: (collectionId: number) => void
  onOpenBookmarks: (tab?: BookmarksTabId) => void
}

function getBadgeThumb(badge: ProfileBadge | null | undefined): string | null {
  if (!badge) {
    return null
  }
  return (
    badge.image_medium_url ||
    badge.image_url ||
    badge.image_preview_url ||
    badge.image_small_url ||
    badge.url ||
    null
  )
}

function getBadgeSmallIcon(badge: ProfileBadge | null | undefined): string | null {
  if (!badge) {
    return null
  }
  return badge.image_small_url || badge.image_medium_url || badge.image_url || badge.url || null
}

function getSocialUrl(platform: 'tg' | 'inst' | 'tt', raw: string): string {
  const trimmed = raw.trim()
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }
  const clean = trimmed.replace(/^@/, '')
  if (platform === 'tg') {
    return `https://t.me/${clean}`
  }
  if (platform === 'inst') {
    return `https://instagram.com/${clean}`
  }
  return `https://tiktok.com/@${clean}`
}

function resolveVoteApiSort(mode: VoteSortMode): number {
  const found =
    VOTE_SORT_OPTIONS.find((item) => item.id === mode) ??
    VOTE_STAR_FILTERS.find((item) => item.id === mode)
  return found?.apiSort ?? 1
}

interface VoteCardProps {
  release: Release
  onOpenRelease: (id: number) => void
}

function VoteCard({ release, onOpenRelease }: VoteCardProps): React.JSX.Element {
  const [imgError, setImgError] = useState(false)
  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const vote = release.my_vote ?? release.your_vote ?? 0
  const votedDate = release.voted_at ? formatUnixDate(release.voted_at) : ''

  return (
    <button
      type="button"
      onClick={() => onOpenRelease(release.id)}
      className="group flex cursor-pointer flex-col text-left"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#222226]">
        {release.image && !imgError ? (
          <img
            src={release.image}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-600">
            <Film className="h-7 w-7" />
          </div>
        )}
        {vote > 0 && (
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
            <Star className="h-3 w-3 text-amber-400" />
            {vote}
          </span>
        )}
      </div>
      <span className="mt-2 line-clamp-2 text-xs font-medium text-zinc-100 group-hover:text-white">
        {title}
      </span>
      {votedDate && <span className="mt-0.5 text-[11px] text-zinc-500">{votedDate}</span>}
    </button>
  )
}

interface ProfileVideoCardProps {
  video: ReleaseVideo
}

function ProfileVideoCard({ video }: ProfileVideoCardProps): React.JSX.Element {
  const [thumbError, setThumbError] = useState(false)
  const thumbUrl = normalizeImageUrl(video.image)
  const showImage = Boolean(thumbUrl) && !thumbError

  return (
    <a
      href={video.url}
      target="_blank"
      rel="noreferrer"
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#18181B] transition-colors hover:border-white/[0.16] hover:bg-[#222226]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#141417]">
        {showImage && thumbUrl && (
          <img
            src={thumbUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setThumbError(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        )}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity ${
            showImage ? 'bg-black/30 opacity-85 group-hover:opacity-100' : 'bg-[#141417]'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-black/70 text-white backdrop-blur-sm">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <span className="line-clamp-2 text-xs font-medium text-zinc-100">
          {video.title?.trim() || video.category?.name || 'Видео'}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
          {video.hosting?.name || 'Видео'}
          <ExternalLink className="h-3 w-3" />
        </span>
      </div>
    </a>
  )
}

interface ProfileCommentCardProps {
  comment: ReleaseComment
  isRevealed: boolean
  onReveal: (id: number) => void
  onOpenRelease: (releaseId: number) => void
}

function ProfileCommentCard({
  comment,
  isRevealed,
  onReveal,
  onOpenRelease
}: ProfileCommentCardProps): React.JSX.Element {
  const showSpoiler = comment.is_spoiler && !isRevealed
  const releaseTitle =
    comment.release?.title_ru?.trim() || comment.release?.title_original?.trim() || null
  const score = comment.likes_count

  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-4">
      {comment.release && releaseTitle && (
        <button
          type="button"
          onClick={() => onOpenRelease(comment.release!.id)}
          className="mb-2.5 inline-flex max-w-full cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
        >
          <span className="truncate">
            к релизу <span className="text-zinc-200">{releaseTitle}</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      )}

      {showSpoiler ? (
        <button
          type="button"
          onClick={() => onReveal(comment.id)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-left text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/15"
        >
          <span>Комментарий может содержать спойлер. Нажмите, чтобы прочитать</span>
          <Eye className="h-4 w-4 shrink-0" />
        </button>
      ) : (
        <p className="text-sm leading-relaxed whitespace-pre-line text-zinc-200">
          {comment.message}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
        <div className="flex items-center gap-2">
          <span>{formatUnixDate(comment.timestamp)}</span>
          {comment.is_edited && (
            <span className="inline-flex items-center gap-1 text-zinc-500" title="Изменено">
              <Pencil className="h-3 w-3" />
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            score > 0
              ? 'bg-[#4CAF50]/15 text-[#4CAF50]'
              : score < 0
                ? 'bg-red-500/15 text-red-400'
                : 'bg-[#222226] text-zinc-400'
          }`}
        >
          <ThumbsUp className="h-3 w-3" />
          {score > 0 ? `+${score}` : score}
        </span>
      </div>
    </article>
  )
}

interface EmptyTabStateProps {
  message?: string
}

function EmptyTabState({
  message = 'Нет данных для отображения'
}: EmptyTabStateProps): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-14 text-center">
      <p className="text-sm font-medium text-zinc-400">{message}</p>
    </div>
  )
}

interface ProfileBadgesTabProps {
  profile: ProfileDetails
  isOwnProfile: boolean
  onNotify: (msg: string) => void
}

function ProfileBadgesTab({
  profile,
  isOwnProfile,
  onNotify
}: ProfileBadgesTabProps): React.JSX.Element {
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null)
  const [viewMode, setViewMode] = useState<'owned' | 'catalog'>('owned')

  const badgesQuery = useProfileBadges(profile.id, true)
  const selectBadge = useSelectProfileBadge()
  const removeBadge = useRemoveProfileBadge()

  const activeBadgeId = profile.badge?.id ?? null
  const sections = badgesQuery.data?.sections ?? EMPTY_SECTIONS

  const selectedSection = useMemo(
    () => sections.find((sec) => sec.id === selectedSectionId) ?? null,
    [sections, selectedSectionId]
  )

  const shouldPaginateCategory =
    selectedSection !== null && selectedSection.count > selectedSection.content.length

  const categoryPageQuery = useProfileBadgeCategory(
    profile.id,
    selectedSectionId,
    shouldPaginateCategory
  )

  const allLoadedBadges = useMemo(() => {
    const data = badgesQuery.data
    if (!data) {
      const fallback: ProfileBadge[] = []
      if (profile.badge) {
        fallback.push(profile.badge)
      }
      for (const preview of profile.badges_preview ?? []) {
        if (!fallback.some((b) => b.id === preview.id)) {
          fallback.push(preview)
        }
      }
      return fallback
    }
    const seen = new Set<number>()
    const list: ProfileBadge[] = []
    const pushAll = (items: ProfileBadge[] | undefined): void => {
      if (!items) {
        return
      }
      for (const badge of items) {
        if (!seen.has(badge.id)) {
          seen.add(badge.id)
          list.push(badge)
        }
      }
    }
    pushAll(data.showcased)
    pushAll(data.recent)
    for (const section of data.sections ?? []) {
      pushAll(section.content)
    }
    if (profile.badge && !seen.has(profile.badge.id)) {
      list.unshift(profile.badge)
    }
    return list
  }, [badgesQuery.data, profile.badge, profile.badges_preview])

  const hasMixedOwnership = useMemo(() => {
    const hasTrue = allLoadedBadges.some((b) => b.is_owned === true)
    const hasFalse = allLoadedBadges.some((b) => b.is_owned === false)
    return hasTrue && hasFalse
  }, [allLoadedBadges])

  const ownedBadges = useMemo(() => {
    if (!hasMixedOwnership) {
      return allLoadedBadges
    }
    return allLoadedBadges.filter(
      (b) => b.is_owned === true || b.is_selected === true || b.id === activeBadgeId
    )
  }, [allLoadedBadges, hasMixedOwnership, activeBadgeId])

  const catalogBadges = useMemo(() => {
    if (!hasMixedOwnership) {
      return []
    }
    return allLoadedBadges.filter(
      (b) => b.is_owned === false && !b.is_selected && b.id !== activeBadgeId
    )
  }, [allLoadedBadges, hasMixedOwnership, activeBadgeId])

  const visibleBadges = useMemo(() => {
    if (hasMixedOwnership && viewMode === 'catalog') {
      return catalogBadges
    }
    if (selectedSection !== null) {
      if (shouldPaginateCategory && categoryPageQuery.data?.pages) {
        const seen = new Set<number>()
        const list: ProfileBadge[] = []
        for (const page of categoryPageQuery.data.pages) {
          for (const badge of page.content) {
            if (!seen.has(badge.id)) {
              seen.add(badge.id)
              list.push(badge)
            }
          }
        }
        return list
      }
      return selectedSection.content
    }
    return ownedBadges
  }, [
    hasMixedOwnership,
    viewMode,
    catalogBadges,
    selectedSection,
    shouldPaginateCategory,
    categoryPageQuery.data,
    ownedBadges
  ])

  const totalOwnedCount = badgesQuery.data?.total_count ?? profile.badge_count ?? ownedBadges.length

  const isBadgeOwned = (badge: ProfileBadge): boolean => {
    if (!hasMixedOwnership) {
      return true
    }
    return badge.is_owned === true || badge.is_selected === true || badge.id === activeBadgeId
  }

  const handleBadgeClick = (badge: ProfileBadge): void => {
    if (!isOwnProfile) {
      return
    }
    const isEquipped = badge.id === activeBadgeId || Boolean(badge.is_selected)
    if (isEquipped) {
      removeBadge.mutate(undefined, {
        onSuccess: () => onNotify('Значок снят с профиля'),
        onError: (err) => onNotify(err.message)
      })
      return
    }
    if (!isBadgeOwned(badge)) {
      onNotify('Этот значок ещё не получен')
      return
    }
    selectBadge.mutate(badge.id, {
      onSuccess: () => onNotify(`Установлен значок «${badge.name}»`),
      onError: (err) => onNotify(err.message)
    })
  }

  if (badgesQuery.isPending && allLoadedBadges.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, idx) => (
          <div
            key={idx}
            className="h-36 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
          />
        ))}
      </div>
    )
  }

  if (allLoadedBadges.length === 0) {
    return <EmptyTabState />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {hasMixedOwnership ? (
            <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#18181B] p-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode('owned')
                  setSelectedSectionId(null)
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'owned'
                    ? 'bg-[#4A4259] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Полученные ({ownedBadges.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('catalog')
                  setSelectedSectionId(null)
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'catalog'
                    ? 'bg-[#4A4259] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Каталог ({catalogBadges.length})
              </button>
            </div>
          ) : sections.length > 1 ? (
            <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
              <button
                type="button"
                onClick={() => setSelectedSectionId(null)}
                className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedSectionId === null
                    ? 'bg-[#4A4259] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Полученные ({totalOwnedCount})
              </button>
              {sections.map((section) => {
                const label = section.title?.trim() || 'Другие'
                const isSelected = selectedSectionId === section.id
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setSelectedSectionId(section.id)}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      isSelected ? 'bg-[#4A4259] text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {label} ({section.count})
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="rounded-full border border-white/[0.08] bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-zinc-200">
              Полученные ({totalOwnedCount})
            </span>
          )}
        </div>

        {isOwnProfile && activeBadgeId !== null && (
          <button
            type="button"
            disabled={removeBadge.isPending}
            onClick={() => {
              removeBadge.mutate(undefined, {
                onSuccess: () => onNotify('Значок снят с профиля'),
                onError: (err) => onNotify(err.message)
              })
            }}
            className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#2B2B31] hover:text-white disabled:opacity-50"
          >
            Снять активный значок
          </button>
        )}
      </div>

      {shouldPaginateCategory && categoryPageQuery.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }, (_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visibleBadges.map((badge) => {
            const iconUrl = getBadgeThumb(badge)
            const isEquipped = badge.id === activeBadgeId || Boolean(badge.is_selected)
            const owned = isBadgeOwned(badge)
            const canToggle = isOwnProfile && (owned || isEquipped)

            return (
              <button
                key={badge.id}
                type="button"
                disabled={selectBadge.isPending || removeBadge.isPending}
                onClick={() => handleBadgeClick(badge)}
                title={badge.description || badge.name}
                className={`relative flex flex-col items-center rounded-2xl border p-4 text-center transition-colors ${
                  isEquipped
                    ? 'border-[#7C6BA8] bg-[#4A4259]/30 shadow-md'
                    : 'border-white/[0.08] bg-[#18181B] hover:border-white/[0.18] hover:bg-[#222226]'
                } ${canToggle ? 'cursor-pointer' : 'cursor-default'} ${
                  !owned && !isEquipped ? 'opacity-55' : ''
                }`}
              >
                {isEquipped && (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#4A4259] px-2 py-0.5 text-[10px] font-semibold text-white">
                    <Check className="h-3 w-3" />
                    Выбран
                  </span>
                )}

                <div className="mt-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#222226]">
                  {iconUrl ? (
                    <img
                      src={iconUrl}
                      alt={badge.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 object-contain"
                    />
                  ) : (
                    <Award className="h-6 w-6 text-zinc-500" />
                  )}
                </div>

                <span className="mt-2.5 line-clamp-2 text-xs font-semibold text-zinc-100">
                  {badge.name}
                </span>
                {badge.description && (
                  <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-400">
                    {badge.description}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {shouldPaginateCategory && categoryPageQuery.hasNextPage && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={categoryPageQuery.isFetchingNextPage}
            onClick={() => {
              void categoryPageQuery.fetchNextPage()
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226] disabled:opacity-60"
          >
            {categoryPageQuery.isFetchingNextPage ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Загрузка...
              </>
            ) : (
              'Показать ещё'
            )}
          </button>
        </div>
      )}
    </div>
  )
}

export function ProfilePage({
  profileId,
  currentUserId,
  isAuthenticated,
  canGoBack,
  onBack,
  onOpenAuth,
  onOpenEditProfile,
  onOpenRelease,
  onOpenProfile,
  onOpenCollection,
  onOpenBookmarks
}: ProfilePageProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('stats')
  const [tabDirection, setTabDirection] = useState(0)
  const [voteSortMode, setVoteSortMode] = useState<VoteSortMode>('newest')
  const shouldReduceMotion = useReducedMotion()
  const [avatarError, setAvatarError] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<number>>(() => new Set())
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (message: string): void => {
    setToast(message)
  }

  useEffect(() => {
    if (!toast) {
      return
    }
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const profileQuery = useProfileDetails(profileId, profileId !== null)
  const profile = profileQuery.data?.profile ?? null
  const isOwnProfile = Boolean(
    profileQuery.data?.is_my_profile ||
    (isAuthenticated && currentUserId !== null && profileId === currentUserId)
  )

  const voteApiSort = resolveVoteApiSort(voteSortMode)
  const votesQuery = useProfileVotes(
    profileId,
    voteApiSort,
    activeTab === 'votes' && profile !== null
  )
  const collectionsQuery = useProfileCollections(
    profileId,
    activeTab === 'collections' && profile !== null
  )
  const commentsQuery = useProfileComments(profileId, activeTab === 'comments' && profile !== null)
  const videosQuery = useProfileVideos(profileId, activeTab === 'videos' && profile !== null)

  const votedReleases = useMemo(() => {
    const pages = votesQuery.data?.pages
    if (!pages) {
      if (votesQuery.isError && profile?.votes && profile.votes.length > 0) {
        return profile.votes
      }
      return EMPTY_RELEASES
    }
    const seen = new Set<number>()
    const list: Release[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    if (voteSortMode === 'rating') {
      list.sort((a, b) => {
        const voteDiff = (b.my_vote ?? b.your_vote ?? 0) - (a.my_vote ?? a.your_vote ?? 0)
        if (voteDiff !== 0) {
          return voteDiff
        }
        return (b.voted_at ?? 0) - (a.voted_at ?? 0)
      })
    }
    return list
  }, [votesQuery.data?.pages, votesQuery.isError, profile?.votes, voteSortMode])

  const collections = useMemo(() => {
    const pages = collectionsQuery.data?.pages
    if (!pages) {
      return EMPTY_COLLECTIONS
    }
    const seen = new Set<number>()
    const list: CollectionItem[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [collectionsQuery.data?.pages])

  const comments = useMemo(() => {
    const pages = commentsQuery.data?.pages
    if (!pages) {
      return EMPTY_COMMENTS
    }
    const seen = new Set<number>()
    const list: ReleaseComment[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!item.is_deleted && !seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [commentsQuery.data?.pages])

  const videos = useMemo(() => {
    const pages = videosQuery.data?.pages
    if (!pages) {
      return EMPTY_VIDEOS
    }
    const seen = new Set<number>()
    const list: ReleaseVideo[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (isAllowedReleaseVideo(item) && !seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [videosQuery.data?.pages])

  if (profileId === null) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4">
          <h1 className="text-lg font-semibold text-white">Профиль</h1>
        </header>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#222226] text-zinc-200">
              <User className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-white">Вы не авторизованы</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Войдите в аккаунт Anixart, чтобы открыть свой профиль, статистику, значки и настройки.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-5 cursor-pointer rounded-full bg-[#EAEAEA] px-6 py-2.5 text-sm font-semibold text-[#111113] transition-colors hover:bg-white"
            >
              Войти в аккаунт
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (profileQuery.isPending) {
    return (
      <div className="flex h-full flex-col overflow-y-auto px-6 py-6">
        <div className="mx-auto w-full max-w-5xl space-y-5">
          {canGoBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-1.5 text-xs font-medium text-zinc-200 hover:bg-[#222226]"
            >
              <ArrowLeft className="h-4 w-4" />
              Назад
            </button>
          )}
          <div className="h-48 animate-pulse rounded-3xl border border-white/[0.08] bg-[#18181B]" />
          <div className="h-12 animate-pulse rounded-full border border-white/[0.08] bg-[#18181B]" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]" />
            <div className="h-72 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]" />
          </div>
        </div>
      </div>
    )
  }

  if (profileQuery.isError || !profile) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-400" />
          <h2 className="mt-3 text-base font-semibold text-white">Не удалось загрузить профиль</h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            {profileQuery.error?.message || 'Профиль не найден или недоступен.'}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {canGoBack && (
              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31]"
              >
                Назад
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                void profileQuery.refetch()
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Повторить
            </button>
          </div>
        </div>
      </div>
    )
  }

  const badgeIcon = getBadgeSmallIcon(profile.badge)
  const registerText = formatRegisterDate(profile.register_date)
  const socialLinks = [
    profile.tg_page?.trim()
      ? {
          key: 'tg',
          label: 'Telegram',
          value: profile.tg_page.trim(),
          href: getSocialUrl('tg', profile.tg_page)
        }
      : null,
    profile.discord_page?.trim()
      ? {
          key: 'discord',
          label: 'Discord',
          value: profile.discord_page.trim(),
          href: null
        }
      : null,
    profile.tt_page?.trim()
      ? {
          key: 'tt',
          label: 'TikTok',
          value: profile.tt_page.trim(),
          href: getSocialUrl('tt', profile.tt_page)
        }
      : null,
    profile.inst_page?.trim()
      ? {
          key: 'inst',
          label: 'Instagram',
          value: profile.inst_page.trim(),
          href: getSocialUrl('inst', profile.inst_page)
        }
      : null
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  const handleCopyProfileLink = (): void => {
    setMenuOpen(false)
    const link = `https://anixart.tv/profile/${profile.id}`
    void navigator.clipboard
      .writeText(link)
      .then(() => showToast('Ссылка на профиль скопирована'))
      .catch(() => showToast('Не удалось скопировать ссылку'))
  }

  const handleRevealSpoiler = (id: number): void => {
    setRevealedSpoilers((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  const handleSelectProfileTab = (nextTab: ProfileTabId): void => {
    const prevIdx = PROFILE_TABS.findIndex((t) => t.id === activeTab)
    const nextIdx = PROFILE_TABS.findIndex((t) => t.id === nextTab)
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1)
    } else {
      setTabDirection(0)
    }
    setActiveTab(nextTab)
  }

  const effectiveTabDirection = shouldReduceMotion ? 0 : tabDirection

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-x-hidden overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-5xl space-y-5">
          {canGoBack && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Назад
              </button>
              <span className="text-xs text-zinc-500">ID #{profile.id}</span>
            </div>
          )}

          <section className="relative rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="relative h-24 w-24 shrink-0 self-center sm:self-auto">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/[0.1] bg-[#222226] text-zinc-500">
                  {profile.avatar && !avatarError ? (
                    <img
                      key={profile.avatar}
                      src={profile.avatar}
                      alt={profile.login}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10" />
                  )}
                </div>
                {profile.is_online && (
                  <span
                    title="В сети"
                    className="absolute right-1 bottom-1 h-4 w-4 rounded-full bg-[#4CAF50] ring-3 ring-[#18181B]"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h1 className="text-2xl font-bold text-white">{profile.login}</h1>
                    {badgeIcon && (
                      <img
                        src={badgeIcon}
                        alt={profile.badge?.name || ''}
                        title={profile.badge?.name || ''}
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 shrink-0 object-contain"
                      />
                    )}
                    {profile.roles &&
                      profile.roles.map((role) => (
                        <span
                          key={role.id}
                          style={{
                            borderColor: role.color ? `${role.color}66` : undefined,
                            color: role.color || undefined
                          }}
                          className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300"
                        >
                          {role.name}
                        </span>
                      ))}
                    {profile.rating_score != null && profile.rating_score > 0 && (
                      <span className="rounded-full border border-emerald-500/45 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        Ур. {profile.rating_score}
                      </span>
                    )}
                    {profile.is_sponsor && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                        Спонсор
                      </span>
                    )}
                  </div>

                  {registerText && (
                    <p className="mt-1 text-xs text-zinc-500">на проекте с {registerText}</p>
                  )}
                </div>

                <p className="text-sm text-zinc-300">
                  {profile.status?.trim() || (
                    <span className="text-zinc-500">Статус не установлен</span>
                  )}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                  {profile.friend_count > 0 ? (
                    <button
                      type="button"
                      onClick={() => setFriendsOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#222226] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#2B2B31] hover:text-white"
                    >
                      <Users className="h-3.5 w-3.5 text-zinc-400" />
                      <span>{pluralize(profile.friend_count, 'друг', 'друга', 'друзей')}</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 text-xs text-zinc-500">
                      <Users className="h-3.5 w-3.5" />
                      <span>Друзей пока нет • Качество важнее количества</span>
                    </div>
                  )}

                  {!profile.is_social_hidden &&
                    socialLinks.map((social) =>
                      social.href ? (
                        <a
                          key={social.key}
                          href={social.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 text-xs text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white"
                        >
                          <span>{social.label}</span>
                          <ExternalLink className="h-3 w-3 text-zinc-500" />
                        </a>
                      ) : (
                        <button
                          key={social.key}
                          type="button"
                          onClick={() => {
                            void navigator.clipboard
                              .writeText(social.value)
                              .then(() => showToast(`${social.label} скопирован: ${social.value}`))
                              .catch(() => showToast(social.value))
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 text-xs text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white"
                        >
                          <span>
                            {social.label}: {social.value}
                          </span>
                        </button>
                      )
                    )}
                </div>

                <div className="flex items-center justify-center gap-2.5 pt-1 sm:justify-start">
                  {isOwnProfile && (
                    <button
                      type="button"
                      onClick={onOpenEditProfile}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-[#2B2B31] sm:max-w-xs"
                    >
                      <Settings className="h-4 w-4 text-zinc-400" />
                      Редактировать профиль
                    </button>
                  )}

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuOpen((prev) => !prev)}
                      aria-label="Действия профиля"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#222226] text-zinc-200 transition-colors hover:bg-[#2B2B31] hover:text-white"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>

                    <AnimatePresence>
                      {menuOpen && (
                        <>
                          <div onClick={() => setMenuOpen(false)} className="fixed inset-0 z-20" />
                          <motion.div
                            initial={{ opacity: 0, y: -6, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.97 }}
                            transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                            className="absolute top-full right-0 z-30 mt-2 w-52 rounded-2xl border border-white/[0.1] bg-[#18181B] p-1.5 shadow-2xl"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setMenuOpen(false)
                                setHistoryOpen(true)
                              }}
                              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                            >
                              <History className="h-3.5 w-3.5 text-zinc-400" />
                              <span>История никнейма</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleCopyProfileLink}
                              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                            >
                              <Copy className="h-3.5 w-3.5 text-zinc-400" />
                              <span>Скопировать ссылку</span>
                            </button>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
            {PROFILE_TABS.map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-dark-surface={isSelected ? 'true' : undefined}
                  onClick={() => handleSelectProfileTab(tab.id)}
                  className={`relative shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                    isSelected
                      ? 'text-white'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="profile-tab-pill"
                      transition={PILL_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#4A4259]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>

          <AnimatePresence mode="wait" initial={false} custom={effectiveTabDirection}>
            <motion.div
              key={activeTab}
              custom={effectiveTabDirection}
              variants={TAB_CONTENT_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              transition={TAB_CONTENT_TRANSITION}
            >
              {activeTab === 'stats' && (
                <ProfileStatsTab
                  profile={profile}
                  isOwnProfile={isOwnProfile}
                  onOpenRelease={onOpenRelease}
                  onOpenBookmarks={onOpenBookmarks}
                />
              )}

              {activeTab === 'votes' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.08] bg-[#18181B] p-1">
                      {VOTE_SORT_OPTIONS.map((opt) => {
                        const isSelected = voteSortMode === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setVoteSortMode(opt.id)}
                            className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#4A4259] text-white'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                      <span className="mx-1 h-4 w-px bg-white/[0.08]" />
                      {VOTE_STAR_FILTERS.map((opt) => {
                        const isSelected = voteSortMode === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setVoteSortMode(opt.id)}
                            className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-[#4A4259] text-white'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>

                    {!votesQuery.isPending && votedReleases.length > 0 && (
                      <span className="text-xs font-medium text-zinc-400">
                        {votesQuery.hasNextPage
                          ? `${votedReleases.length}+ оценок`
                          : pluralize(votedReleases.length, 'оценка', 'оценки', 'оценок')}
                      </span>
                    )}
                  </div>

                  {votesQuery.isPending && votedReleases.length === 0 ? (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {Array.from({ length: 10 }, (_, idx) => (
                        <div
                          key={idx}
                          className="aspect-[2/3] animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                        />
                      ))}
                    </div>
                  ) : votedReleases.length === 0 ? (
                    <EmptyTabState
                      message={
                        !isOwnProfile && profile.is_stats_hidden
                          ? 'Пользователь скрыл свои оценки'
                          : 'Нет данных для отображения'
                      }
                    />
                  ) : (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {votedReleases.map((release) => (
                          <VoteCard
                            key={release.id}
                            release={release}
                            onOpenRelease={onOpenRelease}
                          />
                        ))}
                      </div>
                      {votesQuery.hasNextPage && (
                        <div className="flex justify-center">
                          <button
                            type="button"
                            disabled={votesQuery.isFetchingNextPage}
                            onClick={() => {
                              void votesQuery.fetchNextPage()
                            }}
                            className="inline-flex w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-[#222226] disabled:opacity-60"
                          >
                            {votesQuery.isFetchingNextPage ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Загрузка...
                              </>
                            ) : (
                              'Все оценки — показать ещё'
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'collections' &&
                (collectionsQuery.isPending ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-56 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                      />
                    ))}
                  </div>
                ) : collections.length === 0 ? (
                  <EmptyTabState
                    message={
                      !isOwnProfile && profile.is_counts_hidden
                        ? 'Пользователь скрыл свои коллекции'
                        : 'Нет данных для отображения'
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {collections.map((collection) => (
                        <CollectionCard
                          key={collection.id}
                          collection={collection}
                          onSelect={onOpenCollection}
                        />
                      ))}
                    </div>
                    {collectionsQuery.hasNextPage && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          disabled={collectionsQuery.isFetchingNextPage}
                          onClick={() => {
                            void collectionsQuery.fetchNextPage()
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226] disabled:opacity-60"
                        >
                          {collectionsQuery.isFetchingNextPage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Загрузка...
                            </>
                          ) : (
                            'Показать ещё'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {activeTab === 'comments' &&
                (commentsQuery.isPending ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-28 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                      />
                    ))}
                  </div>
                ) : comments.length === 0 ? (
                  <EmptyTabState
                    message={
                      !isOwnProfile && profile.is_counts_hidden
                        ? 'Пользователь скрыл свои комментарии'
                        : 'Нет данных для отображения'
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {comments.map((comment) => (
                      <ProfileCommentCard
                        key={comment.id}
                        comment={comment}
                        isRevealed={revealedSpoilers.has(comment.id)}
                        onReveal={handleRevealSpoiler}
                        onOpenRelease={onOpenRelease}
                      />
                    ))}
                    {commentsQuery.hasNextPage && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          disabled={commentsQuery.isFetchingNextPage}
                          onClick={() => {
                            void commentsQuery.fetchNextPage()
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226] disabled:opacity-60"
                        >
                          {commentsQuery.isFetchingNextPage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Загрузка...
                            </>
                          ) : (
                            'Показать ещё'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {activeTab === 'videos' &&
                (videosQuery.isPending ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-48 animate-pulse rounded-2xl border border-white/[0.08] bg-[#18181B]"
                      />
                    ))}
                  </div>
                ) : videos.length === 0 ? (
                  <EmptyTabState
                    message={
                      !isOwnProfile && profile.is_counts_hidden
                        ? 'Пользователь скрыл свои видео'
                        : 'Нет данных для отображения'
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {videos.map((video) => (
                        <ProfileVideoCard key={video.id} video={video} />
                      ))}
                    </div>
                    {videosQuery.hasNextPage && (
                      <div className="flex justify-center">
                        <button
                          type="button"
                          disabled={videosQuery.isFetchingNextPage}
                          onClick={() => {
                            void videosQuery.fetchNextPage()
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-6 py-2 text-xs font-medium text-zinc-200 hover:bg-[#222226] disabled:opacity-60"
                        >
                          {videosQuery.isFetchingNextPage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Загрузка...
                            </>
                          ) : (
                            'Показать ещё'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

              {activeTab === 'badges' && (
                <ProfileBadgesTab
                  profile={profile}
                  isOwnProfile={isOwnProfile}
                  onNotify={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="pointer-events-none fixed right-6 bottom-6 z-50 rounded-full border border-white/[0.12] bg-[#222226] px-4 py-2.5 text-xs font-medium text-white shadow-2xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <FriendsModal
        open={friendsOpen}
        profileId={profile.id}
        title={isOwnProfile ? 'Мои друзья' : `Друзья • ${profile.login}`}
        onClose={() => setFriendsOpen(false)}
        onOpenProfile={onOpenProfile}
      />

      <LoginHistoryModal
        open={historyOpen}
        profileId={profile.id}
        currentLogin={profile.login}
        onClose={() => setHistoryOpen(false)}
      />
    </div>
  )
}
