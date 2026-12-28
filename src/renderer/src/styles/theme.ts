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
  1: { label: 'Смотрю', badgeLabel: 'смотрю', color: '#4CAF50', textColor: '#FFFFFF' },
  2: { label: 'В планах', badgeLabel: 'в планах', color: '#A855F7', textColor: '#FFFFFF' },
  3: { label: 'Просмотрено', badgeLabel: 'просмотрено', color: '#6366F1', textColor: '#FFFFFF' },
  4: { label: 'Отложено', badgeLabel: 'отложено', color: '#F59E0B', textColor: '#111113' },
  5: { label: 'Брошено', badgeLabel: 'брошено', color: '#EF4444', textColor: '#FFFFFF' }
} as const

export type BookmarkStatusId = keyof typeof BOOKMARK_STATUS_STYLES
