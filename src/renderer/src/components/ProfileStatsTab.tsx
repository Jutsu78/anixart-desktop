import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronRight,
  Clock,
  Film,
  Heart,
  Loader2,
  Lock,
  MessageSquare,
  Pin,
  Tv,
  X
} from 'lucide-react'
import type { ProfileBlogArticle, ProfileDetails } from '@shared/types/profile'
import type { Release } from '@shared/types/release'
import { useHistoryList } from '../hooks/useBookmarks'
import { useAllPlaybackStates } from '../hooks/usePlayback'
import { useProfileBlog, useProfileBlogArticles } from '../hooks/useProfile'
import { FALLBACK_APP_SETTINGS, useAppSettings } from '../hooks/useSettings'
import type { BookmarksTabId } from '../pages/BookmarksPage'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'
import {
  formatApiText,
  formatDayMonthShort,
  formatFullRussianDate,
  formatPlayerTime,
  formatUnixDate,
  formatWatchedDuration,
  normalizeImageUrl,
  pluralize,
  toCalendarDayKey
} from '../utils/format'
import { EASE_OUT_EXPO } from '../utils/motion'

interface ProfileStatsTabProps {
  profile: ProfileDetails
  isOwnProfile: boolean
  onOpenRelease: (releaseId: number) => void
  onOpenBookmarks: (tab?: BookmarksTabId) => void
}

interface StatusArcSegment {
  key: BookmarksTabId
  label: string
  count: number
  color: string
  path: string
}

interface DayWatchedEntry {
  key: string
  releaseId: number
  title: string
  episodeLabel: string | null
  voiceoverName: string | null
  timeSec: number | null
  timestampMs: number
}

function polarPoint(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad)
  }
}

function buildArcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarPoint(cx, cy, r, startDeg)
  const end = polarPoint(cx, cy, r, endDeg)
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

function areConsecutiveCalendarDays(timestampsSec: number[]): boolean {
  if (timestampsSec.length <= 1) {
    return true
  }
  for (let i = 1; i < timestampsSec.length; i += 1) {
    const prev = new Date(timestampsSec[i - 1] * 1000)
    const curr = new Date(timestampsSec[i] * 1000)
    const prevMidnight = Date.UTC(prev.getFullYear(), prev.getMonth(), prev.getDate())
    const currMidnight = Date.UTC(curr.getFullYear(), curr.getMonth(), curr.getDate())
    const diffDays = Math.round((currMidnight - prevMidnight) / 86_400_000)
    if (diffDays !== 1) {
      return false
    }
  }
  return true
}

function extractEpisodeNumber(label: string | null | undefined): number | null {
  if (!label) {
    return null
  }
  const match = label.match(/\d+/)
  return match ? Number(match[0]) : null
}

interface RecentHistoryItemProps {
  release: Release
  onOpenRelease: (releaseId: number) => void
}

function RecentHistoryItem({ release, onOpenRelease }: RecentHistoryItemProps): React.JSX.Element {
  const [imgError, setImgError] = useState(false)
  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const epLabel =
    release.last_view_episode_name?.trim() ||
    release.last_view_episode?.name?.trim() ||
    (release.last_view_episode?.position != null
      ? `${release.last_view_episode.position} серия`
      : null)

  return (
    <button
      type="button"
      onClick={() => onOpenRelease(release.id)}
      className="group flex w-32 shrink-0 cursor-pointer flex-col text-left"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#222226]">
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
            <Film className="h-6 w-6" />
          </div>
        )}
        {epLabel && (
          <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-full bg-black/75 px-2 py-0.5 text-center text-[10px] font-medium text-zinc-100 backdrop-blur-sm">
            {epLabel}
          </span>
        )}
      </div>
      <span className="mt-2 line-clamp-2 text-xs font-medium text-zinc-200 group-hover:text-white">
        {title}
      </span>
    </button>
  )
}

interface WallArticleCardProps {
  article: ProfileBlogArticle
}

