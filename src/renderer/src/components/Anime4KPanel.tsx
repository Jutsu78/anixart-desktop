import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Hourglass,
  RotateCcw,
  SlidersHorizontal,
  SplitSquareHorizontal,
  ThumbsUp,
  X
} from 'lucide-react'
import type { Anime4KPreset, Anime4KTier, VideoFilters } from '@shared/types/player'
import type { Anime4KStatus } from '../services/anime4kRenderer'
import {
  ANIME4K_PRESET_OPTIONS,
  ANIME4K_TIER_OPTIONS,
  DEFAULT_VIDEO_FILTERS,
  getAnime4KPresetOption,
  getAnime4KTierOption,
  isDefaultVideoFilters
} from '../utils/anime4kMeta'

export type Anime4KPanelTab = 'anime4k' | 'filters'

interface Anime4KPanelProps {
  preset: Anime4KPreset
  tier: Anime4KTier
  filters: VideoFilters
  status: Anime4KStatus
  videoHasFrame: boolean
  activeTab: Anime4KPanelTab
  splitCompare: boolean
  onToggleSplitCompare: () => void
  onTabChange: (tab: Anime4KPanelTab) => void
  onSelectPreset: (preset: Anime4KPreset) => void
  onSelectTier: (tier: Anime4KTier) => void
  onChangeFiltersDraft: (filters: VideoFilters) => void
  onCommitFilters: (filters: VideoFilters) => void
  onResetFilters: () => void
  onClose: () => void
  onMouseEnter?: () => void
  onMouseLeave?: () => void
}

function getOptionButtonClass(isSelected: boolean, accent: 'neutral' | 'green' | 'warm'): string {
  if (!isSelected) {
    return 'border-white/[0.08] bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] hover:text-white'
  }
  if (accent === 'green') {
    return 'border-[#4CAF50]/50 bg-[#4CAF50]/25 text-[#DCFCE7]'
  }
  if (accent === 'warm') {
    return 'border-[#EF4444]/45 bg-[#7F1D1D]/55 text-[#FEE2E2]'
  }
  return 'border-white/25 bg-white/18 text-white'
}

