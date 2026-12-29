const AGE_RATING_LABELS: Record<number, string> = {
  1: '0+',
  2: '6+',
  3: '12+',
  4: '16+',
  5: '18+'
}

const BROADCAST_SCHEDULE: Record<number, string> = {
  1: 'каждый понедельник',
  2: 'каждый вторник',
  3: 'каждую среду',
  4: 'каждый четверг',
  5: 'каждую пятницу',
  6: 'каждую субботу',
  7: 'каждое воскресенье'
}

export function pluralize(value: number, one: string, few: string, many: string): string {
  const abs = Math.abs(value) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) {
    return `${value} ${many}`
  }
  if (last > 1 && last < 5) {
    return `${value} ${few}`
  }
  if (last === 1) {
    return `${value} ${one}`
  }
  return `${value} ${many}`
}

export function formatRussianCompact(value: number): string {
  if (value >= 1_000_000) {
    const formatted = (value / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')
    return `${formatted} млн`
  }
  if (value >= 1_000) {
    const decimals = value >= 100_000 ? 0 : 1
    const formatted = (value / 1_000).toFixed(decimals).replace('.', ',').replace(',0', '')
    return `${formatted} тыс.`
  }
  return value.toLocaleString('ru-RU')
}

export function formatViewsShort(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  }
  if (value >= 1_000) {
    const decimals = value >= 100_000 ? 0 : 1
    return `${(value / 1_000).toFixed(decimals).replace(/\.0$/, '')}K`
  }
  return String(value)
}

export function formatGrade(grade: number, decimals = 1): string {
  return grade.toFixed(decimals).replace('.', ',')
}

export function formatAgeRating(ageRating: number): string | null {
  return AGE_RATING_LABELS[ageRating] ?? null
}

export function formatBroadcastSchedule(broadcast: number): string | null {
  return BROADCAST_SCHEDULE[broadcast] ?? null
}

export function formatApiText(raw: string | null | undefined): string {
  if (!raw) {
    return ''
  }

  return raw
    .replace(/\r\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/(?:&#39;|&#x27;|&apos;)/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function formatUnixDate(timestampSeconds: number): string {
  if (!timestampSeconds || timestampSeconds <= 0) {
    return ''
  }
  const date = new Date(timestampSeconds * 1000)
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

export function formatRegisterDate(timestampSeconds: number): string {
  if (!timestampSeconds || timestampSeconds <= 0) {
    return ''
  }
  const date = new Date(timestampSeconds * 1000)
  return date
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
    .replace(/\s*г\.$/, '')
}

export function formatDayMonthShort(timestampSeconds: number): string {
  if (!timestampSeconds || timestampSeconds <= 0) {
    return ''
  }
  const date = new Date(timestampSeconds * 1000)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}.${month}`
}

export function formatFullRussianDate(timestampSeconds: number): string {
  if (!timestampSeconds || timestampSeconds <= 0) {
    return ''
  }
  const date = new Date(timestampSeconds * 1000)
  return date
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
    .replace(/\s*г\.$/, '')
}

export function toCalendarDayKey(timestampMs: number): string {
  if (!timestampMs || timestampMs <= 0) {
    return ''
  }
  const date = new Date(timestampMs)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatWatchedDuration(
  totalMinutes: number,
  format: 'days_hours' | 'hours' | 'minutes' = 'days_hours'
): string {
  const safe = Math.max(0, Math.round(totalMinutes))
  if (safe === 0) {
    return '0 мин'
  }

  if (format === 'minutes') {
    return `~ ${safe.toLocaleString('ru-RU')} мин`
  }

  if (format === 'hours') {
    const totalHours = Math.round(safe / 60)
    if (totalHours === 0) {
      return `~ ${safe} мин`
    }
    return `~ ${pluralize(totalHours, 'час', 'часа', 'часов')}`
  }

  const days = Math.floor(safe / 1440)
  const hours = Math.floor((safe % 1440) / 60)
  const minutes = safe % 60

  if (days > 0) {
    if (hours > 0) {
      return `~ ${pluralize(days, 'день', 'дня', 'дней')} ${pluralize(hours, 'час', 'часа', 'часов')}`
    }
    return `~ ${pluralize(days, 'день', 'дня', 'дней')}`
  }

  if (hours > 0) {
    if (minutes > 0) {
      return `~ ${pluralize(hours, 'час', 'часа', 'часов')} ${minutes} мин`
    }
    return `~ ${pluralize(hours, 'час', 'часа', 'часов')}`
  }

  return `~ ${minutes} мин`
}

export function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0)
  if (safe < 1024) {
    return `${Math.round(safe)} Б`
  }
  const units = ['КБ', 'МБ', 'ГБ', 'ТБ']
  let value = safe / 1024
  let unitIdx = 0
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024
    unitIdx += 1
  }
  const formatted = value >= 100 ? Math.round(value).toString() : value.toFixed(1).replace('.', ',')
  return `${formatted} ${units[unitIdx]}`
}

export function formatHistoryTime(timestampSeconds: number): string {
  if (!timestampSeconds || timestampSeconds <= 0) {
    return ''
  }

  const nowMs = Date.now()
  const targetMs = timestampSeconds * 1000
  const diffSec = Math.max(0, Math.floor((nowMs - targetMs) / 1000))

  if (diffSec < 60) {
    return 'только что'
  }
  if (diffSec < 3600) {
    return `${Math.floor(diffSec / 60)} мин назад`
  }
  if (diffSec < 86400) {
    return `${Math.floor(diffSec / 3600)} ч назад`
  }

  const date = new Date(targetMs)
  const dayMonth = date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short'
  })
  const time = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit'
  })
  return `${dayMonth} в ${time}`
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatPlayerTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function normalizeImageUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) {
    return null
  }
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return null
  }
  if (trimmed.startsWith('http://img.youtube.com/') || trimmed.startsWith('http://i.ytimg.com/')) {
    return `https://${trimmed.slice('http://'.length)}`
  }
  return trimmed
}
