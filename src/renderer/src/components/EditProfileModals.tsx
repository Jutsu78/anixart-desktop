import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Award,
  Check,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Loader2,
  ShieldBan,
  User,
  X
} from 'lucide-react'
import type {
  PrivacyLevel,
  ProfileBadge,
  ProfileDetails,
  ProfileSocialEditPayload
} from '@shared/types/profile'
import {
  useBlocklist,
  useChangeLogin,
  useChangeLoginInfo,
  useChangePassword,
  useEditProfileSocials,
  useProfileBadges,
  useRemoveFromBlocklist,
  useRemoveProfileBadge,
  useSelectProfileBadge
} from '../hooks/useProfile'
import { formatUnixDate } from '../utils/format'
import { EASE_OUT_EXPO, MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'

interface BadgePickerModalProps {
  open: boolean
  profileId: number
  activeBadgeId: number | null
  onClose: () => void
  onNotify: (message: string) => void
}

function getBadgeImage(badge: ProfileBadge): string | null {
  return (
    badge.image_medium_url ||
    badge.image_url ||
    badge.image_preview_url ||
    badge.image_small_url ||
    badge.url ||
    null
  )
}

export function BadgePickerModal({
  open,
  profileId,
  activeBadgeId,
  onClose,
  onNotify
}: BadgePickerModalProps): React.JSX.Element {
  const badgesQuery = useProfileBadges(profileId, open)
  const selectBadge = useSelectProfileBadge()
  const removeBadge = useRemoveProfileBadge()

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

  const ownedBadges = useMemo(() => {
    const data = badgesQuery.data
    if (!data) {
      return []
    }
    const seen = new Set<number>()
    const all: ProfileBadge[] = []
    const collect = (items: ProfileBadge[] | undefined): void => {
      if (!items) {
        return
      }
      for (const item of items) {
        if (!seen.has(item.id)) {
          seen.add(item.id)
          all.push(item)
        }
      }
    }
    collect(data.showcased)
    collect(data.recent)
    for (const section of data.sections ?? []) {
      collect(section.content)
    }
    const hasTrue = all.some((b) => b.is_owned === true)
    const hasFalse = all.some((b) => b.is_owned === false)
    if (hasTrue && hasFalse) {
      return all.filter(
        (b) => b.is_owned === true || b.is_selected === true || b.id === activeBadgeId
      )
    }
    return all
  }, [badgesQuery.data, activeBadgeId])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="badge-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="badge-picker-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Award className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Выбор значка</h2>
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

            <div className="flex-1 overflow-y-auto p-5">
              {badgesQuery.isPending ? (
                <div className="grid grid-cols-3 gap-3">
                  {Array.from({ length: 6 }, (_, idx) => (
                    <div
                      key={idx}
                      className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]"
                    />
                  ))}
                </div>
              ) : ownedBadges.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-400">
                  У вас пока нет доступных значков для установки.
                </div>
              ) : (
                <div className="space-y-4">
                  {activeBadgeId !== null && (
                    <button
                      type="button"
                      disabled={removeBadge.isPending}
                      onClick={() => {
                        removeBadge.mutate(undefined, {
                          onSuccess: () => {
                            onNotify('Значок снят')
                            onClose()
                          },
                          onError: (err) => onNotify(err.message)
                        })
                      }}
                      className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-4 py-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#2B2B31] hover:text-white disabled:opacity-50"
                    >
                      Убрать значок из профиля
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {ownedBadges.map((badge) => {
                      const iconUrl = getBadgeImage(badge)
                      const isSelected = badge.id === activeBadgeId || Boolean(badge.is_selected)
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          disabled={selectBadge.isPending || removeBadge.isPending}
                          onClick={() => {
                            if (isSelected) {
                              removeBadge.mutate(undefined, {
                                onSuccess: () => {
                                  onNotify('Значок снят')
                                  onClose()
                                },
                                onError: (err) => onNotify(err.message)
                              })
                              return
                            }
                            selectBadge.mutate(badge.id, {
                              onSuccess: () => {
                                onNotify(`Установлен значок «${badge.name}»`)
                                onClose()
                              },
                              onError: (err) => onNotify(err.message)
                            })
                          }}
                          className={`relative flex cursor-pointer flex-col items-center rounded-2xl border p-3.5 text-center transition-colors disabled:opacity-50 ${
                            isSelected
                              ? 'border-[#4A4259] bg-[#4A4259]/25'
                              : 'border-white/[0.08] bg-[#222226]/70 hover:border-white/[0.16] hover:bg-[#2A2A30]'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#4A4259] text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#18181B]">
                            {iconUrl ? (
                              <img
                                src={iconUrl}
                                alt={badge.name}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 object-contain"
                              />
                            ) : (
                              <Award className="h-5 w-5 text-zinc-500" />
                            )}
                          </div>
                          <span className="mt-2 line-clamp-2 text-xs font-medium text-zinc-100">
                            {badge.name}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface SocialsModalProps {
  open: boolean
  initialValues: ProfileSocialEditPayload
  onClose: () => void
  onNotify: (message: string) => void
}

function SocialsModalForm({
  initialValues,
  onClose,
  onNotify
}: Omit<SocialsModalProps, 'open'>): React.JSX.Element {
  const [tgPage, setTgPage] = useState(initialValues.tgPage)
  const [discordPage, setDiscordPage] = useState(initialValues.discordPage)
  const [ttPage, setTtPage] = useState(initialValues.ttPage)
  const [instPage, setInstPage] = useState(initialValues.instPage)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const editSocials = useEditProfileSocials()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setErrorMsg(null)
    editSocials.mutate(
      {
        tgPage: tgPage.trim(),
        discordPage: discordPage.trim(),
        ttPage: ttPage.trim(),
        instPage: instPage.trim()
      },
      {
        onSuccess: () => {
          onNotify('Социальные сети обновлены')
          onClose()
        },
        onError: (err) => setErrorMsg(err.message)
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-5">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-400">Telegram</label>
        <input
          type="text"
          value={tgPage}
          onChange={(event) => setTgPage(event.target.value)}
          placeholder="username"
          className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-400">Discord</label>
        <input
          type="text"
          value={discordPage}
          onChange={(event) => setDiscordPage(event.target.value)}
          placeholder="username"
          className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-400">TikTok</label>
        <input
          type="text"
          value={ttPage}
          onChange={(event) => setTtPage(event.target.value)}
          placeholder="username"
          className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-zinc-400">Instagram</label>
        <input
          type="text"
          value={instPage}
          onChange={(event) => setInstPage(event.target.value)}
          placeholder="username"
          className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
        />
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2 text-xs font-medium text-zinc-300 hover:bg-[#2B2B31]"
        >
          Отмена
        </button>
        <button
          type="submit"
          disabled={editSocials.isPending}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] hover:bg-white disabled:opacity-60"
        >
          {editSocials.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Сохранить
        </button>
      </div>
    </form>
  )
}

export function SocialsModal({
  open,
  initialValues,
  onClose,
  onNotify
}: SocialsModalProps): React.JSX.Element {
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

  const formKey = `${initialValues.tgPage}|${initialValues.discordPage}|${initialValues.ttPage}|${initialValues.instPage}`

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="socials-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="socials-modal-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <h2 className="text-base font-semibold text-white">Социальные сети</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:bg-[#222226] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <SocialsModalForm
              key={formKey}
              initialValues={initialValues}
              onClose={onClose}
              onNotify={onNotify}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface PrivacyPickerModalProps {
  open: boolean
  title: string
  currentLevel: PrivacyLevel
  isSaving: boolean
  onClose: () => void
  onSelect: (level: PrivacyLevel) => void
}

const PRIVACY_LEVEL_OPTIONS: readonly { level: PrivacyLevel; label: string }[] = [
  { level: 0, label: 'Все пользователи' },
  { level: 1, label: 'Только друзья' },
  { level: 2, label: 'Только я' }
]

export function PrivacyPickerModal({
  open,
  title,
  currentLevel,
  isSaving,
  onClose,
  onSelect
}: PrivacyPickerModalProps): React.JSX.Element {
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="privacy-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
        >
          <motion.div
            key="privacy-sheet-panel"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.19, ease: EASE_OUT_EXPO }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border-x border-t border-white/10 bg-[#18181B] px-3 pt-3 pb-4 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
            <div className="mb-2 px-3 text-xs font-semibold text-zinc-400">{title}</div>
            <div className="space-y-1">
              {PRIVACY_LEVEL_OPTIONS.map((opt) => {
                const isSelected = currentLevel === opt.level
                return (
                  <button
                    key={opt.level}
                    type="button"
                    disabled={isSaving}
                    onClick={() => onSelect(opt.level)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors disabled:opacity-60 ${
                      isSelected ? 'bg-[#4A4259]/30 text-white' : 'text-zinc-200 hover:bg-[#222226]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="h-4 w-4 text-white" />}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface BlocklistModalProps {
  open: boolean
  onClose: () => void
  onNotify: (message: string) => void
}

interface BlockedUserRowProps {
  user: ProfileDetails
  isRemoving: boolean
  onUnblock: (id: number) => void
}

function BlockedUserRow({ user, isRemoving, onUnblock }: BlockedUserRowProps): React.JSX.Element {
  const [avatarError, setAvatarError] = useState(false)

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#222226]/70 px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#18181B] text-zinc-500">
          {user.avatar && !avatarError ? (
            <img
              src={user.avatar}
              alt={user.login}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <User className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-zinc-100">{user.login}</div>
          {user.added_date != null && user.added_date > 0 && (
            <div className="text-[11px] text-zinc-500">
              Добавлен {formatUnixDate(user.added_date)}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={isRemoving}
        onClick={() => onUnblock(user.id)}
        className="shrink-0 cursor-pointer rounded-full border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-red-500/15 hover:text-red-200 disabled:opacity-50"
      >
        Убрать
      </button>
    </div>
  )
}

export function BlocklistModal({
  open,
  onClose,
  onNotify
}: BlocklistModalProps): React.JSX.Element {
  const query = useBlocklist(open)
  const removeFromBlocklist = useRemoveFromBlocklist()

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

  const blockedUsers = useMemo(() => {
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
          key="blocklist-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="blocklist-modal-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShieldBan className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Блоклист</h2>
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

            <div className="flex-1 overflow-y-auto p-4">
              {query.isPending ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 3 }, (_, idx) => (
                    <div
                      key={idx}
                      className="h-14 animate-pulse rounded-2xl border border-white/[0.06] bg-[#222226]"
                    />
                  ))}
                </div>
              ) : query.isError ? (
                <div className="py-8 text-center text-sm text-red-300">
                  {query.error?.message || 'Не удалось загрузить чёрный список.'}
                </div>
              ) : blockedUsers.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-400">Чёрный список пуст.</div>
              ) : (
                <div className="space-y-2">
                  {blockedUsers.map((user) => (
                    <BlockedUserRow
                      key={user.id}
                      user={user}
                      isRemoving={removeFromBlocklist.isPending}
                      onUnblock={(id) => {
                        removeFromBlocklist.mutate(id, {
                          onSuccess: () =>
                            onNotify(`Пользователь ${user.login} удалён из блоклиста`),
                          onError: (err) => onNotify(err.message)
                        })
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

interface ChangeLoginModalProps {
  open: boolean
  currentLogin: string
  onClose: () => void
  onOpenHistory: () => void
  onNotify: (message: string) => void
}

export function ChangeLoginModal({
  open,
  currentLogin,
  onClose,
  onOpenHistory,
  onNotify
}: ChangeLoginModalProps): React.JSX.Element {
  const [newLogin, setNewLogin] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const infoQuery = useChangeLoginInfo(open)
  const changeLogin = useChangeLogin()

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

  const info = infoQuery.data
  const canChange = info ? info.is_change_available : true

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmed = newLogin.trim()
    if (!trimmed) {
      setErrorMsg('Введите новый никнейм')
      return
    }
    setErrorMsg(null)
    changeLogin.mutate(trimmed, {
      onSuccess: () => {
        setNewLogin('')
        onNotify('Никнейм успешно изменён')
        onClose()
      },
      onError: (err) => setErrorMsg(err.message)
    })
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="change-login-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="change-login-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <h2 className="text-base font-semibold text-white">Никнейм</h2>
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
              <div className="rounded-2xl border border-white/[0.08] bg-[#222226]/70 px-4 py-3">
                <div className="text-[11px] text-zinc-400">Текущий никнейм</div>
                <div className="mt-0.5 text-sm font-semibold text-white">{currentLogin}</div>
              </div>

              {infoQuery.isPending ? (
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Проверка доступности смены...
                </div>
              ) : !canChange ? (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  Смена никнейма временно недоступна.
                  {info?.next_change_available_at
                    ? ` Следующая смена возможна после ${formatUnixDate(info.next_change_available_at)}.`
                    : ''}
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Новый никнейм
                  </label>
                  <input
                    type="text"
                    value={newLogin}
                    onChange={(event) => setNewLogin(event.target.value)}
                    placeholder="Введите новый никнейм"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                  />
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenHistory()
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  <History className="h-3.5 w-3.5" />
                  История никнейма
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-[#2B2B31]"
                  >
                    Отмена
                  </button>
                  {canChange && (
                    <button
                      type="submit"
                      disabled={changeLogin.isPending}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:opacity-60"
                    >
                      {changeLogin.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Изменить
                    </button>
                  )}
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
  onNotify: (message: string) => void
}

export function ChangePasswordModal({
  open,
  onClose,
  onNotify
}: ChangePasswordModalProps): React.JSX.Element {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const changePassword = useChangePassword()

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
    if (!currentPassword || !newPassword) {
      setErrorMsg('Заполните все поля')
      return
    }
    if (newPassword.length < 6) {
      setErrorMsg('Новый пароль должен содержать минимум 6 символов')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Новые пароли не совпадают')
      return
    }
    setErrorMsg(null)
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('')
          setNewPassword('')
          setConfirmPassword('')
          onNotify('Пароль успешно изменён')
          onClose()
        },
        onError: (err) => setErrorMsg(err.message)
      }
    )
  }

  const inputType = showPasswords ? 'text' : 'password'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="change-password-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={MODAL_BACKDROP_TRANSITION}
          onClick={onClose}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            key="change-password-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={MODAL_CONTENT_TRANSITION}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.1] bg-[#18181B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Изменить пароль</h2>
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
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Текущий пароль
                </label>
                <input
                  type={inputType}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4A4259]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Новый пароль
                </label>
                <input
                  type={inputType}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4A4259]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Повторите новый пароль
                </label>
                <input
                  type={inputType}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#222226] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4A4259]"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
              >
                {showPasswords ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {showPasswords ? 'Скрыть пароли' : 'Показать пароли'}
              </button>

              {errorMsg && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-[#2B2B31]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={changePassword.isPending}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:opacity-60"
                >
                  {changePassword.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Сохранить
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
