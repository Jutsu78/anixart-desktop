import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'

interface ScreenshotLightboxProps {
  images: string[]
  activeIndex: number | null
  onClose: () => void
  onChangeIndex: (nextIndex: number) => void
}

export function ScreenshotLightbox({
  images,
  activeIndex,
  onClose,
  onChangeIndex
}: ScreenshotLightboxProps): React.JSX.Element {
  useEffect(() => {
    if (activeIndex === null) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + images.length) % images.length)
      } else if (event.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % images.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeIndex, images.length, onClose, onChangeIndex])

  const currentImage = activeIndex !== null ? images[activeIndex] : undefined

  const handlePrev = (): void => {
    if (activeIndex === null) {
      return
    }
    onChangeIndex((activeIndex - 1 + images.length) % images.length)
  }

  const handleNext = (): void => {
    if (activeIndex === null) {
      return
    }
    onChangeIndex((activeIndex + 1) % images.length)
  }

  return (
    <AnimatePresence>
      {activeIndex !== null && currentImage && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex flex-col items-center justify-center bg-black/92 p-6 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            className="mb-4 flex w-full max-w-5xl items-center justify-between"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="rounded-full border border-white/[0.1] bg-[#18181B] px-3.5 py-1 text-xs font-medium text-zinc-300">
              {activeIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть просмотр"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="relative flex max-h-[80vh] w-full max-w-5xl items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            {images.length > 1 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Предыдущий кадр"
                className="absolute left-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <motion.img
              key={currentImage}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={MODAL_CONTENT_TRANSITION}
              src={currentImage}
              alt={`Кадр ${activeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Следующий кадр"
                className="absolute right-2 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 active:scale-95"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
