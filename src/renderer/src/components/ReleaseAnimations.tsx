import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  PauseCircle,
  Plus,
  Star,
  Trash2,
  X,
  XCircle
} from 'lucide-react'
import type { BookmarkListStatus } from '@shared/types/auth'
import { useAddReleaseComment } from '../hooks/useRelease'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'
import { formatRussianCompact } from '../utils/format'
import { EASE_OUT_EXPO, MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'

const LIST_STATUS_MENU = [
  { id: 0 as const, label: 'Не смотрю', color: '#71717A', icon: Plus },
  {
    id: 1 as const,
    label: BOOKMARK_STATUS_STYLES[1].label,
    color: BOOKMARK_STATUS_STYLES[1].color,
    icon: Eye
  },
  {
    id: 2 as const,
    label: BOOKMARK_STATUS_STYLES[2].label,
    color: BOOKMARK_STATUS_STYLES[2].color,
    icon: Clock
  },
  {
    id: 3 as const,
    label: BOOKMARK_STATUS_STYLES[3].label,
    color: BOOKMARK_STATUS_STYLES[3].color,
    icon: CheckCircle2
  },
  {
    id: 4 as const,
    label: BOOKMARK_STATUS_STYLES[4].label,
    color: BOOKMARK_STATUS_STYLES[4].color,
    icon: PauseCircle
  },
  {
    id: 5 as const,
    label: BOOKMARK_STATUS_STYLES[5].label,
    color: BOOKMARK_STATUS_STYLES[5].color,
    icon: XCircle
  }
] as const

interface SparkSpec {
  id: number
  dx: number
  dy: number
  kind: 'star' | 'dot'
  color: string
  size: number
  rotate: number
  delay: number
}

const GOLDEN_SPARKS: readonly SparkSpec[] = [
  { id: 0, dx: 0, dy: -32, kind: 'star', color: '#FFE082', size: 10, rotate: 24, delay: 0 },
  { id: 1, dx: 24, dy: -22, kind: 'dot', color: '#F5B942', size: 5, rotate: 0, delay: 0.02 },
  { id: 2, dx: 34, dy: -2, kind: 'star', color: '#F5B942', size: 9, rotate: -30, delay: 0.03 },
  { id: 3, dx: 22, dy: 20, kind: 'dot', color: '#FFE082', size: 4, rotate: 0, delay: 0.02 },
  { id: 4, dx: 0, dy: 28, kind: 'star', color: '#F5B942', size: 8, rotate: 45, delay: 0.04 },
  { id: 5, dx: -23, dy: 20, kind: 'dot', color: '#FFE082', size: 5, rotate: 0, delay: 0.01 },
  { id: 6, dx: -34, dy: -3, kind: 'star', color: '#FFE082', size: 10, rotate: -22, delay: 0.03 },
  { id: 7, dx: -24, dy: -22, kind: 'dot', color: '#F5B942', size: 4, rotate: 0, delay: 0.01 }
]

interface FlyingStarSpec {
  id: number
  dx: number
  dy: number
  rotate: number
  size: number
  delay: number
}

const FLYING_STAR_PARTICLES: readonly FlyingStarSpec[] = [
  { id: 0, dx: -26, dy: -38, rotate: -24, size: 13, delay: 0 },
  { id: 1, dx: -9, dy: -54, rotate: -10, size: 16, delay: 0.03 },
  { id: 2, dx: 11, dy: -52, rotate: 12, size: 15, delay: 0.02 },
  { id: 3, dx: 27, dy: -36, rotate: 26, size: 12, delay: 0.04 }
]

const VOTE_LABELS: Record<number, string> = {
  0: 'Выберите оценку',
  1: 'Ужасно',
  2: 'Плохо',
  3: 'Нормально',
  4: 'Хорошо',
  5: 'Отлично'
}

const VOTE_STARS = [1, 2, 3, 4, 5] as const

interface ListStatusBottomSheetProps {
  open: boolean
  activeStatusId: number
  isSaving: boolean
  onClose: () => void
  onSelect: (statusId: 0 | BookmarkListStatus) => void
}

export function ListStatusBottomSheet({
  open,
  activeStatusId,
  isSaving,
  onClose,
  onSelect
}: ListStatusBottomSheetProps): React.JSX.Element {
  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="status-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
        >
          <motion.div
            key="status-sheet-panel"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.19, ease: EASE_OUT_EXPO }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border-x border-t border-white/10 bg-[#18181B] px-3 pt-3 pb-4 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

            <div className="space-y-1">
              {LIST_STATUS_MENU.map((status) => {
                const isSelected = activeStatusId === status.id
                return (
                  <button
                    key={status.id}
                    type="button"
                    disabled={isSaving}
                    onClick={() => onSelect(status.id)}
                    style={isSelected ? { backgroundColor: `${status.color}22` } : undefined}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-all active:scale-[0.99] disabled:opacity-60 ${
                      isSelected ? 'text-white' : 'text-zinc-200 hover:bg-[#222226]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: status.color }}
                      />
                      <span>{status.label}</span>
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0" style={{ color: status.color }} />
                    )}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface AnimatedStatusTileProps {
  statusId: number
  animKey: number
  disabled?: boolean
  onClick: () => void
}

function getStatusIconAnimation(statusId: number): {
  animate: Record<string, number[]>
  duration: number
} {
  if (statusId === 1) {
    return {
      animate: { scaleY: [1, 0.15, 1], scale: [1, 1.16, 1] },
      duration: 0.4
    }
  }
  if (statusId === 2) {
    return {
      animate: { rotate: [-20, 8, 0], scale: [0.82, 1.12, 1] },
      duration: 0.42
    }
  }
  if (statusId === 3) {
    return {
      animate: { scale: [0.6, 1.18, 1] },
      duration: 0.4
    }
  }
  if (statusId === 4) {
    return {
      animate: { scale: [0.8, 1.14, 0.94, 1.08, 1] },
      duration: 0.44
    }
  }
  if (statusId === 5) {
    return {
      animate: { rotate: [0, -10, 10, -5, 0] },
      duration: 0.42
    }
  }
  return {
    animate: { scale: [0.85, 1] },
    duration: 0.24
  }
}

export function AnimatedStatusTile({
  statusId,
  animKey,
  disabled = false,
  onClick
}: AnimatedStatusTileProps): React.JSX.Element {
  const current = LIST_STATUS_MENU.find((item) => item.id === statusId) ?? LIST_STATUS_MENU[0]
  const StatusIcon = current.icon
  const iconAnim = getStatusIconAnimation(current.id)

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      style={
        current.id !== 0
          ? {
              backgroundColor: `${current.color}20`,
              borderColor: `${current.color}55`,
              color: current.color
            }
          : undefined
      }
      className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-center transition-colors duration-200 disabled:opacity-60 ${
        current.id !== 0
          ? 'font-medium hover:opacity-90'
          : 'border-white/[0.08] bg-[#18181B]/90 text-zinc-300 hover:bg-[#222226]'
      }`}
    >
      <motion.span
        key={animKey > 0 ? `status-${current.id}-${animKey}` : `status-idle-${current.id}`}
        animate={animKey > 0 ? iconAnim.animate : undefined}
        transition={{ duration: iconAnim.duration, ease: EASE_OUT_EXPO }}
        className="inline-flex items-center justify-center"
      >
        <StatusIcon className={`h-4 w-4 ${current.id === 0 ? 'text-zinc-400' : ''}`} />
      </motion.span>
      <span className="truncate text-xs">{current.id === 0 ? 'В список' : current.label}</span>
    </motion.button>
  )
}

interface AnimatedFavoriteTileProps {
  isFavorite: boolean
  favoritesCount: number
  sparkBurstId: number
  countDirection: number
  disabled?: boolean
  resourceSaverMode: boolean
  onClick: () => void
}

export function AnimatedFavoriteTile({
  isFavorite,
  favoritesCount,
  sparkBurstId,
  countDirection,
  disabled = false,
  resourceSaverMode,
  onClick
}: AnimatedFavoriteTileProps): React.JSX.Element {
  const formattedCount = formatRussianCompact(Math.max(0, favoritesCount))

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 overflow-visible rounded-2xl border px-3 py-2.5 text-center transition-colors duration-200 disabled:opacity-60 ${
        isFavorite
          ? 'border-amber-500/45 bg-amber-500/20 text-amber-300 hover:bg-amber-500/25'
          : 'border-white/[0.08] bg-[#18181B]/90 text-zinc-300 hover:bg-[#222226]'
      }`}
    >
      <span className="relative inline-flex h-4 w-4 items-center justify-center overflow-visible">
        {!resourceSaverMode && sparkBurstId > 0 && isFavorite && (
          <span
            key={`burst-${sparkBurstId}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            {GOLDEN_SPARKS.map((spark) => (
              <motion.span
                key={spark.id}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.35, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 0.9, 0],
                  x: spark.dx,
                  y: spark.dy,
                  scale: [0.35, 1.12, 0.7, 0.2],
                  rotate: spark.rotate
                }}
                transition={{
                  duration: 0.48,
                  delay: spark.delay,
                  ease: EASE_OUT_EXPO
                }}
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                {spark.kind === 'star' ? (
                  <svg
                    width={spark.size}
                    height={spark.size}
                    viewBox="0 0 16 16"
                    fill={spark.color}
                  >
                    <path d="M8 0L9.9 6.1L16 8L9.9 9.9L8 16L6.1 9.9L0 8L6.1 6.1L8 0Z" />
                  </svg>
                ) : (
                  <span
                    style={{
                      width: spark.size,
                      height: spark.size,
                      backgroundColor: spark.color
                    }}
                    className="block rounded-full"
                  />
                )}
              </motion.span>
            ))}
          </span>
        )}

        <motion.span
          key={sparkBurstId > 0 && isFavorite ? `fav-pop-${sparkBurstId}` : 'fav-idle'}
          animate={sparkBurstId > 0 && isFavorite ? { scale: [0.75, 1.28, 0.95, 1] } : { scale: 1 }}
          transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
          className="inline-flex items-center justify-center"
        >
          <Bookmark
            className={`h-4 w-4 transition-colors duration-200 ${
              isFavorite ? 'fill-current text-[#F59E0B]' : 'text-zinc-400'
            }`}
          />
        </motion.span>
      </span>

      <span className="inline-flex items-center gap-1 text-xs">
        <span>Избранное •</span>
        <span className="relative inline-flex overflow-hidden align-bottom tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={formattedCount}
              initial={{ opacity: 0, y: countDirection >= 0 ? 6 : -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: countDirection >= 0 ? -6 : 6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className="inline-block"
            >
              {formattedCount}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </motion.button>
  )
}

interface AnimatedValueSwapProps {
  value: string
  className?: string
}

export function AnimatedValueSwap({
  value,
  className = ''
}: AnimatedValueSwapProps): React.JSX.Element {
  return (
    <span className={`relative inline-flex overflow-hidden align-bottom ${className}`.trim()}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

interface ReleaseVoteModalProps {
  open: boolean
  releaseId: number
  releaseTitle: string
  currentVote: number
  initialRating?: number
  isSubmittingVote: boolean
  isDeletingVote: boolean
  resourceSaverMode: boolean
  onClose: () => void
  onSubmitVote: (rating: number) => Promise<void>
  onDeleteVote: () => Promise<void>
  onCommentSent?: () => void
}

interface ReleaseVoteModalContentProps {
  releaseId: number
  releaseTitle: string
  currentVote: number
  initialRating?: number
  isSubmittingVote: boolean
  isDeletingVote: boolean
  resourceSaverMode: boolean
  onClose: () => void
  onSubmitVote: (rating: number) => Promise<void>
  onDeleteVote: () => Promise<void>
  onCommentSent?: () => void
}

function ReleaseVoteModalContent({
  releaseId,
  releaseTitle,
  currentVote,
  initialRating,
  isSubmittingVote,
  isDeletingVote,
  resourceSaverMode,
  onClose,
  onSubmitVote,
  onDeleteVote,
  onCommentSent
}: ReleaseVoteModalContentProps): React.JSX.Element {
  const [step, setStep] = useState<'rate' | 'accepted'>('rate')
  const [selectedRating, setSelectedRating] = useState<number>(
    () => initialRating || currentVote || 0
  )
  const [hoveredRating, setHoveredRating] = useState<number | null>(null)
  const [starBurst, setStarBurst] = useState<{ star: number; seq: number } | null>(null)
  const [voteError, setVoteError] = useState<string | null>(null)
  const [commentText, setCommentText] = useState('')
  const [isSpoiler, setIsSpoiler] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)

  const addComment = useAddReleaseComment()
  const isBusy = isSubmittingVote || isDeletingVote || addComment.isPending

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !isBusy) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, isBusy])

  const displayedRating = hoveredRating ?? selectedRating
  const ratingLabel = VOTE_LABELS[displayedRating] ?? VOTE_LABELS[0]

  const handleSelectStar = (score: number): void => {
    setSelectedRating(score)
    setVoteError(null)
    setStarBurst((prev) => ({ star: score, seq: (prev?.seq ?? 0) + 1 }))
  }

  const handleConfirmVote = async (): Promise<void> => {
    if (selectedRating < 1 || selectedRating > 5 || isBusy) {
      return
    }
    setVoteError(null)
    try {
      await onSubmitVote(selectedRating)
      setStep('accepted')
    } catch (error) {
      setVoteError(error instanceof Error ? error.message : 'Не удалось сохранить оценку')
    }
  }

  const handleRemoveVote = async (): Promise<void> => {
    if (isBusy) {
      return
    }
    setVoteError(null)
    try {
      await onDeleteVote()
      onClose()
    } catch (error) {
      setVoteError(error instanceof Error ? error.message : 'Не удалось удалить оценку')
    }
  }

  const handleSubmitComment = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed || addComment.isPending) {
      return
    }
    setCommentError(null)
    addComment.mutate(
      {
        releaseId,
        payload: {
          message: trimmed,
          spoiler: isSpoiler
        }
      },
      {
        onSuccess: () => {
          onCommentSent?.()
          onClose()
        },
        onError: (err) => setCommentError(err.message)
      }
    )
  }

  return (
    <motion.div
      key="vote-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      onClick={() => {
        if (!isBusy) {
          onClose()
        }
      }}
      className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <motion.div
        key="vote-modal-card"
        layout
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 8 }}
        transition={{
          ...MODAL_CONTENT_TRANSITION,
          layout: { duration: 0.22, ease: EASE_OUT_EXPO }
        }}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-md overflow-visible rounded-3xl border border-white/[0.1] bg-[#18181B] p-6 shadow-2xl"
      >
        <button
          type="button"
          disabled={isBusy}
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>

        <AnimatePresence mode="wait" initial={false}>
          {step === 'rate' ? (
            <motion.div
              key="vote-step-rate"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="space-y-5"
            >
              <div className="pr-8">
                <h2 className="text-lg font-bold text-white">Ваша оценка</h2>
                <p className="mt-1 line-clamp-1 text-xs text-zinc-400">{releaseTitle}</p>
              </div>

              <div className="flex flex-col items-center pt-1 pb-2">
                <div className="flex h-7 items-center justify-center overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={ratingLabel}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className={`text-sm font-semibold ${
                        displayedRating > 0 ? 'text-amber-300' : 'text-zinc-400'
                      }`}
                    >
                      {ratingLabel}
                    </motion.span>
                  </AnimatePresence>
                </div>

                <div
                  onMouseLeave={() => setHoveredRating(null)}
                  className="mt-4 flex items-center justify-center gap-2"
                >
                  {VOTE_STARS.map((score) => {
                    const isFilled = score <= displayedRating
                    const isBurstOrigin = starBurst?.star === score
                    const shouldPulse =
                      starBurst !== null && score <= selectedRating && selectedRating > 0

                    return (
                      <div key={score} className="relative overflow-visible">
                        {!resourceSaverMode && isBurstOrigin && starBurst && (
                          <span
                            key={`star-burst-${starBurst.seq}`}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 overflow-visible"
                          >
                            {FLYING_STAR_PARTICLES.map((particle) => (
                              <motion.span
                                key={particle.id}
                                initial={{ opacity: 0, x: 0, y: 0, scale: 0.45, rotate: 0 }}
                                animate={{
                                  opacity: [0, 0.85, 0.6, 0],
                                  x: particle.dx,
                                  y: particle.dy,
                                  scale: [0.45, 0.95, 0.7, 0.35],
                                  rotate: particle.rotate
                                }}
                                transition={{
                                  duration: 0.52,
                                  delay: particle.delay,
                                  ease: EASE_OUT_EXPO
                                }}
                                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-amber-300"
                              >
                                <Star
                                  style={{ width: particle.size, height: particle.size }}
                                  className="fill-amber-300/80 text-amber-300"
                                />
                              </motion.span>
                            ))}
                          </span>
                        )}

                        <motion.button
                          type="button"
                          disabled={isBusy}
                          onMouseEnter={() => setHoveredRating(score)}
                          onClick={() => handleSelectStar(score)}
                          aria-label={`Оценить на ${score}`}
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.92 }}
                          className="relative z-10 flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl transition-colors hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <motion.span
                            key={shouldPulse ? `star-${score}-${starBurst.seq}` : `star-${score}`}
                            animate={shouldPulse ? { scale: [0.82, 1.22, 1] } : { scale: 1 }}
                            transition={{
                              duration: 0.34,
                              delay: shouldPulse ? (score - 1) * 0.025 : 0,
                              ease: EASE_OUT_EXPO
                            }}
                            className="inline-flex items-center justify-center"
                          >
                            <Star
                              className={`h-8 w-8 transition-colors duration-150 ${
                                isFilled
                                  ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                                  : 'text-zinc-600'
                              }`}
                            />
                          </motion.span>
                        </motion.button>
                      </div>
                    )
                  })}
                </div>
              </div>

              {voteError && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {voteError}
                </div>
              )}

              <div className="flex items-center justify-between gap-2.5 pt-1">
                {currentVote > 0 ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      void handleRemoveVote()
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-all hover:bg-red-500/20 active:scale-[0.98] disabled:opacity-50"
                  >
                    {isDeletingVote ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Удалить
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onClose}
                    className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-300 transition-all hover:bg-[#2B2B31] active:scale-[0.98] disabled:opacity-50"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    disabled={selectedRating === 0 || isBusy}
                    onClick={() => {
                      void handleConfirmVote()
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmittingVote && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Отправить
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="vote-step-accepted"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              onSubmit={handleSubmitComment}
              className="space-y-4"
            >
              <div className="flex items-center gap-3 pr-8">
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4CAF50]/20 text-[#4CAF50]"
                >
                  <CheckCircle2 className="h-5 w-5" />
                </motion.span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">Оценка принята</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                      {selectedRating} / 5
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Поделитесь впечатлениями, что понравилось, а что разочаровало
                  </p>
                </div>
              </div>

              <div>
                <textarea
                  rows={4}
                  maxLength={720}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Напишите комментарий к релизу..."
                  autoFocus
                  disabled={addComment.isPending}
                  className="w-full resize-none rounded-2xl border border-white/[0.1] bg-[#222226] px-3.5 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] disabled:opacity-60"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300 select-none">
                    <input
                      type="checkbox"
                      checked={isSpoiler}
                      onChange={(event) => setIsSpoiler(event.target.checked)}
                      disabled={addComment.isPending}
                      className="h-4 w-4 cursor-pointer rounded border-white/20 bg-[#222226] accent-[#7C6BA8]"
                    />
                    <span>Содержит спойлер</span>
                  </label>
                  <span className="text-[11px] tabular-nums text-zinc-500">
                    {commentText.length}/720
                  </span>
                </div>
              </div>

              {commentError && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {commentError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={addComment.isPending}
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-300 transition-all hover:bg-[#2B2B31] active:scale-[0.98] disabled:opacity-50"
                >
                  Нет, спасибо
                </button>
                <button
                  type="submit"
                  disabled={!commentText.trim() || addComment.isPending}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {addComment.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Отправить
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

export function ReleaseVoteModal({
  open,
  releaseId,
  releaseTitle,
  currentVote,
  initialRating,
  isSubmittingVote,
  isDeletingVote,
  resourceSaverMode,
  onClose,
  onSubmitVote,
  onDeleteVote,
  onCommentSent
}: ReleaseVoteModalProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {open && (
        <ReleaseVoteModalContent
          releaseId={releaseId}
          releaseTitle={releaseTitle}
          currentVote={currentVote}
          initialRating={initialRating}
          isSubmittingVote={isSubmittingVote}
          isDeletingVote={isDeletingVote}
          resourceSaverMode={resourceSaverMode}
          onClose={onClose}
          onSubmitVote={onSubmitVote}
          onDeleteVote={onDeleteVote}
          onCommentSent={onCommentSent}
        />
      )}
    </AnimatePresence>
  )
}
