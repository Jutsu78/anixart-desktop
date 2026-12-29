import { useMemo, useState } from 'react'
import { AlertCircle, ArrowLeft, Film, Info, RefreshCw, Star, X } from 'lucide-react'
import type { ScheduleDayKey } from '@shared/types/discover'
import type { Release } from '@shared/types/release'
import { useSchedule } from '../hooks/useDiscover'
import { formatGrade } from '../utils/format'

const NOTICE_STORAGE_KEY = 'anixart_schedule_notice_dismissed'

interface DayMeta {
  key: ScheduleDayKey
  label: string
}

const WEEKDAYS_ORDERED: readonly DayMeta[] = [
  { key: 'monday', label: 'Понедельник' },
  { key: 'tuesday', label: 'Вторник' },
  { key: 'wednesday', label: 'Среда' },
  { key: 'thursday', label: 'Четверг' },
  { key: 'friday', label: 'Пятница' },
  { key: 'saturday', label: 'Суббота' },
  { key: 'sunday', label: 'Воскресенье' }
]

function getTodayWeekdayIndex(): number {
  const jsDay = new Date().getDay()
  return jsDay === 0 ? 6 : jsDay - 1
}

function readNoticeDismissed(): boolean {
  try {
    return window.localStorage.getItem(NOTICE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function formatScheduleProgress(release: Release): string {
  const released = release.episodes_released
  const total = release.episodes_total
  if (released != null && total != null && total > 0) {
    return `${released} из ${total} эп`
  }
  if (released != null && released > 0) {
    return `${released} эп`
  }
  if (total != null && total > 0) {
    return `${total} эп`
  }
  return '? эп'
}

interface SchedulePosterCardProps {
  release: Release
  onOpen: (releaseId: number) => void
}

function SchedulePosterCard({ release, onOpen }: SchedulePosterCardProps): React.JSX.Element {
  const [imgError, setImgError] = useState(false)
  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'

  return (
    <button
      type="button"
      onClick={() => onOpen(release.id)}
      className="group flex cursor-pointer flex-col text-left"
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
            <Film className="h-7 w-7" />
          </div>
        )}
        {release.grade != null && release.grade > 0 && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
            {formatGrade(release.grade, 1)}
            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
          </span>
        )}
      </div>

      <span className="mt-2 line-clamp-2 text-xs leading-snug font-medium text-zinc-100 group-hover:text-white">
        {title}
      </span>
      <span className="mt-0.5 text-[11px] text-zinc-400">{formatScheduleProgress(release)}</span>
    </button>
  )
}

interface SchedulePageProps {
  onBack: () => void
  onOpenRelease: (releaseId: number) => void
}

export function SchedulePage({ onBack, onOpenRelease }: SchedulePageProps): React.JSX.Element {
  const [noticeDismissed, setNoticeDismissed] = useState<boolean>(readNoticeDismissed)
  const scheduleQuery = useSchedule()

  const rotatedDays = useMemo(() => {
    const startIdx = getTodayWeekdayIndex()
    return Array.from({ length: 7 }, (_, offset) => {
      const idx = (startIdx + offset) % 7
      return {
        ...WEEKDAYS_ORDERED[idx],
        isToday: offset === 0
      }
    })
  }, [])

  const handleDismissNotice = (): void => {
    setNoticeDismissed(true)
    try {
      window.localStorage.setItem(NOTICE_STORAGE_KEY, '1')
    } catch {
      return
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-lg font-semibold text-white">Расписание</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-6xl space-y-6 pb-8">
          {!noticeDismissed && (
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#18181B] p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4A4259]/35 text-zinc-200">
                  <Info className="h-4 w-4" />
                </span>
                <p className="text-xs leading-relaxed text-zinc-300">
                  В расписании указаны дни недели, в которые выходят новые серии представленных
                  релизов в Японии и Китае. Уже переведенные серии в озвучке и субтитрах появляются
                  позже.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDismissNotice}
                aria-label="Скрыть уведомление"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {scheduleQuery.isPending ? (
            <div className="space-y-6">
              {Array.from({ length: 3 }, (_, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="h-6 w-36 animate-pulse rounded-lg bg-[#18181B]" />
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                    {Array.from({ length: 6 }, (_, cIdx) => (
                      <div
                        key={cIdx}
                        className="aspect-[2/3] animate-pulse rounded-xl border border-white/[0.08] bg-[#18181B]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : scheduleQuery.isError || !scheduleQuery.data ? (
            <div className="mx-auto my-16 flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
              <AlertCircle className="h-8 w-8 text-red-400" />
              <h2 className="mt-3 text-base font-semibold text-white">
                Не удалось загрузить расписание
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">{scheduleQuery.error?.message}</p>
              <button
                type="button"
                onClick={() => {
                  void scheduleQuery.refetch()
                }}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Повторить
              </button>
            </div>
          ) : (
            <div className="space-y-7">
              {rotatedDays.map((day) => {
                const items = scheduleQuery.data[day.key] ?? []
                return (
                  <section key={day.key} className="space-y-3.5">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-semibold text-white">{day.label}</h2>
                      {day.isToday && (
                        <span
                          title="Сегодня"
                          className="h-2.5 w-2.5 rounded-full bg-[#4CAF50] shadow-[0_0_8px_rgba(76,175,80,0.7)]"
                        />
                      )}
                      <span className="text-xs text-zinc-500">{items.length}</span>
                    </div>

                    {items.length > 0 ? (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                        {items.map((release) => (
                          <SchedulePosterCard
                            key={release.id}
                            release={release}
                            onOpen={onOpenRelease}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-white/[0.06] bg-[#18181B]/60 px-4 py-5 text-xs text-zinc-500">
                        Нет запланированных выходов в этот день.
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
