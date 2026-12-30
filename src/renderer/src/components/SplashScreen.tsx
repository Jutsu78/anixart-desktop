import { AnimatePresence, motion } from 'framer-motion'
import type { AppIconId } from '@shared/types/settings'
import { EASE_OUT_EXPO } from '../utils/motion'
import { AppLogo } from './AppLogo'

interface SplashScreenProps {
  visible: boolean
  appIcon: AppIconId
  resourceSaverMode: boolean
}

const SPLASH_GLOW_BY_ICON: Record<AppIconId, string> = {
  default:
    'radial-gradient(circle, rgba(255, 58, 104, 0.36) 0%, rgba(255, 120, 90, 0.14) 46%, transparent 72%)',
  classic:
    'radial-gradient(circle, rgba(255, 70, 108, 0.28) 0%, rgba(255, 120, 90, 0.1) 46%, transparent 72%)',
  dream:
    'radial-gradient(circle, rgba(224, 64, 251, 0.36) 0%, rgba(156, 39, 176, 0.14) 46%, transparent 72%)',
  frost:
    'radial-gradient(circle, rgba(0, 229, 255, 0.34) 0%, rgba(0, 176, 255, 0.14) 46%, transparent 72%)'
}

export function SplashScreen({
  visible,
  appIcon,
  resourceSaverMode
}: SplashScreenProps): React.JSX.Element | null {
  if (resourceSaverMode) {
    return null
  }

  const glowBackground = SPLASH_GLOW_BY_ICON[appIcon] ?? SPLASH_GLOW_BY_ICON.default

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="anixart-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.24, ease: EASE_OUT_EXPO } }}
          style={{ backgroundColor: 'var(--anix-bg-base)' }}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-[100] flex flex-col items-center justify-center select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: { type: 'spring', stiffness: 320, damping: 24, mass: 0.85 }
            }}
            exit={{
              opacity: 0,
              scale: 0.9,
              y: -14,
              transition: { duration: 0.22, ease: EASE_OUT_EXPO }
            }}
            className="relative flex flex-col items-center"
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: 1,
                scale: 1.08,
                transition: { duration: 0.45, ease: EASE_OUT_EXPO }
              }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              style={{ background: glowBackground }}
              className="pointer-events-none absolute -inset-16 rounded-full blur-2xl"
            />

            <div className="relative z-10 drop-shadow-2xl">
              <AppLogo iconId={appIcon} size={96} />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { delay: 0.1, duration: 0.24, ease: EASE_OUT_EXPO }
              }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.16 } }}
              className="relative z-10 mt-5 text-center"
            >
              <div className="text-lg font-bold tracking-tight text-white">Anixart Desktop</div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
