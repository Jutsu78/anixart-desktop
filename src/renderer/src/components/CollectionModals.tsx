import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bookmark, Check, FolderPlus, Layers, Loader2, Lock, LogIn, Plus, X } from 'lucide-react'
import {
  flattenUniqueCollections,
  useCreateCollection,
  useMyCollectionsForRelease,
  useReleaseCollections,
  useToggleReleaseInMyCollection
} from '../hooks/useDiscover'
import { pluralize } from '../utils/format'
import { MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'

interface CreateCollectionModalProps {
  open: boolean
  initialReleaseId?: number
  onClose: () => void
  onCreated?: (collectionId: number) => void
}

export function CreateCollectionModal({
  open,
  initialReleaseId,
  onClose,
  onCreated
}: CreateCollectionModalProps): React.JSX.Element {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const createCollection = useCreateCollection()

  useEffect(() => {
    if (!open) {
      return
    }
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setErrorMsg('Введите название коллекции')
      return
    }
    setErrorMsg(null)
    createCollection.mutate(
      {
        title: cleanTitle,
        description: description.trim(),
        is_private: isPrivate,
        releases: initialReleaseId ? [initialReleaseId] : []
      },
      {
        onSuccess: (res) => {
          setTitle('')
          setDescription('')
          setIsPrivate(false)
          onClose()
          if (res.collection?.id && onCreated) {
            onCreated(res.collection.id)
          }
        },
        onError: (err) => setErrorMsg(err.message)
      }
    )
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="create-collection-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="create-collection-card"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <FolderPlus className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Новая коллекция</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-[#222226] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="collection-title-input" className="font-medium text-zinc-400">
                    Название
                  </label>
                  <span className="text-zinc-500">{title.length}/80</span>
                </div>
                <input
                  id="collection-title-input"
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Например: Лучшие тайтлы 2026"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="collection-desc-input" className="font-medium text-zinc-400">
                    Описание
                  </label>
                  <span className="text-zinc-500">{description.length}/1000</span>
                </div>
                <textarea
                  id="collection-desc-input"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Кратко расскажите о подборке..."
                  className="w-full resize-none rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsPrivate((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#222226]/70 px-4 py-3 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex items-center gap-3">
                  <Lock className="h-4 w-4 text-zinc-400" />
                  <div>
                    <div className="text-xs font-medium text-zinc-100">Приватная коллекция</div>
                    <div className="text-[11px] text-zinc-500">Видна только вам</div>
                  </div>
                </div>
                <span
                  className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    isPrivate ? 'bg-[#4A4259]' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white transition-transform ${
                      isPrivate ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              {errorMsg && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-[#2B2B31]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={createCollection.isPending}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:opacity-60"
                >
                  {createCollection.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Создать
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface ReleaseCollectionsModalProps {
  open: boolean
  releaseId: number
  isAuthenticated: boolean
  onClose: () => void
  onOpenAuth: () => void
  onOpenCollection: (collectionId: number) => void
}

export function ReleaseCollectionsModal({
  open,
  releaseId,
  isAuthenticated,
  onClose,
  onOpenAuth,
  onOpenCollection
}: ReleaseCollectionsModalProps): React.JSX.Element {
  const [tab, setTab] = useState<'my' | 'all'>(isAuthenticated ? 'my' : 'all')
  const [createOpen, setCreateOpen] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const myQuery = useMyCollectionsForRelease(releaseId, open && isAuthenticated && tab === 'my')
  const allQuery = useReleaseCollections(releaseId, open && tab === 'all')
  const toggleRelease = useToggleReleaseInMyCollection()

  useEffect(() => {
    if (!open) {
      return
    }
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !createOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, createOpen, onClose])

  const myCollections = useMemo(
    () => flattenUniqueCollections(myQuery.data?.pages),
    [myQuery.data?.pages]
  )
  const allCollections = useMemo(
    () => flattenUniqueCollections(allQuery.data?.pages),
    [allQuery.data?.pages]
  )

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="release-collections-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MODAL_BACKDROP_TRANSITION}
            onClick={onClose}
            className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          >
            <motion.div
              key="release-collections-card"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={MODAL_CONTENT_TRANSITION}
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 text-zinc-400" />
                  <h2 className="text-base font-semibold text-white">Коллекции</h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-[#222226] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border-b border-white/[0.06] px-5 py-3">
                <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] p-1">
                  <button
                    type="button"
                    onClick={() => setTab('my')}
                    className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                      tab === 'my' ? 'bg-[#4A4259] text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Добавить в свою
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('all')}
                    className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                      tab === 'all'
                        ? 'bg-[#4A4259] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Коллекции с релизом
                  </button>
                </div>
              </div>

              {feedback && (
                <div className="mx-5 mt-3 rounded-xl border border-white/[0.08] bg-[#222226] px-3.5 py-2 text-xs text-zinc-200">
                  {feedback}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5">
                {tab === 'my' ? (
                  !isAuthenticated ? (
                    <div className="flex flex-col items-center py-8 text-center">
                      <p className="text-sm text-zinc-300">
                        Войдите в аккаунт, чтобы добавлять релизы в свои коллекции.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose()
                          onOpenAuth()
                        }}
                        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] hover:bg-white"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Войти в аккаунт
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-[#222226]/50 px-4 py-3 text-xs font-medium text-zinc-200 transition-colors hover:border-[#4A4259] hover:bg-[#4A4259]/15"
                      >
                        <Plus className="h-4 w-4" />
                        Создать новую коллекцию
                      </button>

                      {myQuery.isPending ? (
                        <div className="space-y-2">
                          {Array.from({ length: 3 }, (_, idx) => (
                            <div
                              key={idx}
                              className="h-14 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]"
                            />
                          ))}
                        </div>
                      ) : myCollections.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500">
                          У вас пока нет созданных коллекций.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {myCollections.map((col) => {
                            const hasRelease = Boolean(col.has_release)
                            return (
                              <button
                                key={col.id}
                                type="button"
                                disabled={toggleRelease.isPending}
                                onClick={() => {
                                  setFeedback(null)
                                  toggleRelease.mutate(
                                    { collectionId: col.id, releaseId, add: !hasRelease },
                                    {
                                      onSuccess: () =>
                                        setFeedback(
                                          hasRelease
                                            ? `Удалено из «${col.title}»`
                                            : `Добавлено в «${col.title}»`
                                        ),
                                      onError: (err) => setFeedback(err.message)
                                    }
                                  )
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors disabled:opacity-60 ${
                                  hasRelease
                                    ? 'border-[#4A4259] bg-[#4A4259]/20'
                                    : 'border-white/[0.08] bg-[#222226]/70 hover:bg-[#2A2A30]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-medium text-zinc-100">
                                    {col.title}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-zinc-400">
                                    {col.release_count != null
                                      ? pluralize(col.release_count, 'релиз', 'релиза', 'релизов')
                                      : 'Коллекция'}
                                    {col.is_private ? ' • Приватная' : ''}
                                  </div>
                                </div>

                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                                    hasRelease
                                      ? 'border-[#4A4259] bg-[#4A4259] text-white'
                                      : 'border-white/20 text-transparent'
                                  }`}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              </button>
                            )
                          })}

                          {myQuery.hasNextPage && (
                            <div className="flex justify-center pt-1">
                              <button
                                type="button"
                                disabled={myQuery.isFetchingNextPage}
                                onClick={() => {
                                  void myQuery.fetchNextPage()
                                }}
                                className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-1.5 text-xs text-zinc-200 hover:bg-[#2B2B31]"
                              >
                                Показать ещё
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                ) : allQuery.isPending ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }, (_, idx) => (
                      <div
                        key={idx}
                        className="h-16 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]"
                      />
                    ))}
                  </div>
                ) : allCollections.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-500">
                    Этот релиз пока не добавлен в публичные коллекции.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {allCollections.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          onClose()
                          onOpenCollection(col.id)
                        }}
                        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#222226]/70 p-2.5 text-left transition-colors hover:border-white/[0.16] hover:bg-[#2A2A30]"
                      >
                        <div className="h-12 w-20 shrink-0 overflow-hidden rounded-xl bg-[#18181B]">
                          {col.image ? (
                            <img
                              src={col.image}
                              alt={col.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-zinc-600">
                              <Layers className="h-4 w-4" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-zinc-100">
                            {col.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-400">
                            <span className="truncate">{col.creator?.login || 'Автор'}</span>
                            <span>•</span>
                            <span className="inline-flex shrink-0 items-center gap-1">
                              <Bookmark className="h-3 w-3" />
                              {col.favorites_count}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}

                    {allQuery.hasNextPage && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          disabled={allQuery.isFetchingNextPage}
                          onClick={() => {
                            void allQuery.fetchNextPage()
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-1.5 text-xs text-zinc-200 hover:bg-[#2B2B31]"
                        >
                          {allQuery.isFetchingNextPage ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Загрузка...
                            </>
                          ) : (
                            'Показать ещё'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CreateCollectionModal
        open={createOpen}
        initialReleaseId={releaseId}
        onClose={() => setCreateOpen(false)}
        onCreated={() => setFeedback('Коллекция создана и релиз добавлен')}
      />
    </>
  )
}
