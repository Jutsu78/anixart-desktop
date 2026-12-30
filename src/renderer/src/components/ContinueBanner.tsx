import { useMemo, useState } from 'react'
import { Film, Play } from 'lucide-react'
import { useAllPlaybackStates } from '../hooks/usePlayback'
import { useReleaseDetails } from '../hooks/useRelease'
import { FALLBACK_APP_SETTINGS, useAppSettings } from '../hooks/useSettings'
import { formatPlayerTime } from '../utils/format'
import type { WatchInitialSelection } from './WatchModal'

interface ContinueBannerProps {
  onOpenRelease: (releaseId: number) => void
  onContinueRelease: (releaseId: number, selection: WatchInitialSelection) => void
}

export function ContinueBanner({
  onOpenRelease,
  onContinueRelease
}: ContinueBannerProps): React.JSX.Element | null {
  const [posterError, setPosterError] = useState(false)
  const settingsQuery = useAppSettings()
  const showBanner = (settingsQuery.data ?? FALLBACK_APP_SETTINGS).showContinueBanner
  const allStatesQuery = useAllPlaybackStates(showBanner)

  const latestEntry = useMemo(() => {
    const states = allStatesQuery.data
    if (!states) {
      return null
    }
    let best: {
      releaseId: number
      title: string | null
      typeId: number
      typeName: string
      sourceId: number
      sourceName: string
      position: number
      episodeName: string
      timeSec: number
      updatedAt: number
    } | null = null

    for (const [idStr, state] of Object.entries(states)) {
      const releaseId = Number(idStr)
      const last = state.lastEpisode
      if (!Number.isFinite(releaseId) || releaseId <= 0 || !last || !last.updatedAt) {
        continue
      }
      if (!best || last.updatedAt > best.updatedAt) {
        best = {
          releaseId,
          title: state.releaseTitle?.trim() || null,
          typeId: last.typeId,
          typeName: last.typeName || '',
          sourceId: last.sourceId,
          sourceName: last.sourceName || '',
          position: last.position,
          episodeName: last.name || `${last.position} серия`,
          timeSec: last.timeSec,
          updatedAt: last.updatedAt
        }
      }
    }
    return best
  }, [allStatesQuery.data])

  const releaseQuery = useReleaseDetails(latestEntry?.releaseId ?? 0)

  if (!showBanner || !latestEntry) {
    return null
  }

  const release = releaseQuery.data ?? null
  const displayTitle =
    latestEntry.title ||
    release?.title_ru?.trim() ||
    release?.title_original?.trim() ||
    `Релиз #${latestEntry.releaseId}`
  const posterUrl = release?.image ?? null
  const metaParts = [
    latestEntry.episodeName,
    latestEntry.timeSec > 0 ? formatPlayerTime(latestEntry.timeSec) : null,
    latestEntry.typeName || null
  ].filter(Boolean)

  return (
    <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-[#4A4259]/45 bg-[#18181B] p-3 shadow-sm transition-colors hover:border-[#4A4259]/75">
      <button
        type="button"
        onClick={() => onOpenRelease(latestEntry.releaseId)}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left"
      >
        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-[#222226]">
          {posterUrl && !posterError ? (
            <img
              key={posterUrl}
              src={posterUrl}
              alt={displayTitle}
              referrerPolicy="no-referrer"
              onError={() => setPosterError(true)}
              className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-zinc-600">
              <Film className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="text-[11px] font-medium text-zinc-400">Продолжить просмотр</div>
          <div className="truncate text-sm font-semibold text-white">{displayTitle}</div>
          <div className="mt-0.5 truncate text-xs text-zinc-400">{metaParts.join(' • ')}</div>
        </div>
      </button>

      <button
        type="button"
        onClick={() =>
          onContinueRelease(latestEntry.releaseId, {
            typeId: latestEntry.typeId,
            typeName: latestEntry.typeName,
            sourceId: latestEntry.sourceId,
            sourceName: latestEntry.sourceName,
            focusPosition: latestEntry.position
          })
        }
        className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98]"
      >
        <Play className="h-3.5 w-3.5 fill-current" />
        Продолжить
      </button>
    </div>
  )
}
