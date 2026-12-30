import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { History, Loader2, RefreshCw, User, Users, X } from 'lucide-react'
import type { ProfileDetails, ProfileLoginHistoryItem } from '@shared/types/profile'
import { useProfileFriends, useProfileLoginHistory } from '../hooks/useProfile'
import { formatUnixDate } from '../utils/format'
import { MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'

interface FriendsModalProps {
  open: boolean
  profileId: number | null
  title?: string
  onClose: () => void
  onOpenProfile: (profileId: number) => void
}

interface FriendRowProps {
  friend: ProfileDetails
  onOpen: (id: number) => void
}

function FriendRow({ friend, onOpen }: FriendRowProps): React.JSX.Element {
  const [avatarError, setAvatarError] = useState(false)
  const badgeIcon =
    friend.badge?.image_small_url || friend.badge?.image_url || friend.badge?.url || null

  return (
    <button
      type="button"
      onClick={() => onOpen(friend.id)}
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#222226]/70 p-3 text-left transition-colors hover:border-white/[0.14] hover:bg-[#2A2A30]"
    >
      <div className="relative h-11 w-11 shrink-0">
        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#18181B] text-zinc-500">
          {friend.avatar && !avatarError ? (
            <img
              src={friend.avatar}
              alt={friend.login}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <User className="h-5 w-5" />
          )}
        </div>
        {friend.is_online && (
          <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#4CAF50] ring-2 ring-[#222226]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-zinc-100">{friend.login}</span>
          {badgeIcon && (
            <img
              src={badgeIcon}
              alt=""
              referrerPolicy="no-referrer"
              className="h-4 w-4 shrink-0 object-contain"
            />
          )}
        </div>
        <div className="mt-0.5 truncate text-xs text-zinc-400">
          {friend.is_online
            ? 'В сети'
            : friend.status?.trim() ||
              (friend.last_activity_time > 0
                ? `Был(а) ${formatUnixDate(friend.last_activity_time)}`
                : 'Не в сети')}
        </div>
      </div>
    </button>
  )
}

export function FriendsModal({
  open,
  profileId,
  title = 'Друзья',
  onClose,
  onOpenProfile
}: FriendsModalProps): React.JSX.Element {
  const query = useProfileFriends(profileId, open)

  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const friends = useMemo(() => {
    const pages = query.data?.pages
    if (!pages) {
      return []
    }
    const seen = new Set<number>()
    const list: ProfileDetails[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [query.data?.pages])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="friends-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="friends-modal-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">{title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {query.isPending ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      key={index}
                      className="h-16 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]/70"
                    />
                  ))}
                </div>
              ) : query.isError ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <p className="text-sm text-zinc-400">
                    {query.error?.message || 'Не удалось загрузить список друзей.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void query.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-1.5 text-xs font-semibold text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : friends.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-medium text-zinc-200">Друзей пока нет</p>
                  <p className="mt-1 text-xs text-zinc-500">Качество важнее количества</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.map((friend) => (
                    <FriendRow
                      key={friend.id}
                      friend={friend}
                      onOpen={(id) => {
                        onClose()
                        onOpenProfile(id)
                      }}
                    />
                  ))}

                  {query.hasNextPage && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={query.isFetchingNextPage}
                        onClick={() => {
                          void query.fetchNextPage()
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31] disabled:opacity-60"
                      >
                        {query.isFetchingNextPage ? (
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
  )
}

interface LoginHistoryModalProps {
  open: boolean
  profileId: number | null
  currentLogin?: string
  onClose: () => void
}

export function LoginHistoryModal({
  open,
  profileId,
  currentLogin,
  onClose
}: LoginHistoryModalProps): React.JSX.Element {
  const query = useProfileLoginHistory(profileId, open)

  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const items = useMemo(() => {
    const pages = query.data?.pages
    if (!pages) {
      return []
    }
    const seen = new Set<number>()
    const list: ProfileLoginHistoryItem[] = []
    for (const page of pages) {
      for (const item of page.content) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          list.push(item)
        }
      }
    }
    return list
  }, [query.data?.pages])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="login-history-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="login-history-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">История никнейма</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {currentLogin && (
                <div className="mb-3 rounded-2xl border border-[#4A4259]/50 bg-[#4A4259]/15 px-4 py-3">
                  <div className="text-[11px] text-zinc-400">Текущий никнейм</div>
                  <div className="mt-0.5 text-sm font-semibold text-white">{currentLogin}</div>
                </div>
              )}

              {query.isPending ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={index}
                      className="h-14 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]/70"
                    />
                  ))}
                </div>
              ) : query.isError ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-zinc-400">
                    {query.error?.message || 'Не удалось загрузить историю никнеймов.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void query.refetch()
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-1.5 text-xs font-semibold text-[#111113]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Повторить
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="py-8 text-center text-sm text-zinc-400">
                  Никнейм ещё ни разу не менялся.
                </div>
              ) : (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#222226]/65 px-4 py-3"
                    >
                      <span className="truncate text-sm font-medium text-zinc-100">
                        {item.newLogin}
                      </span>
                      <span className="shrink-0 text-xs text-zinc-400">
                        {formatUnixDate(item.timestamp)}
                      </span>
                    </div>
                  ))}

                  {query.hasNextPage && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        disabled={query.isFetchingNextPage}
                        onClick={() => {
                          void query.fetchNextPage()
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31] disabled:opacity-60"
                      >
                        {query.isFetchingNextPage ? (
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
  )
}