function extractArticleSummary(article: ProfileBlogArticle): {
  paragraphs: string[]
  imageUrl: string | null
} {
  const blocks = article.payload?.blocks ?? []
  const paragraphs: string[] = []
  let imageUrl: string | null = null

  for (const block of blocks) {
    const rawText = block.data?.text
    if (typeof rawText === 'string' && rawText.trim()) {
      const cleaned = formatApiText(rawText)
      if (cleaned) {
        paragraphs.push(cleaned)
      }
    }
    const candidateImg = block.data?.file?.url || block.data?.url
    if (!imageUrl && typeof candidateImg === 'string' && candidateImg.startsWith('http')) {
      imageUrl = normalizeImageUrl(candidateImg)
    }
  }

  return { paragraphs, imageUrl }
}

function WallArticleCard({ article }: WallArticleCardProps): React.JSX.Element {
  const [imageError, setImageError] = useState(false)
  const { paragraphs, imageUrl } = useMemo(() => extractArticleSummary(article), [article])
  const previewText = paragraphs.join('\n\n')

  return (
    <article className="rounded-2xl border border-white/[0.06] bg-[#222226]/55 p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          {article.is_pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#4A4259]/40 px-2 py-0.5 text-[11px] font-medium text-zinc-200">
              <Pin className="h-3 w-3" />
              Закреплено
            </span>
          )}
          <span>{formatUnixDate(article.creation_date)}</span>
        </div>
      </div>

      {previewText && (
        <p className="mt-2.5 line-clamp-6 text-sm leading-relaxed whitespace-pre-line text-zinc-200">
          {previewText}
        </p>
      )}

      {imageUrl && !imageError && (
        <div className="mt-3 overflow-hidden rounded-xl border border-white/[0.06] bg-[#18181B]">
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="max-h-72 w-full object-cover"
          />
        </div>
      )}

      <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <Heart className="h-3.5 w-3.5" />
          {article.vote_count}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" />
          {article.comment_count}
        </span>
      </div>
    </article>
  )
}

