import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, X } from 'lucide-react'
import type { ReleaseFilterRequest } from '@shared/types/release'
import {
  AGE_RATING_OPTIONS,
  CATEGORY_OPTIONS,
  cleanFilterRequest,
  COUNTRY_OPTIONS,
  GENRE_OPTIONS,
  SEASON_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS
} from '../constants/catalog'
import { DRAWER_TRANSITION, MODAL_BACKDROP_TRANSITION } from '../utils/motion'

interface FilterDrawerProps {
  open: boolean
  initialFilter: ReleaseFilterRequest
  onClose: () => void
  onApply: (filter: ReleaseFilterRequest) => void
  onReset: () => void
}

interface FilterDrawerContentProps {
  initialFilter: ReleaseFilterRequest
  onClose: () => void
  onApply: (filter: ReleaseFilterRequest) => void
  onReset: () => void
}

function parseYearInput(raw: string): number | undefined {
  const trimmed = raw.trim()
  if (!trimmed) {
    return undefined
  }
  const value = Number.parseInt(trimmed, 10)
  if (!Number.isFinite(value) || value < 1900 || value > 2100) {
    return undefined
  }
  return value
}

function FilterDrawerContent({
  initialFilter,
  onClose,
  onApply,
  onReset
}: FilterDrawerContentProps): React.JSX.Element {
  const [country, setCountry] = useState<string>(() => initialFilter.country ?? '')
  const [categoryId, setCategoryId] = useState<number | null>(
    () => initialFilter.category_id ?? null
  )
  const [statusId, setStatusId] = useState<number | null>(() => initialFilter.status_id ?? null)
  const [season, setSeason] = useState<number | null>(() => initialFilter.season ?? null)
  const [startYear, setStartYear] = useState<string>(() =>
    initialFilter.start_year != null ? String(initialFilter.start_year) : ''
  )
  const [endYear, setEndYear] = useState<string>(() =>
    initialFilter.end_year != null ? String(initialFilter.end_year) : ''
  )
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() =>
    initialFilter.genres ? [...initialFilter.genres] : []
  )
  const [genreQuery, setGenreQuery] = useState<string>('')
  const [ageRatings, setAgeRatings] = useState<number[]>(() =>
    initialFilter.age_ratings ? [...initialFilter.age_ratings] : []
  )
  const [sort, setSort] = useState<number>(() => initialFilter.sort ?? 0)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const visibleGenres = useMemo(() => {
    const normalized = genreQuery.trim().toLowerCase()
    if (!normalized) {
      return GENRE_OPTIONS
    }
    return GENRE_OPTIONS.filter((genre) => genre.toLowerCase().includes(normalized))
  }, [genreQuery])

  const toggleGenre = (genre: string): void => {
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((item) => item !== genre) : [...prev, genre]
    )
  }

  const toggleAgeRating = (ratingId: number): void => {
    setAgeRatings((prev) =>
      prev.includes(ratingId) ? prev.filter((item) => item !== ratingId) : [...prev, ratingId]
    )
  }

  const handleReset = (): void => {
    setCountry('')
    setCategoryId(null)
    setStatusId(null)
    setSeason(null)
    setStartYear('')
    setEndYear('')
    setSelectedGenres([])
    setAgeRatings([])
    setSort(0)
    setGenreQuery('')
    onReset()
  }

  const handleApply = (): void => {
    const next = cleanFilterRequest({
      country: country || undefined,
      category_id: categoryId ?? undefined,
      status_id: statusId ?? undefined,
      season: season ?? undefined,
      start_year: parseYearInput(startYear),
      end_year: parseYearInput(endYear),
      genres: selectedGenres.length > 0 ? selectedGenres : undefined,
      age_ratings: ageRatings.length > 0 ? ageRatings : undefined,
      sort
    })
    onApply(next)
  }

  return (
    <motion.div
      key="filter-drawer-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
    >
      <div className="flex-1" onClick={onClose} />

      <motion.div
        key="filter-drawer-panel"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={DRAWER_TRANSITION}
        className="flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#141417] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="text-lg font-semibold text-white">Фильтр</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть фильтр"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Страна
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCountry('')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  country === ''
                    ? 'bg-[#4A4259] text-white'
                    : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                }`}
              >
                Любая
              </button>
              {COUNTRY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCountry(option.value)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    country === option.value
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Категория
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryId(null)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  categoryId === null
                    ? 'bg-[#4A4259] text-white'
                    : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                }`}
              >
                Любая
              </button>
              {CATEGORY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategoryId(option.value)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    categoryId === option.value
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                Жанры
              </label>
              {selectedGenres.length > 0 && (
                <span className="text-xs font-medium text-zinc-400">
                  Выбрано: {selectedGenres.length}
                </span>
              )}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={genreQuery}
                onChange={(event) => setGenreQuery(event.target.value)}
                placeholder="Найти жанр..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#18181B] py-2 pr-3 pl-8 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
              />
            </div>

            <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-white/[0.06] bg-[#18181B]/60 p-2.5">
              {visibleGenres.map((genre) => {
                const isSelected = selectedGenres.includes(genre)
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      isSelected
                        ? 'bg-[#4A4259] text-white'
                        : 'border border-white/[0.06] bg-[#222226] text-zinc-300 hover:bg-[#2B2B31]'
                    }`}
                  >
                    {genre}
                  </button>
                )
              })}
              {visibleGenres.length === 0 && (
                <span className="px-1 py-2 text-xs text-zinc-500">Жанры не найдены</span>
              )}
            </div>
          </section>

          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Года
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1960}
                max={2035}
                value={startYear}
                onChange={(event) => setStartYear(event.target.value)}
                placeholder="От (напр. 2015)"
                className="w-full rounded-xl border border-white/[0.08] bg-[#18181B] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
              />
              <input
                type="number"
                min={1960}
                max={2035}
                value={endYear}
                onChange={(event) => setEndYear(event.target.value)}
                placeholder="До (напр. 2026)"
                className="w-full rounded-xl border border-white/[0.08] bg-[#18181B] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
              />
            </div>
          </section>

          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Сезон
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSeason(null)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  season === null
                    ? 'bg-[#4A4259] text-white'
                    : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                }`}
              >
                Любой
              </button>
              {SEASON_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSeason(option.value)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    season === option.value
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Статус
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStatusId(null)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  statusId === null
                    ? 'bg-[#4A4259] text-white'
                    : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                }`}
              >
                Любой
              </button>
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusId(option.value)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    statusId === option.value
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              Возрастное ограничение
            </label>
            <div className="flex flex-wrap gap-2">
              {AGE_RATING_OPTIONS.map((option) => {
                const isSelected = ageRatings.includes(option.value)
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => toggleAgeRating(option.value)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#4A4259] text-white'
                        : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="space-y-2.5">
            <label
              htmlFor="filter-sort-select"
              className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase"
            >
              Сортировка
            </label>
            <select
              id="filter-sort-select"
              value={sort}
              onChange={(event) => setSort(Number(event.target.value))}
              className="w-full cursor-pointer rounded-xl border border-white/[0.08] bg-[#18181B] px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} className="bg-[#18181B] text-white">
                  {option.label}
                </option>
              ))}
            </select>
          </section>
        </div>

        <div className="flex items-center gap-3 border-t border-white/[0.08] bg-[#141417] px-5 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 cursor-pointer rounded-full border border-white/[0.12] bg-[#18181B] px-4 py-2.5 text-sm font-medium text-zinc-200 transition-all hover:bg-[#222226] active:scale-[0.98]"
          >
            Сбросить
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 cursor-pointer rounded-full bg-[#EAEAEA] px-4 py-2.5 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98]"
          >
            Применить
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function FilterDrawer({
  open,
  initialFilter,
  onClose,
  onApply,
  onReset
}: FilterDrawerProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {open && (
        <FilterDrawerContent
          initialFilter={initialFilter}
          onClose={onClose}
          onApply={onApply}
          onReset={onReset}
        />
      )}
    </AnimatePresence>
  )
}
