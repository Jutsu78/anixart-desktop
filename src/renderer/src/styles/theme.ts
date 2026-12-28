export const ANIXART_COLORS = {
  bgBase: '#0E0E10',
  bgSurface: '#18181B',
  bgElevated: '#222226',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  accentPill: '#4A4259',
  ctaBg: '#EAEAEA',
  ctaText: '#111113'
} as const

export const BOOKMARK_STATUS_STYLES = {
  1: { label: 'Смотрю', color: '#4CAF50' },
  2: { label: 'В планах', color: '#A855F7' },
  3: { label: 'Просмотрено', color: '#6366F1' },
  4: { label: 'Отложено', color: '#F59E0B' },
  5: { label: 'Брошено', color: '#EF4444' }
} as const

export type BookmarkStatusId = keyof typeof BOOKMARK_STATUS_STYLES
