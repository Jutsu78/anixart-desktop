import type { AppIconId } from '@shared/types/settings'
import logoClassic from '../assets/logo-classic.png'
import logoDefault from '../assets/logo-default.png'
import logoDream from '../assets/logo-dream.png'
import logoFrost from '../assets/logo-frost.png'

interface AppLogoProps {
  iconId?: AppIconId
  size?: number
  className?: string
  showText?: boolean
}

interface LogoThemeConfig {
  src: string
  tileClass: string
}

const LOGO_THEMES: Record<AppIconId, LogoThemeConfig> = {
  default: {
    src: logoDefault,
    tileClass: 'border-white/10 bg-gradient-to-br from-[#1B1924] to-[#100F15]'
  },
  classic: {
    src: logoClassic,
    tileClass: 'border-black/10 bg-gradient-to-br from-[#FFFFFF] to-[#F2F2F7]'
  },
  dream: {
    src: logoDream,
    tileClass: 'border-[#E040FB]/25 bg-gradient-to-br from-[#1F122E] to-[#120A1D]'
  },
  frost: {
    src: logoFrost,
    tileClass: 'border-[#00E5FF]/25 bg-gradient-to-br from-[#0E1F30] to-[#08131E]'
  }
}

export function AppLogo({
  iconId = 'default',
  size = 36,
  className = '',
  showText = false
}: AppLogoProps): React.JSX.Element {
  const theme = LOGO_THEMES[iconId] ?? LOGO_THEMES.default
  const borderRadius = size <= 20 ? 4 : Math.round(size * 0.22)
  const padding = size <= 20 ? 1 : Math.max(3, Math.round(size * 0.1))

  const iconTile = (
    <span
      data-dark-surface="true"
      style={{ width: size, height: size, borderRadius, padding }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden border shadow-sm select-none ${theme.tileClass}`}
    >
      <img
        src={theme.src}
        alt="Anixart Desktop"
        draggable={false}
        decoding="async"
        className="h-full w-full object-contain"
      />
    </span>
  )

  if (!showText) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center ${className}`.trim()}>
        {iconTile}
      </span>
    )
  }

  return (
    <div className={`inline-flex min-w-0 items-center gap-3 ${className}`.trim()}>
      {iconTile}
      <div className="min-w-0 leading-tight">
        <div className="truncate text-base font-bold tracking-tight text-white">Anixart</div>
        <div className="truncate text-[11px] font-semibold tracking-wide text-zinc-400">
          Desktop
        </div>
      </div>
    </div>
  )
}
