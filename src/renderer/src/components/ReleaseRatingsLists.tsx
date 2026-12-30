import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'
import { formatGrade, formatRussianCompact, pluralize } from '../utils/format'
import { EASE_OUT_EXPO } from '../utils/motion'
import { AnimatedValueSwap } from './ReleaseAnimations'

interface ReleaseRatingsListsProps {
  release: Release
  isAuthenticated: boolean
  isVoting?: boolean
  onRequireAuth: () => void
  onOpenVoteModal: (initialRating?: number) => void
  onDeleteVote: () => void
}

const VOTE_STARS = [1, 2, 3, 4, 5] as const

export function ReleaseRatingsLists({
  release,
  isAuthenticated,
  isVoting = false,
  onRequireAuth,
  onOpenVoteModal,
  onDeleteVote
}: ReleaseRatingsListsProps): React.JSX.Element {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null)

  const voteRows = [
    { score: 5, count: release.vote_5_count },
    { score: 4, count: release.vote_4_count },
    { score: 3, count: release.vote_3_count },
    { score: 2, count: release.vote_2_count },
    { score: 1, count: release.vote_1_count }
  ]

  const totalVotes =
    release.vote_count > 0
      ? release.vote_count
      : voteRows.reduce((sum, item) => sum + item.count, 0)

  const listSegments = [
    {
      key: 'watching',
      label: BOOKMARK_STATUS_STYLES[1].label,
      color: BOOKMARK_STATUS_STYLES[1].color,
      count: release.watching_count
    },
    {
      key: 'plan',
      label: BOOKMARK_STATUS_STYLES[2].label,
      color: BOOKMARK_STATUS_STYLES[2].color,
      count: release.plan_count
    },
    {
      key: 'completed',
      label: BOOKMARK_STATUS_STYLES[3].label,
      color: BOOKMARK_STATUS_STYLES[3].color,
      count: release.completed_count
    },
    {
      key: 'hold',
      label: BOOKMARK_STATUS_STYLES[4].label,
      color: BOOKMARK_STATUS_STYLES[4].color,
      count: release.hold_on_count
    },
    {
      key: 'dropped',
      label: BOOKMARK_STATUS_STYLES[5].label,
      color: BOOKMARK_STATUS_STYLES[5].color,
      count: release.dropped_count
    }
  ]

  const totalInLists = listSegments.reduce((sum, item) => sum + item.count, 0)
  const currentVote = release.your_vote ?? 0
  const displayedStar = hoveredStar ?? currentVote

  const handleStarClick = (score: number): void => {
    if (!isAuthenticated) {
      onRequireAuth()
      return
    }
    if (isVoting) {
      return
    }
    onOpenVoteModal(score)
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
        <div>
          <h2 className="text-base font-semibold text-white">Оценки</h2>

          <div className="mt-4 flex items-center gap-6">
            <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl bg-[#222226] px-5 py-4 text-center">
              <div className="flex items-center gap-1.5 text-3xl font-bold text-white">
                <AnimatedValueSwap
                  value={
                    release.grade != null && release.grade > 0 ? formatGrade(release.grade, 2) : '—'
                  }
                />
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                <AnimatedValueSwap
                  value={
                    totalVotes > 0
                      ? `${formatRussianCompact(totalVotes)} ${pluralize(totalVotes, 'оценка', 'оценки', 'оценок').replace(/^\d+\s/, '')}`
                      : 'Нет оценок'
                  }
                />
              </div>
            </div>

            <div className="flex-1 space-y-2">
              {voteRows.map((row) => {
                const percent = totalVotes > 0 ? (row.count / totalVotes) * 100 : 0
                return (
                  <div key={row.score} className="flex items-center gap-2.5 text-xs">
                    <span className="w-3 text-right font-medium text-zinc-400">{row.score}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#222226]">
                      <motion.div
                        className="h-full rounded-full bg-amber-400"
                        initial={false}
                        animate={{ width: `${percent}%` }}
                        transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                      />
                    </div>
                    <span className="w-12 text-right tabular-nums text-zinc-400">
                      {formatRussianCompact(row.count)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
          <button
            type="button"
            disabled={isVoting}
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth()
                return
              }
              onOpenVoteModal()
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full py-1 text-left transition-colors hover:text-white disabled:opacity-50"
          >
            <span className="text-xs font-medium text-zinc-400">Ваша оценка</span>
            {currentVote > 0 ? (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {currentVote} / 5
              </span>
            ) : (
              <span className="rounded-full border border-white/[0.08] bg-[#222226] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 hover:bg-[#2B2B31]">
                Оценить
              </span>
            )}
          </button>

          <div className="flex items-center gap-2">
            <div onMouseLeave={() => setHoveredStar(null)} className="flex items-center gap-1">
              {VOTE_STARS.map((score) => {
                const filled = score <= displayedStar
                return (
                  <button
                    key={score}
                    type="button"
                    disabled={isVoting}
                    onMouseEnter={() => setHoveredStar(score)}
                    onClick={() => handleStarClick(score)}
                    aria-label={`Оценить на ${score}`}
                    className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Star
                      className={`h-5 w-5 transition-colors ${
                        filled
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-600 hover:text-zinc-400'
                      }`}
                    />
                  </button>
                )
              })}
            </div>

            {isAuthenticated && currentVote > 0 && (
              <button
                type="button"
                disabled={isVoting}
                onClick={onDeleteVote}
                className="cursor-pointer rounded-full border border-white/[0.08] bg-[#222226] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-all hover:bg-[#2B2B31] hover:text-white active:scale-[0.97] disabled:opacity-50"
              >
                Удалить
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-white">В списках у людей</h2>
          <span className="text-xs font-medium text-zinc-400">
            {totalInLists.toLocaleString('ru-RU')}
          </span>
        </div>

        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#222226]">
          {totalInLists > 0 &&
            listSegments.map((segment) => {
              const width = (segment.count / totalInLists) * 100
              if (width <= 0) {
                return null
              }
              return (
                <div
                  key={segment.key}
                  style={{ width: `${width}%`, backgroundColor: segment.color }}
                  title={`${segment.label}: ${segment.count.toLocaleString('ru-RU')}`}
                />
              )
            })}
        </div>

        <div className="mt-4 space-y-1.5">
          {listSegments.map((segment) => {
            const percent = totalInLists > 0 ? Math.round((segment.count / totalInLists) * 100) : 0
            return (
              <div
                key={segment.key}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#222226]/70 px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  <span className="whitespace-nowrap text-zinc-300">{segment.label}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-medium tabular-nums text-zinc-200">
                  <span className="whitespace-nowrap">{formatRussianCompact(segment.count)}</span>
                  <span className="w-8 text-right whitespace-nowrap text-zinc-500">{percent}%</span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
