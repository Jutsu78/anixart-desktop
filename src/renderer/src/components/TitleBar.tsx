import type { CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import type { AppIconId } from '@shared/types/settings'
import { EASE_OUT_EXPO } from '../utils/motion'
import { AppLogo } from './AppLogo'

interface TitleBarProps {
  appIcon: AppIconId
  canGoBack: boolean
  onBack: () => void
}

type AppRegionStyle = CSSProperties & {
  WebkitAppRegion?: 'drag' | 'no-drag'
}

const DRAG_STYLE: AppRegionStyle = {
  WebkitAppRegion: 'drag',
  backgroundColor: 'var(--anix-titlebar-bg)',
  borderColor: 'var(--anix-titlebar-border)'
}

const NO_DRAG_STYLE: AppRegionStyle = {
  WebkitAppRegion: 'no-drag'
}

export function TitleBar({ appIcon, canGoBack, onBack }: TitleBarProps): React.JSX.Element {
  return (
    <header
      style={DRAG_STYLE}
      className="relative z-[110] flex h-8 w-full shrink-0 items-center justify-between border-b pr-[140px] pl-3 transition-colors duration-150 select-none"
    >
      <div className="flex min-w-0 items-center gap-2">
        <AnimatePresence initial={false}>
          {canGoBack && (
            <motion.button
              key="titlebar-back"
              type="button"
              style={NO_DRAG_STYLE}
              initial={{ opacity: 0, x: -6, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -6, scale: 0.9 }}
              transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
              onClick={onBack}
              title="Назад"
              aria-label="Назад"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--anix-titlebar-text)] transition-colors hover:bg-[var(--anix-titlebar-hover)] hover:text-[var(--anix-titlebar-hover-text)] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 items-center gap-2">
          <AppLogo iconId={appIcon} size={16} />
          <span className="truncate text-xs font-medium text-[var(--anix-titlebar-text)] select-none">
            Anixart
          </span>
        </div>
      </div>
    </header>
  )
}
