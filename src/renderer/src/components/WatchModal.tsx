import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Search,
  Subtitles,
  Tv,
  X
} from 'lucide-react'
import type { Episode, EpisodeSource, EpisodeType } from '@shared/types/episode'
import { useEpisodes, useEpisodeSources, useEpisodeTypes } from '../hooks/useRelease'
import { formatSeconds, formatViewsShort, pluralize } from '../utils/format'

interface WatchModalProps {
  open: boolean
  releaseId: number
  releaseTitle: string
  onClose: () => void
}

type VoiceFilter = 'all' | 'dub' | 'sub'

const EMPTY_TYPES: EpisodeType[] = []
const EMPTY_SOURCES: EpisodeSource[] = []
const EMPTY_EPISODES: Episode[] = []

interface VoiceoverRowProps {
  item: EpisodeType
  onSelect: (item: EpisodeType) => void
}

function VoiceoverRow({ item, onSelect }: VoiceoverRowProps): React.JSX.Element {
  const [iconError, setIconError] = useState(false)

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-[#18181B] px-4 py-3 text-left transition-colors hover:border-white/[0.15] hover:bg-[#222226]"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#222226] text-zinc-400">
        {item.icon && !iconError ? (
          <img
            src={item.icon}
            alt={item.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setIconError(true)}
            className="h-full w-full object-cover"
          />
        ) : item.is_sub ? (
          <Subtitles className="h-5 w-5" />
        ) : (
          <Mic className="h-5 w-5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-semibold text-zinc-100">{item.name}</span>
          {item.is_sub && (
            <span className="rounded-md bg-[#4A4259] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
              СУБТИТРЫ
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
          <span>{pluralize(item.episodes_count, 'эпизод', 'эпизода', 'эпизодов')}</span>
          {item.workers?.trim() && (
            <>
              <span className="text-zinc-600">•</span>
              <span className="truncate text-zinc-500">{item.workers.trim()}</span>
            </>
          )}
        </div>
      </div>

      <div className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-zinc-400">
        <span>{formatViewsShort(item.view_count)}</span>
        <Eye className="h-3.5 w-3.5" />
      </div>
    </button>
  )
}

interface WatchModalContentProps {
  releaseId: number
  releaseTitle: string
  onClose: () => void
}

function WatchModalContent({
  releaseId,
  releaseTitle,
  onClose
}: WatchModalContentProps): React.JSX.Element {
  const [voiceFilter, setVoiceFilter] = useState<VoiceFilter>('all')
  const [selectedType, setSelectedType] = useState<EpisodeType | null>(null)
  const [selectedSource, setSelectedSource] = useState<EpisodeSource | null>(null)
  const [episodeSortAsc, setEpisodeSortAsc] = useState(true)
  const [episodeSearch, setEpisodeSearch] = useState('')
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null)

  const typesQuery = useEpisodeTypes(releaseId, true)
  const sourcesQuery = useEpisodeSources(releaseId, selectedType?.id ?? null, selectedType !== null)

  const sources = sourcesQuery.data ?? EMPTY_SOURCES
  const activeSource = useMemo(() => {
    if (selectedSource && sources.some((src) => src.id === selectedSource.id)) {
      return selectedSource
    }
    return sources[0] ?? null
  }, [selectedSource, sources])

  const episodesQuery = useEpisodes(
    releaseId,
    selectedType?.id ?? null,
    activeSource?.id ?? null,
    selectedType !== null && activeSource !== null
  )

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const allTypes = typesQuery.data ?? EMPTY_TYPES
  const dubCount = useMemo(() => allTypes.filter((item) => !item.is_sub).length, [allTypes])
  const subCount = useMemo(() => allTypes.filter((item) => item.is_sub).length, [allTypes])

  const filteredTypes = useMemo(() => {
    if (voiceFilter === 'dub') {
      return allTypes.filter((item) => !item.is_sub)
    }
    if (voiceFilter === 'sub') {
      return allTypes.filter((item) => item.is_sub)
    }
    return allTypes
  }, [allTypes, voiceFilter])

  const allEpisodes = episodesQuery.data ?? EMPTY_EPISODES

  const filteredEpisodes = useMemo(() => {
    const query = episodeSearch.trim().toLowerCase()
    const base = query
      ? allEpisodes.filter((ep) => {
          const name = (ep.name ?? `${ep.position} серия`).toLowerCase()
          return name.includes(query) || String(ep.position).includes(query)
        })
      : [...allEpisodes]

    base.sort((a, b) => (episodeSortAsc ? a.position - b.position : b.position - a.position))
    return base
  }, [allEpisodes, episodeSearch, episodeSortAsc])

  const handleSelectType = (item: EpisodeType): void => {
    setSelectedType(item)
    setSelectedSource(null)
    setSelectedEpisode(null)
    setEpisodeSearch('')
  }

  const handleBackToTypes = (): void => {
    setSelectedType(null)
    setSelectedSource(null)
    setSelectedEpisode(null)
    setEpisodeSearch('')
  }

  const headerTitle = selectedEpisode
    ? selectedEpisode.name?.trim() || `${selectedEpisode.position} серия`
    : selectedType
      ? 'Выберите серию'
      : 'Выберите вариант'

  const headerSubtitle = selectedEpisode
    ? [selectedType?.name, activeSource ? `Источник ${activeSource.name}` : null]
        .filter(Boolean)
        .join(' • ')
    : selectedType
      ? [selectedType.name, activeSource ? `Источник: ${activeSource.name}` : null]
          .filter(Boolean)
          .join(' • ')
      : releaseTitle

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141417] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {(selectedType || selectedEpisode) && (
              <button
                type="button"
                onClick={selectedEpisode ? () => setSelectedEpisode(null) : handleBackToTypes}
                aria-label="Назад"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-white">{headerTitle}</h2>
              <p className="truncate text-xs text-zinc-400">{headerSubtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {selectedType && !selectedEpisode && allEpisodes.length > 1 && (
              <button
                type="button"
                onClick={() => setEpisodeSortAsc((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>{episodeSortAsc ? '1 → N' : 'N → 1'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {selectedEpisode ? (
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0E0E10] px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#4A4259]/30 text-zinc-200">
                <Tv className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">
                Плеер будет подключён на следующем этапе
              </h3>
              <p className="mt-1 max-w-md text-xs text-zinc-400">
                Выбрана серия для воспроизведения. Ниже указаны реальные параметры потока из Anixart
                API.
              </p>
              {selectedEpisode.url && (
                <a
                  href={selectedEpisode.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-colors hover:bg-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Открыть ссылку в браузере
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-4">
              <h4 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
                Данные серии
              </h4>
              <dl className="mt-3 divide-y divide-white/[0.06] text-xs">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-zinc-400">Серия</dt>
                  <dd className="text-right font-medium text-zinc-100">
                    {selectedEpisode.name?.trim() || `${selectedEpisode.position} серия`} (позиция{' '}
                    {selectedEpisode.position})
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-zinc-400">Озвучка</dt>
                  <dd className="text-right font-medium text-zinc-100">{selectedType?.name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-zinc-400">Источник</dt>
                  <dd className="text-right font-medium text-zinc-100">{activeSource?.name}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-zinc-400">Режим iframe</dt>
                  <dd className="text-right font-mono font-medium text-zinc-100">
                    {String(selectedEpisode.iframe)}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 py-2">
                  <dt className="text-zinc-400">URL</dt>
                  <dd className="rounded-lg bg-[#0E0E10] px-2.5 py-1.5 font-mono text-[11px] break-all text-zinc-300 select-all">
                    {selectedEpisode.url}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-zinc-400">Сегменты (OP / ED)</dt>
                  <dd className="text-right font-medium text-zinc-100">
                    {selectedEpisode.segments?.opening || selectedEpisode.segments?.ending ? (
                      <div className="space-y-0.5">
                        {selectedEpisode.segments.opening && (
                          <div>
                            Опенинг: {formatSeconds(selectedEpisode.segments.opening.start)} –{' '}
                            {formatSeconds(selectedEpisode.segments.opening.end)}
                          </div>
                        )}
                        {selectedEpisode.segments.ending && (
                          <div>
                            Эндинг: {formatSeconds(selectedEpisode.segments.ending.start)} –{' '}
                            {formatSeconds(selectedEpisode.segments.ending.end)}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-zinc-500">Отсутствуют</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        ) : !selectedType ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center gap-1.5 border-b border-white/[0.06] px-5 py-3">
              {(
                [
                  { id: 'all', label: `Все (${allTypes.length})` },
                  { id: 'dub', label: `Озвучки (${dubCount})` },
                  { id: 'sub', label: `Субтитры (${subCount})` }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setVoiceFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    voiceFilter === tab.id
                      ? 'bg-[#4A4259] text-white'
                      : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {typesQuery.isPending ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Загрузка вариантов озвучки...
                </div>
              ) : typesQuery.isError ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <AlertCircle className="h-7 w-7 text-red-400" />
                  <p className="mt-2 text-sm text-zinc-300">
                    {typesQuery.error?.message || 'Не удалось загрузить озвучки.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void typesQuery.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-medium text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : filteredTypes.length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">
                  Доступные варианты не найдены.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredTypes.map((item) => (
                    <VoiceoverRow key={item.id} item={item} onSelect={handleSelectType} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {(sources.length > 1 || allEpisodes.length > 25) && (
              <div className="shrink-0 space-y-3 border-b border-white/[0.06] px-5 py-3">
                {sources.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-zinc-400">Источник:</span>
                    {sources.map((src) => {
                      const isActive = activeSource?.id === src.id
                      return (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => setSelectedSource(src)}
                          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-[#4A4259] text-white'
                              : 'border border-white/[0.08] bg-[#18181B] text-zinc-300 hover:bg-[#222226]'
                          }`}
                        >
                          {src.name} ({src.episodes_count})
                        </button>
                      )
                    })}
                  </div>
                )}

                {allEpisodes.length > 25 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={episodeSearch}
                      onChange={(event) => setEpisodeSearch(event.target.value)}
                      placeholder="Найти серию по номеру..."
                      className="w-full rounded-full border border-white/[0.08] bg-[#18181B] py-2 pr-8 pl-9 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                    />
                    {episodeSearch && (
                      <button
                        type="button"
                        onClick={() => setEpisodeSearch('')}
                        aria-label="Очистить фильтр серий"
                        className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              {sourcesQuery.isPending || episodesQuery.isPending ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Загрузка списка серий...
                </div>
              ) : sourcesQuery.isError || episodesQuery.isError ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <AlertCircle className="h-7 w-7 text-red-400" />
                  <p className="mt-2 text-sm text-zinc-300">
                    {sourcesQuery.error?.message ||
                      episodesQuery.error?.message ||
                      'Не удалось загрузить серии.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void sourcesQuery.refetch()
                      void episodesQuery.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-medium text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : filteredEpisodes.length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">Серии не найдены.</div>
              ) : (
                <div className="space-y-1.5">
                  {filteredEpisodes.map((episode) => {
                    const epName = episode.name?.trim() || `${episode.position} серия`
                    return (
                      <button
                        key={`${episode.sourceId ?? activeSource?.id}-${episode.position}`}
                        type="button"
                        onClick={() => setSelectedEpisode(episode)}
                        className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#18181B] px-4 py-3 text-left transition-colors hover:border-white/[0.14] hover:bg-[#222226]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#222226] text-zinc-300 group-hover:bg-[#4A4259] group-hover:text-white">
                            <Play className="h-3 w-3 fill-current" />
                          </span>
                          <span className="truncate text-sm font-medium text-zinc-100">
                            {epName}
                          </span>
                          {episode.is_filler && (
                            <span className="shrink-0 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Филлер
                            </span>
                          )}
                        </div>

                        <span
                          className={episode.is_watched ? 'text-[#4CAF50]' : 'text-zinc-600'}
                          title={episode.is_watched ? 'Просмотрено' : 'Не просмотрено'}
                        >
                          {episode.is_watched ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function WatchModal({
  open,
  releaseId,
  releaseTitle,
  onClose
}: WatchModalProps): React.JSX.Element | null {
  if (!open) {
    return null
  }

  return <WatchModalContent releaseId={releaseId} releaseTitle={releaseTitle} onClose={onClose} />
}