export function ProfileStatsTab({
  profile,
  isOwnProfile,
  onOpenRelease,
  onOpenBookmarks
}: ProfileStatsTabProps): React.JSX.Element {
  const [hoveredDynamicKey, setHoveredDynamicKey] = useState<string | null>(null)
  const [pinnedDynamicKey, setPinnedDynamicKey] = useState<string | null>(null)
  const dynamicsCardRef = useRef<HTMLElement | null>(null)

  const blogQuery = useProfileBlog(profile.id, true)
  const blogChannelId = blogQuery.data?.channel?.id ?? null
  const articlesQuery = useProfileBlogArticles(blogChannelId, blogChannelId !== null)
  const allPlaybackQuery = useAllPlaybackStates(isOwnProfile)
  const cloudHistoryQuery = useHistoryList(isOwnProfile)
  const appSettingsQuery = useAppSettings()
  const appSettings = appSettingsQuery.data ?? FALLBACK_APP_SETTINGS
  const watchTimeFormat = appSettings.profileWatchTimeFormat
  const resourceSaverMode = appSettings.resourceSaverMode

  useEffect(() => {
    if (!pinnedDynamicKey) {
      return
    }
    const handlePointerDown = (event: MouseEvent): void => {
      if (
        dynamicsCardRef.current &&
        event.target instanceof Node &&
        !dynamicsCardRef.current.contains(event.target)
      ) {
        setPinnedDynamicKey(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setPinnedDynamicKey(null)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [pinnedDynamicKey])

  const listItems = useMemo(
    () => [
      {
        key: 'watching' as BookmarksTabId,
        label: BOOKMARK_STATUS_STYLES[1].label,
        count: profile.watching_count || 0,
        color: BOOKMARK_STATUS_STYLES[1].color
      },
      {
        key: 'planned' as BookmarksTabId,
        label: BOOKMARK_STATUS_STYLES[2].label,
        count: profile.plan_count || 0,
        color: BOOKMARK_STATUS_STYLES[2].color
      },
      {
        key: 'completed' as BookmarksTabId,
        label: BOOKMARK_STATUS_STYLES[3].label,
        count: profile.completed_count || 0,
        color: BOOKMARK_STATUS_STYLES[3].color
      },
      {
        key: 'hold' as BookmarksTabId,
        label: BOOKMARK_STATUS_STYLES[4].label,
        count: profile.hold_on_count || 0,
        color: BOOKMARK_STATUS_STYLES[4].color
      },
      {
        key: 'dropped' as BookmarksTabId,
        label: BOOKMARK_STATUS_STYLES[5].label,
        count: profile.dropped_count || 0,
        color: BOOKMARK_STATUS_STYLES[5].color
      }
    ],
    [
      profile.watching_count,
      profile.plan_count,
      profile.completed_count,
      profile.hold_on_count,
      profile.dropped_count
    ]
  )

  const totalReleases = useMemo(
    () => listItems.reduce((sum, item) => sum + item.count, 0),
    [listItems]
  )

  const arcSegments = useMemo<StatusArcSegment[]>(() => {
    const active = listItems.filter((item) => item.count > 0)
    if (active.length === 0 || totalReleases <= 0) {
      return []
    }

    const cx = 120
    const cy = 114
    const r = 90
    const gapDeg = active.length > 1 ? 11 : 0
    const usableSweep = Math.max(20, 180 - gapDeg * (active.length - 1))
    const minSegDeg = active.length > 1 ? 4 : 180

    const rawSweeps = active.map((item) => (item.count / totalReleases) * usableSweep)
    const clamped = rawSweeps.map((s) => Math.max(minSegDeg, s))
    const clampedSum = clamped.reduce((a, b) => a + b, 0)
    const scale = usableSweep / clampedSum

    let cursor = 180
    return active.map((item, idx) => {
      const sweep = clamped[idx] * scale
      const startDeg = cursor
      const endDeg = Math.max(0, cursor - sweep)
      cursor = endDeg - gapDeg
      return {
        ...item,
        path: buildArcPath(cx, cy, r, startDeg, endDeg)
      }
    })
  }, [listItems, totalReleases])

  const dynamics = useMemo(() => {
    const raw = profile.watch_dynamics ?? []
    if (raw.length === 0) {
      return []
    }
    return [...raw].sort((a, b) => a.timestamp - b.timestamp).slice(-10)
  }, [profile.watch_dynamics])

  const dynamicsRangeLabel = useMemo(() => {
    if (dynamics.length === 0) {
      return ''
    }
    if (dynamics.length === 1) {
      return formatDayMonthShort(dynamics[0].timestamp)
    }
    const timestamps = dynamics.map((item) => item.timestamp)
    if (dynamics.length === 10 && areConsecutiveCalendarDays(timestamps)) {
      return 'Последние 10 дней'
    }
    const first = formatDayMonthShort(dynamics[0].timestamp)
    const last = formatDayMonthShort(dynamics[dynamics.length - 1].timestamp)
    return first === last ? first : `${first} – ${last}`
  }, [dynamics])

  const maxDynamicCount = useMemo(() => {
    let max = 0
    for (const item of dynamics) {
      if (item.count > max) {
        max = item.count
      }
    }
    return Math.max(1, max)
  }, [dynamics])

  const dayActivityMap = useMemo(() => {
    const titleByReleaseId = new Map<number, string>()
    const registerTitle = (release: Release): void => {
      const title = release.title_ru?.trim() || release.title_original?.trim()
      if (title && !titleByReleaseId.has(release.id)) {
        titleByReleaseId.set(release.id, title)
      }
    }

    for (const rel of profile.history ?? []) {
      registerTitle(rel)
    }
    for (const rel of profile.votes ?? []) {
      registerTitle(rel)
    }
    for (const page of cloudHistoryQuery.data?.pages ?? []) {
      for (const rel of page.content) {
        registerTitle(rel)
      }
    }

    const playbackMap = allPlaybackQuery.data ?? {}
    for (const [idStr, state] of Object.entries(playbackMap)) {
      const releaseId = Number(idStr)
      if (state.releaseTitle?.trim() && !titleByReleaseId.has(releaseId)) {
        titleByReleaseId.set(releaseId, state.releaseTitle.trim())
      }
    }

    const byDay = new Map<string, DayWatchedEntry[]>()

    const upsertEntry = (dayKey: string, next: DayWatchedEntry): void => {
      if (!dayKey) {
        return
      }
      const list = byDay.get(dayKey) ?? []
      const nextEpNum = extractEpisodeNumber(next.episodeLabel)
      const existingIndex = list.findIndex((item) => {
        if (item.releaseId !== next.releaseId) {
          return false
        }
        const existingEpNum = extractEpisodeNumber(item.episodeLabel)
        if (existingEpNum !== null && nextEpNum !== null) {
          return existingEpNum === nextEpNum
        }
        return item.episodeLabel === next.episodeLabel
      })

      if (existingIndex >= 0) {
        const prev = list[existingIndex]
        list[existingIndex] = {
          ...prev,
          title:
            prev.title.startsWith('Релиз #') && !next.title.startsWith('Релиз #')
              ? next.title
              : prev.title,
          episodeLabel: prev.episodeLabel || next.episodeLabel,
          voiceoverName: prev.voiceoverName || next.voiceoverName,
          timeSec: next.timeSec ?? prev.timeSec,
          timestampMs: Math.max(prev.timestampMs, next.timestampMs)
        }
      } else {
        list.push(next)
      }
      byDay.set(dayKey, list)
    }

    const cloudReleases: Release[] = []
    for (const page of cloudHistoryQuery.data?.pages ?? []) {
      cloudReleases.push(...page.content)
    }
    for (const rel of profile.history ?? []) {
      cloudReleases.push(rel)
    }

    for (const rel of cloudReleases) {
      if (!rel.last_view_timestamp || rel.last_view_timestamp <= 0) {
        continue
      }
      const timestampMs = rel.last_view_timestamp * 1000
      const dayKey = toCalendarDayKey(timestampMs)
      const title =
        rel.title_ru?.trim() ||
        rel.title_original?.trim() ||
        titleByReleaseId.get(rel.id) ||
        `Релиз #${rel.id}`
      const episodeLabel =
        rel.last_view_episode_name?.trim() ||
        rel.last_view_episode?.name?.trim() ||
        (rel.last_view_episode?.position != null ? `${rel.last_view_episode.position} серия` : null)
      const voiceoverName = rel.last_view_episode_type_name?.trim() || null

      upsertEntry(dayKey, {
        key: `cloud-${rel.id}-${episodeLabel ?? 'any'}`,
        releaseId: rel.id,
        title,
        episodeLabel,
        voiceoverName,
        timeSec: null,
        timestampMs
      })
    }

    if (isOwnProfile) {
      for (const [idStr, state] of Object.entries(playbackMap)) {
        const releaseId = Number(idStr)
        if (!Number.isFinite(releaseId) || releaseId <= 0) {
          continue
        }
        const title =
          state.releaseTitle?.trim() || titleByReleaseId.get(releaseId) || `Релиз #${releaseId}`
        const lastEp = state.lastEpisode

        for (const ep of Object.values(state.episodes ?? {})) {
          if (!ep.updatedAt || ep.updatedAt <= 0) {
            continue
          }
          const dayKey = toCalendarDayKey(ep.updatedAt)
          const matchesLast = lastEp && lastEp.position === ep.position
          const episodeLabel = matchesLast && lastEp.name ? lastEp.name : `${ep.position} серия`
          const voiceoverName = matchesLast ? lastEp.typeName || null : null

          upsertEntry(dayKey, {
            key: `local-${releaseId}-${ep.position}`,
            releaseId,
            title,
            episodeLabel,
            voiceoverName,
            timeSec: ep.timeSec > 0 ? ep.timeSec : null,
            timestampMs: ep.updatedAt
          })
        }

        if (lastEp && lastEp.updatedAt > 0) {
          const dayKey = toCalendarDayKey(lastEp.updatedAt)
          upsertEntry(dayKey, {
            key: `local-last-${releaseId}-${lastEp.position}`,
            releaseId,
            title,
            episodeLabel: lastEp.name || `${lastEp.position} серия`,
            voiceoverName: lastEp.typeName || null,
            timeSec: lastEp.timeSec > 0 ? lastEp.timeSec : null,
            timestampMs: lastEp.updatedAt
          })
        }
      }
    }

    for (const [key, list] of byDay.entries()) {
      list.sort((a, b) => b.timestampMs - a.timestampMs)
      byDay.set(key, list)
    }

    return byDay
  }, [
    profile.history,
    profile.votes,
    cloudHistoryQuery.data?.pages,
    allPlaybackQuery.data,
    isOwnProfile
  ])

  const preferenceRows = useMemo(
    () =>
      [
        { label: 'Жанры', items: profile.preferred_genres ?? [] },
        { label: 'Аудитория', items: profile.preferred_audiences ?? [] },
        { label: 'Тематика', items: profile.preferred_themes ?? [] }
      ].filter((row) => row.items.length > 0),
    [profile.preferred_genres, profile.preferred_audiences, profile.preferred_themes]
  )

  const recentHistory = profile.history ?? []

  const articles = useMemo(() => {
    const pages = articlesQuery.data?.pages
    if (!pages) {
      return []
    }
    const seen = new Set<number>()
    const list: ProfileBlogArticle[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!item.is_deleted && !seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [articlesQuery.data?.pages])

  const totalNoun = pluralize(totalReleases, 'релиз', 'релиза', 'релизов').split(' ')[1]
  const watchedEpText = pluralize(profile.watched_episode_count || 0, 'серия', 'серии', 'серий')
  const watchedEpCount = (profile.watched_episode_count || 0).toLocaleString('ru-RU')
  const watchedEpSuffix = watchedEpText
    .slice(String(profile.watched_episode_count || 0).length)
    .trim()

  const activeDynamicKey = pinnedDynamicKey ?? hoveredDynamicKey

  if (!isOwnProfile && profile.is_stats_hidden) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-6 py-12 text-center">
        <Lock className="h-7 w-7 text-zinc-500" />
        <p className="mt-3 text-sm font-medium text-zinc-200">Статистика скрыта</p>
        <p className="mt-1 text-xs text-zinc-500">
          Пользователь ограничил доступ к своей статистике и истории просмотра.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">В списках</h2>
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => onOpenBookmarks('watching')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
              >
                Открыть закладки
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative mx-auto my-3 flex w-full max-w-[260px] flex-col items-center">
            <svg viewBox="0 0 240 128" className="w-full overflow-visible">
              <path
                d={buildArcPath(120, 114, 90, 180, 0)}
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {arcSegments.map((seg, idx) => (
                <motion.path
                  key={seg.key}
                  d={seg.path}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="14"
                  strokeLinecap="round"
                  initial={resourceSaverMode ? false : { pathLength: 0, opacity: 0.35 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.06,
                    ease: EASE_OUT_EXPO
                  }}
                />
              ))}
            </svg>

            <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
              <div className="text-3xl leading-none font-bold text-white">
                {totalReleases.toLocaleString('ru-RU')}
              </div>
              <div className="mt-1 text-xs text-zinc-400">{totalNoun}</div>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {listItems.map((item) => {
              const content = (
                <>
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-xs text-zinc-300">{item.label}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-white">
                    {item.count.toLocaleString('ru-RU')}
                  </span>
                </>
              )

              if (isOwnProfile) {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onOpenBookmarks(item.key)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#222226]/65 px-3 py-2 text-left transition-colors hover:border-white/[0.14] hover:bg-[#2A2A30]"
                  >
                    {content}
                  </button>
                )
              }

              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#222226]/50 px-3 py-2"
                >
                  {content}
                </div>
              )
            })}
          </div>
        </section>

        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A4259]/35 text-zinc-200">
                <Tv className="h-4 w-4" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">{watchedEpCount}</div>
              <div className="mt-0.5 text-xs text-zinc-400">{watchedEpSuffix} просмотрено</div>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A4259]/35 text-zinc-200">
                <Clock className="h-4 w-4" />
              </div>
              <div className="mt-3 text-xl leading-tight font-bold text-white">
                {formatWatchedDuration(profile.watched_time || 0, watchTimeFormat)}
              </div>
              <div className="mt-1 text-xs text-zinc-400">время просмотра</div>
            </section>
          </div>

          <section className="flex-1 rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
            <h2 className="text-base font-semibold text-white">Предпочтения</h2>
            {preferenceRows.length > 0 ? (
              <div className="mt-3.5 space-y-3">
                {preferenceRows.map((row) => (
                  <div key={row.label}>
                    <div className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
                      {row.label}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-200">
                      {row.items.map((tag) => `${tag.name} ${tag.percentage}%`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">
                Недостаточно данных для расчёта предпочтений.
              </p>
            )}
          </section>
        </div>
      </div>

      {dynamics.length > 0 && (
        <section
          ref={dynamicsCardRef}
          className="relative rounded-2xl border border-white/[0.08] bg-[#18181B] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Динамика просмотра</h2>
            <span className="text-xs text-zinc-500">{dynamicsRangeLabel}</span>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-2.5 sm:grid-cols-10">
            {dynamics.map((point, index) => {
              const pointKey = `${point.id}-${point.timestamp}`
              const isActive = activeDynamicKey === pointKey
              const isPinned = pinnedDynamicKey === pointKey
              const heightPercent =
                point.count > 0
                  ? Math.max(14, Math.round((point.count / maxDynamicCount) * 100))
                  : 4
              const dayKey = toCalendarDayKey(point.timestamp * 1000)
              const dayEntries = dayActivityMap.get(dayKey) ?? []
              const countSummary =
                point.count > 0
                  ? pluralize(
                      point.count,
                      'серия просмотрена',
                      'серии просмотрены',
                      'серий просмотрено'
                    )
                  : 'Нет просмотров'

              const popoverAlignClass =
                index <= 1
                  ? 'left-0'
                  : index >= dynamics.length - 2
                    ? 'right-0'
                    : 'left-1/2 -translate-x-1/2'

              return (
                <div
                  key={pointKey}
                  onMouseEnter={() => setHoveredDynamicKey(pointKey)}
                  onMouseLeave={() =>
                    setHoveredDynamicKey((prev) => (prev === pointKey ? null : prev))
                  }
                  className="relative flex flex-col items-center"
                >
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        key={`dynamic-popover-${pointKey}`}
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                        className={`absolute bottom-full z-40 w-68 max-w-[calc(100vw-3rem)] pb-2 ${popoverAlignClass}`}
                      >
                        <div className="rounded-2xl border border-white/[0.12] bg-[#141417]/98 p-3.5 shadow-2xl backdrop-blur-md">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white">
                                {formatFullRussianDate(point.timestamp)}
                              </div>
                              <div className="mt-0.5 text-[11px] text-zinc-400">{countSummary}</div>
                            </div>
                            {isPinned && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setPinnedDynamicKey(null)
                                }}
                                aria-label="Закрыть подсказку"
                                className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-[#222226] hover:text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>

                          {dayEntries.length > 0 ? (
                            <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto border-t border-white/[0.08] pt-2.5">
                              {dayEntries.map((entry) => {
                                const subtitle = [entry.episodeLabel, entry.voiceoverName]
                                  .filter(Boolean)
                                  .join(' • ')
                                return (
                                  <button
                                    key={entry.key}
                                    type="button"
                                    onClick={() => {
                                      setPinnedDynamicKey(null)
                                      onOpenRelease(entry.releaseId)
                                    }}
                                    className="group block w-full cursor-pointer rounded-xl border border-white/[0.06] bg-[#1E1E23] px-2.5 py-2 text-left transition-colors hover:border-[#4A4259] hover:bg-[#27272E]"
                                  >
                                    <div className="line-clamp-1 text-xs font-medium text-zinc-100 group-hover:text-white">
                                      {entry.title}
                                    </div>
                                    {subtitle && (
                                      <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                                        {subtitle}
                                      </div>
                                    )}
                                    {entry.timeSec !== null && entry.timeSec > 0 && (
                                      <div className="mt-0.5 text-[10px] text-zinc-500">
                                        Просмотрено до {formatPlayerTime(entry.timeSec)}
                                      </div>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          ) : point.count > 0 ? (
                            <p className="mt-2.5 border-t border-white/[0.08] pt-2 text-[11px] leading-snug text-zinc-500">
                              Список серий за этот день не сохранён в истории устройства
                            </p>
                          ) : null}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() =>
                      setPinnedDynamicKey((prev) => (prev === pointKey ? null : pointKey))
                    }
                    className="group flex w-full cursor-pointer flex-col items-center focus:outline-none"
                  >
                    <span
                      className={`mb-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'text-white'
                          : point.count > 0
                            ? 'text-zinc-100'
                            : 'text-zinc-600'
                      }`}
                    >
                      {point.count}
                    </span>
                    <div
                      className={`flex h-28 w-full items-end justify-center rounded-xl px-1.5 pb-1.5 transition-colors ${
                        isActive
                          ? 'bg-[#2C2836] ring-1 ring-[#7C6BA8]/60'
                          : 'bg-[#222226]/55 group-hover:bg-[#28262E]'
                      }`}
                    >
                      <motion.div
                        style={{ height: `${heightPercent}%` }}
                        initial={resourceSaverMode ? false : { scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{
                          duration: 0.36,
                          delay: index * 0.03,
                          ease: EASE_OUT_EXPO
                        }}
                        className={`w-full max-w-[26px] origin-bottom rounded-lg transition-colors ${
                          point.count > 0
                            ? isActive
                              ? 'bg-[#9E8CE0]'
                              : 'bg-[#7C6BA8] group-hover:bg-[#8E7CC2]'
                            : isActive
                              ? 'bg-white/[0.2]'
                              : 'bg-white/[0.08]'
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-2 text-[11px] transition-colors ${
                        isActive ? 'font-semibold text-white' : 'text-zinc-400'
                      }`}
                    >
                      {formatDayMonthShort(point.timestamp)}
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Просмотрено недавно</h2>
          {isOwnProfile && recentHistory.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenBookmarks('history')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-white"
            >
              Вся история
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {recentHistory.length > 0 ? (
          <div className="mt-4 flex gap-3.5 overflow-x-auto pb-2">
            {recentHistory.map((item) => (
              <RecentHistoryItem key={item.id} release={item} onOpenRelease={onOpenRelease} />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500">История просмотров пока пуста.</p>
        )}

        {isOwnProfile && (
          <button
            type="button"
            onClick={() => onOpenBookmarks('watching')}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-[#2B2B31]"
          >
            Все списки
          </button>
        )}
      </section>

      {(blogChannelId !== null || articles.length > 0) && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Записи</h2>
            {blogQuery.data?.channel && (
              <span className="text-xs text-zinc-500">
                {pluralize(blogQuery.data.channel.article_count, 'запись', 'записи', 'записей')}
              </span>
            )}
          </div>

          {articlesQuery.isPending ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 2 }, (_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]/65"
                />
              ))}
            </div>
          ) : articles.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Записей пока нет.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {articles.map((article) => (
                <WallArticleCard key={article.id} article={article} />
              ))}

              {articlesQuery.hasNextPage && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    disabled={articlesQuery.isFetchingNextPage}
                    onClick={() => {
                      void articlesQuery.fetchNextPage()
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31] disabled:opacity-60"
                  >
                    {articlesQuery.isFetchingNextPage ? (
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
          )}
        </section>
      )}
    </div>
  )
}
