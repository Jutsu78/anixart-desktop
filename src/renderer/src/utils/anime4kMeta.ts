import type { Anime4KPreset, Anime4KTier, VideoFilters } from '@shared/types/player'

export interface Anime4KPresetOption {
  value: Anime4KPreset
  label: string
  description: string
  badgeIcon?: 'thumbs_up' | 'flame'
  accent: 'neutral' | 'green' | 'warm'
}

export interface Anime4KTierOption {
  value: Anime4KTier
  label: string
  description: string
  badgeIcon?: 'thumbs_up' | 'flame'
  accent: 'neutral' | 'green' | 'warm'
}

export const DEFAULT_VIDEO_FILTERS: VideoFilters = {
  brightness: 100,
  contrast: 100,
  saturation: 100
}

export const ANIME4K_PRESET_OPTIONS: readonly Anime4KPresetOption[] = [
  {
    value: 'off',
    label: 'Выкл',
    description: 'Без улучшения изображения',
    accent: 'neutral'
  },
  {
    value: 'clarity',
    label: 'Чёткость',
    description: 'Делает картинку чётче, хорошо подходит для 720p',
    accent: 'neutral'
  },
  {
    value: 'balance',
    label: 'Баланс',
    description: 'Рекомендуется для 720p, улучшает качество без лишней резкости',
    badgeIcon: 'thumbs_up',
    accent: 'green'
  },
  {
    value: 'denoise',
    label: 'Очистка',
    description: 'Сглаживает шум и мыло, может быть полезно для 480p и 720p',
    accent: 'neutral'
  },
  {
    value: 'clarity_plus',
    label: 'Чёткость+',
    description: 'Делает картинку ещё чётче, но сильнее нагружает устройство',
    badgeIcon: 'flame',
    accent: 'warm'
  },
  {
    value: 'balance_plus',
    label: 'Баланс+',
    description: 'Сильнее улучшает качество без лишней резкости, но выше нагрузка',
    badgeIcon: 'flame',
    accent: 'warm'
  }
]

export const ANIME4K_TIER_OPTIONS: readonly Anime4KTierOption[] = [
  {
    value: 'light',
    label: 'Легко',
    description: 'Меньше нагрузка, подходит для большинства устройств',
    badgeIcon: 'thumbs_up',
    accent: 'green'
  },
  {
    value: 'optimal',
    label: 'Оптимально',
    description: 'Лучшее качество при умеренной нагрузке',
    accent: 'neutral'
  },
  {
    value: 'maximum',
    label: 'Максимум',
    description:
      'Максимальная обработка с очень высокой нагрузкой. Для большинства устройств избыточен',
    badgeIcon: 'flame',
    accent: 'warm'
  }
]

export function getAnime4KPresetOption(preset: Anime4KPreset): Anime4KPresetOption {
  return ANIME4K_PRESET_OPTIONS.find((item) => item.value === preset) ?? ANIME4K_PRESET_OPTIONS[0]
}

export function getAnime4KTierOption(tier: Anime4KTier): Anime4KTierOption {
  return ANIME4K_TIER_OPTIONS.find((item) => item.value === tier) ?? ANIME4K_TIER_OPTIONS[0]
}

export function isDefaultVideoFilters(filters: VideoFilters): boolean {
  return filters.brightness === 100 && filters.contrast === 100 && filters.saturation === 100
}

export function buildCssVideoFilter(filters: VideoFilters): string | undefined {
  if (isDefaultVideoFilters(filters)) {
    return undefined
  }
  return `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`
}
