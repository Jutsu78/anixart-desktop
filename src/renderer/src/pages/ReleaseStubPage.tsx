import { useCallback, useState } from 'react'
import { ArrowLeft, Film, Star } from 'lucide-react'
import type { Release } from '@shared/types/release'
import { SEASON_LABELS } from '../constants/catalog'

interface ReleaseStubPageProps {
  release: Release
  onBack: () => void
}

export function ReleaseStubPage({ release, onBack }: ReleaseStubPageProps): React.JSX.Element {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleImageRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setImageLoaded(true)
    }
  }, [])

  const title = release.title_ru?.trim() || release.title_original?.trim() || 'Без названия'
  const seasonLabel = release.season ? SEASON_LABELS[release.season] : undefined

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-3.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.08] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Назад
        </button>
        <span className="truncate text-sm font-medium text-zinc-400">Релиз #{release.id}</span>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-white/[0.08] bg-[#18181B] p-6">
          <div className="flex flex-col gap-6 sm:flex-row">
            <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl bg-[#222226]">
              {!imageLoaded && !imageError && release.image && (
                <div className="absolute inset-0 animate-pulse bg-[#28282E]" />
              )}

              {release.image && !imageError ? (
                <img
                  key={release.image}
                  ref={handleImageRef}
                  src={release.image}
                  alt={title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                  className={`h-full w-full object-cover transition-opacity duration-200 ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-600">
                  <Film className="h-8 w-8" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <span className="inline-flex rounded-full bg-[#4A4259] px-3 py-0.5 text-xs font-medium text-white">
                  ID: {release.id}
                </span>
                <h1 className="mt-2 text-2xl font-bold text-white">{title}</h1>
                {release.title_original && release.title_original !== title && (
                  <p className="mt-1 text-sm text-zinc-400">{release.title_original}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                {release.category?.name && (
                  <span className="rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1">
                    {release.category.name}
                  </span>
                )}
                {release.status?.name && (
                  <span className="rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1">
                    {release.status.name}
                  </span>
                )}
                {(seasonLabel || release.year) && (
                  <span className="rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1">
                    {[seasonLabel, release.year ? `${release.year} г.` : null]
                      .filter(Boolean)
                      .join(' ')}
                  </span>
                )}
                {release.grade != null && release.grade > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 font-medium text-zinc-100">
                    {release.grade.toFixed(2)}
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  </span>
                )}
              </div>

              {release.description && (
                <p className="text-sm leading-relaxed text-zinc-300">{release.description}</p>
              )}

              <div className="rounded-xl border border-white/[0.08] bg-[#222226] px-4 py-3 text-xs text-zinc-400">
                Полная страница релиза с озвучками, сериями и встроенным плеером будет добавлена на
                следующем этапе.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