export function Anime4KPanel({
  preset,
  tier,
  filters,
  status,
  videoHasFrame,
  activeTab,
  splitCompare,
  onToggleSplitCompare,
  onTabChange,
  onSelectPreset,
  onSelectTier,
  onChangeFiltersDraft,
  onCommitFilters,
  onResetFilters,
  onClose,
  onMouseEnter,
  onMouseLeave
}: Anime4KPanelProps): React.JSX.Element {
  const activePresetMeta = getAnime4KPresetOption(preset)
  const activeTierMeta = getAnime4KTierOption(tier)
  const isUpscalerActive = preset !== 'off' && status.active
  const isUnavailable = preset !== 'off' && !status.active && status.backend === 'unavailable'
  const filtersModified = !isDefaultVideoFilters(filters)

  const backendLabel =
    status.backend === 'webgpu' ? 'WebGPU' : status.backend === 'webgl2' ? 'WebGL2' : null

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="absolute bottom-36 left-6 z-30 max-h-[calc(100vh-11rem)] w-[min(660px,calc(100vw-3rem))] overflow-y-auto rounded-3xl border border-white/10 bg-[#161618]/95 p-5 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight text-white">Anime4K</h3>
            {isUpscalerActive ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4CAF50]" />
            ) : isUnavailable ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Hourglass className="h-4 w-4 shrink-0 text-zinc-400" />
            )}
            {isUpscalerActive && backendLabel && (
              <span className="rounded-full border border-[#4CAF50]/35 bg-[#4CAF50]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#86EFAC]">
                {backendLabel}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            {isUpscalerActive
              ? `${activePresetMeta.label} • ${activeTierMeta.label} (клавиша U для быстрого сравнения)`
              : isUnavailable
                ? 'GPU-ускорение недоступно на этом устройстве'
                : !videoHasFrame || preset !== 'off'
                  ? 'Активируется после запуска видео'
                  : 'Выберите пресет для улучшения изображения (клавиша U)'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={!isUpscalerActive}
            onClick={onToggleSplitCompare}
            title={
              isUpscalerActive
                ? 'Сравнение До / После (разделитель поверх видео)'
                : 'Включите Anime4K для сравнения До / После'
            }
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              splitCompare && isUpscalerActive
                ? 'border-[#4CAF50]/50 bg-[#4CAF50]/20 text-[#86EFAC]'
                : 'border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            <span>До / После</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange(activeTab === 'filters' ? 'anime4k' : 'filters')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'filters'
                ? 'border-[#4A4259] bg-[#4A4259] text-white'
                : 'border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Фильтры</span>
            {filtersModified && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#4CAF50]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть панель Anime4K"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-zinc-400 transition-colors hover:bg-white/[0.14] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {activeTab === 'anime4k' ? (
        <div className="mt-4 space-y-4">
          <div className="space-y-2.5">
            <div>
              <div className="text-xs font-semibold text-zinc-200">Тип улучшения</div>
              <div className="mt-0.5 text-xs text-zinc-400">{activePresetMeta.description}</div>
            </div>

            <div className="flex flex-wrap gap-2">
              {ANIME4K_PRESET_OPTIONS.map((option) => {
                const isSelected = preset === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onSelectPreset(option.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-medium transition-colors ${getOptionButtonClass(
                      isSelected,
                      option.accent
                    )}`}
                  >
                    {option.badgeIcon === 'thumbs_up' && (
                      <ThumbsUp className="h-3.5 w-3.5 text-[#4CAF50]" />
                    )}
                    {option.badgeIcon === 'flame' && (
                      <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                    )}
                    <span>{option.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-white/[0.06] pt-3.5">
            <div>
              <div className="text-xs font-semibold text-zinc-200">Режим обработки</div>
              <div className="mt-0.5 text-xs text-zinc-400">{activeTierMeta.description}</div>
            </div>

            <div className="flex flex-wrap gap-2">
              {ANIME4K_TIER_OPTIONS.map((option) => {
                const isSelected = tier === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onSelectTier(option.value)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-medium transition-colors ${getOptionButtonClass(
                      isSelected,
                      option.accent
                    )}`}
                  >
                    {option.badgeIcon === 'thumbs_up' && (
                      <ThumbsUp className="h-3.5 w-3.5 text-[#4CAF50]" />
                    )}
                    {option.badgeIcon === 'flame' && (
                      <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                    )}
                    <span>{option.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-zinc-200">Цветокоррекция видео</div>
              <div className="mt-0.5 text-xs text-zinc-400">
                Применяется поверх встроенного плеера и Anime4K
              </div>
            </div>
            <button
              type="button"
              disabled={!filtersModified}
              onClick={onResetFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.14] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сбросить</span>
            </button>
          </div>

          <div className="space-y-3">
            {(
              [
                { key: 'brightness', label: 'Яркость' },
                { key: 'contrast', label: 'Контраст' },
                { key: 'saturation', label: 'Насыщенность' }
              ] as const
            ).map((item) => {
              const value = filters[item.key]
              const isDefault = value === DEFAULT_VIDEO_FILTERS[item.key]
              return (
                <div
                  key={item.key}
                  className="space-y-1.5 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-200">{item.label}</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        isDefault ? 'text-zinc-400' : 'text-[#86EFAC]'
                      }`}
                    >
                      {value}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    step={1}
                    value={value}
                    aria-label={item.label}
                    onChange={(event) => {
                      const next: VideoFilters = {
                        ...filters,
                        [item.key]: Number(event.target.value)
                      }
                      onChangeFiltersDraft(next)
                    }}
                    onPointerUp={(event) => {
                      const next: VideoFilters = {
                        ...filters,
                        [item.key]: Number(event.currentTarget.value)
                      }
                      onCommitFilters(next)
                    }}
                    onKeyUp={(event) => {
                      const next: VideoFilters = {
                        ...filters,
                        [item.key]: Number(event.currentTarget.value)
                      }
                      onCommitFilters(next)
                    }}
                    onBlur={(event) => {
                      const next: VideoFilters = {
                        ...filters,
                        [item.key]: Number(event.currentTarget.value)
                      }
                      onCommitFilters(next)
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[#4CAF50]"
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
