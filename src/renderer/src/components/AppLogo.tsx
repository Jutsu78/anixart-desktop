import { Play } from 'lucide-react'
import type { AppIconId } from '@shared/types/settings'

interface AppLogoProps {
  iconId: AppIconId
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_MAP = {
  sm: { box: 'h-9 w-9 rounded-xl', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11 rounded-2xl', icon: 'h-5 w-5' },
  lg: { box: 'h-14 w-14 rounded-2xl', icon: 'h-6 w-6' }
} as const

export function AppLogo({ iconId, size = 'sm' }: AppLogoProps): React.JSX.Element {
  const dims = SIZE_MAP[size]

  if (iconId === 'classic') {
    return (
      <div
        data-dark-surface="true"
        className={`flex shrink-0 items-center justify-center border border-black/10 bg-[#F4F4F6] text-[#E54D62] shadow-sm ${dims.box}`}
      >
        <Play className={`fill-current ${dims.icon}`} />
      </div>
    )
  }

  if (iconId === 'dream') {
    return (
      <div
        data-dark-surface="true"
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-[#EC4899] via-[#A855F7] to-[#6366F1] text-white shadow-sm ${dims.box}`}
      >
        <Play className={`fill-current ${dims.icon}`} />
      </div>
    )
  }

  if (iconId === 'frost') {
    return (
      <div
        data-dark-surface="true"
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-[#38BDF8] via-[#60A5FA] to-[#3B82F6] text-white shadow-sm ${dims.box}`}
      >
        <Play className={`fill-current ${dims.icon}`} />
      </div>
    )
  }

  return (
    <div
      data-dark-surface="true"
      className={`flex shrink-0 items-center justify-center border border-white/10 bg-[#1B1A22] text-[#E54D62] shadow-sm ${dims.box}`}
    >
      <Play className={`fill-current ${dims.icon}`} />
    </div>
  )
}
