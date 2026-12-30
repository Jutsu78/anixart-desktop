import type { Transition, Variants } from 'framer-motion'

export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const PILL_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.85
}

export const TOGGLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 30,
  mass: 0.7
}

export const PAGE_TRANSITION: Transition = {
  duration: 0.18,
  ease: EASE_OUT_EXPO
}

export const MODAL_BACKDROP_TRANSITION: Transition = {
  duration: 0.16,
  ease: 'easeOut'
}

export const MODAL_CONTENT_TRANSITION: Transition = {
  duration: 0.18,
  ease: EASE_OUT_EXPO
}

export const DRAWER_TRANSITION: Transition = {
  duration: 0.21,
  ease: EASE_OUT_EXPO
}

export const TAB_CONTENT_VARIANTS: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction === 0 ? 0 : direction > 0 ? 18 : -18
  }),
  center: {
    opacity: 1,
    x: 0
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction === 0 ? 0 : direction > 0 ? -18 : 18
  })
}

export const TAB_CONTENT_TRANSITION: Transition = {
  duration: 0.17,
  ease: EASE_OUT_EXPO
}
