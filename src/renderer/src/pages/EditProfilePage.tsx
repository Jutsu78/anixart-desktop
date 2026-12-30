import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  AtSign,
  Award,
  Camera,
  ChevronRight,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  Mail,
  Share2,
  Shield,
  ShieldBan,
  Trash2,
  User
} from 'lucide-react'
import type { AuthSessionState } from '@shared/types/auth'
import type { PrivacyField, PrivacyLevel, ProfileSocialEditPayload } from '@shared/types/profile'
import {
  BadgePickerModal,
  BlocklistModal,
  ChangeLoginModal,
  ChangePasswordModal,
  PrivacyPickerModal,
  SocialsModal
} from '../components/EditProfileModals'
import { LoginHistoryModal } from '../components/ProfileModals'
import {
  useDeleteAvatar,
  useEditProfilePrivacy,
  useEditProfileStatus,
  usePickAndUploadAvatar,
  useProfileDetails,
  useProfilePreferences,
  useProfileSocials
} from '../hooks/useProfile'

interface EditProfilePageProps {
  session: AuthSessionState | undefined
  onBack: () => void
  onSignOut: () => void
}

const PRIVACY_LABELS: Record<PrivacyLevel, string> = {
  0: 'Все пользователи',
  1: 'Только друзья',
  2: 'Только я'
}

interface PrivacyRowConfig {
  field: PrivacyField
  label: string
  key: 'privacy_stats' | 'privacy_counts' | 'privacy_social' | 'privacy_friend_requests'
}

const PRIVACY_ROWS: readonly PrivacyRowConfig[] = [
  {
    field: 'stats',
    label: 'Статистика, оценки и история просмотра',
    key: 'privacy_stats'
  },
  {
    field: 'counts',
    label: 'Комментарии, коллекции, видео и друзья',
    key: 'privacy_counts'
  },
  {
    field: 'social',
    label: 'Социальные сети',
    key: 'privacy_social'
  },
  {
    field: 'friendRequests',
    label: 'Заявки в друзья',
    key: 'privacy_friend_requests'
  }
]

export function EditProfilePage({
  session,
  onBack,
  onSignOut
}: EditProfilePageProps): React.JSX.Element {
  const profileId = session?.profileId ?? null
  const isAuthenticated = Boolean(session?.isAuthenticated)

  const profileQuery = useProfileDetails(profileId, isAuthenticated && profileId !== null)
  const prefsQuery = useProfilePreferences(isAuthenticated)
  const socialsQuery = useProfileSocials(undefined, isAuthenticated)

  const editStatus = useEditProfileStatus()
  const editPrivacy = useEditProfilePrivacy()
  const pickUploadAvatar = usePickAndUploadAvatar()
  const deleteAvatar = useDeleteAvatar()

  const [statusDraft, setStatusDraft] = useState<string | null>(null)
  const [avatarError, setAvatarError] = useState(false)
  const [badgePickerOpen, setBadgePickerOpen] = useState(false)
  const [socialsOpen, setSocialsOpen] = useState(false)
  const [blocklistOpen, setBlocklistOpen] = useState(false)
  const [changeLoginOpen, setChangeLoginOpen] = useState(false)
  const [loginHistoryOpen, setLoginHistoryOpen] = useState(false)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)
  const [activePrivacyRow, setActivePrivacyRow] = useState<PrivacyRowConfig | null>(null)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (message: string): void => {
    setToast(message)
  }

  useEffect(() => {
    if (!toast) {
      return
    }
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const profile = profileQuery.data?.profile ?? session?.profile ?? null
  const prefs = prefsQuery.data
  const socials = socialsQuery.data

  const serverStatus = prefs?.status ?? profile?.status ?? ''
  const statusValue = statusDraft ?? serverStatus
  const isStatusDirty = statusDraft !== null && statusDraft.trim() !== serverStatus.trim()

  const currentAvatar = prefs?.avatar ?? profile?.avatar ?? null
  const currentLogin = profile?.login ?? session?.login ?? 'Профиль'
  const activeBadge = prefs?.badge ?? profile?.badge ?? null
  const badgeIcon =
    activeBadge?.image_small_url || activeBadge?.image_url || activeBadge?.url || null

  const socialValues: ProfileSocialEditPayload = {
    tgPage: socials?.tgPage ?? profile?.tg_page ?? '',
    discordPage: socials?.discord_page ?? profile?.discord_page ?? '',
    ttPage: socials?.tt_page ?? profile?.tt_page ?? '',
    instPage: socials?.inst_page ?? profile?.inst_page ?? ''
  }

  const filledSocialsSummary = [
    socialValues.tgPage ? 'Telegram' : null,
    socialValues.discordPage ? 'Discord' : null,
    socialValues.ttPage ? 'TikTok' : null,
    socialValues.instPage ? 'Instagram' : null
  ]
    .filter(Boolean)
    .join(', ')

  const handleSaveStatus = (): void => {
    const next = statusValue.trim().slice(0, 80)
    editStatus.mutate(next, {
      onSuccess: () => {
        setStatusDraft(null)
        showToast('Статус сохранён')
      },
      onError: (err) => showToast(err.message)
    })
  }

  const handlePickAvatar = (): void => {
    pickUploadAvatar.mutate(undefined, {
      onSuccess: (res) => {
        if (res) {
          setAvatarError(false)
          showToast('Аватар обновлён')
        }
      },
      onError: (err) => showToast(err.message)
    })
  }

  const handleDeleteAvatar = (): void => {
    deleteAvatar.mutate(undefined, {
      onSuccess: () => {
        setAvatarError(false)
        showToast('Аватар удалён')
      },
      onError: (err) => showToast(err.message)
    })
  }

  const getPrivacyLevel = (row: PrivacyRowConfig): PrivacyLevel => {
    const raw = prefs?.[row.key]
    if (raw === 0 || raw === 1 || raw === 2) {
      return raw
    }
    return 0
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#18181B] text-zinc-200 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-lg font-semibold text-white">Редактировать профиль</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-2xl space-y-6 pb-8">
          <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              Профиль
            </h2>

            <div className="flex flex-col items-center gap-3 py-2">
              <div className="relative h-24 w-24">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/[0.1] bg-[#222226] text-zinc-500">
                  {currentAvatar && !avatarError ? (
                    <img
                      key={currentAvatar}
                      src={currentAvatar}
                      alt={currentLogin}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-10 w-10" />
                  )}
                </div>

                <button
                  type="button"
                  disabled={pickUploadAvatar.isPending || Boolean(prefs?.is_change_avatar_banned)}
                  onClick={handlePickAvatar}
                  title="Изменить аватар"
                  className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#E54D62] text-white shadow-lg ring-3 ring-[#18181B] transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pickUploadAvatar.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </button>
              </div>

              {prefs?.is_change_avatar_banned ? (
                <span className="text-xs text-amber-300">Смена аватара временно ограничена</span>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={pickUploadAvatar.isPending}
                    onClick={handlePickAvatar}
                    className="cursor-pointer text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-50"
                  >
                    Выбрать фото
                  </button>
                  {currentAvatar && (
                    <button
                      type="button"
                      disabled={deleteAvatar.isPending}
                      onClick={handleDeleteAvatar}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-300 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Удалить
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="profile-status-input" className="font-medium text-zinc-400">
                  Статус
                </label>
                <span className="text-zinc-500">{statusValue.length}/80</span>
              </div>
              <div className="flex gap-2">
                <input
                  id="profile-status-input"
                  type="text"
                  maxLength={80}
                  value={statusValue}
                  onChange={(event) => setStatusDraft(event.target.value)}
                  placeholder="Расскажите о себе..."
                  className="min-w-0 flex-1 rounded-2xl border border-white/[0.1] bg-[#222226] px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                />
                <button
                  type="button"
                  disabled={!isStatusDirty || editStatus.isPending}
                  onClick={handleSaveStatus}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-semibold text-[#111113] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {editStatus.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Сохранить
                </button>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#222226]/55">
              <button
                type="button"
                onClick={() => setBadgePickerOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Award className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Значок</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                      {badgeIcon && (
                        <img
                          src={badgeIcon}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-4 w-4 object-contain"
                        />
                      )}
                      <span className="truncate">{activeBadge?.name || 'Не выбран'}</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>

              <button
                type="button"
                onClick={() => setChangeLoginOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <AtSign className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Никнейм</div>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">{currentLogin}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>

              <button
                type="button"
                onClick={() => setSocialsOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Share2 className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Социальные сети</div>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {filledSocialsSummary || 'Не указаны'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>
            </div>
          </section>

          <section className="space-y-3 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-zinc-400" />
              <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Приватность
              </h2>
            </div>

            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#222226]/55">
              {PRIVACY_ROWS.map((row) => {
                const level = getPrivacyLevel(row)
                return (
                  <button
                    key={row.field}
                    type="button"
                    onClick={() => setActivePrivacyRow(row)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100">{row.label}</div>
                      <div className="mt-0.5 text-xs text-zinc-400">{PRIVACY_LABELS[level]}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => setBlocklistOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ShieldBan className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Блоклист</div>
                    <div className="mt-0.5 text-xs text-zinc-400">Заблокированные пользователи</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>
            </div>
          </section>

          <section className="space-y-3 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              Аккаунт
            </h2>

            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#222226]/55">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Email</div>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {prefs?.email_hint || 'Не указан'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setChangePasswordOpen(true)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#222226]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <KeyRound className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100">Пароль</div>
                    <div className="mt-0.5 text-xs text-zinc-400">Изменить пароль от аккаунта</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>

              <div className="space-y-3 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Link2 className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div>
                    <div className="text-sm font-medium text-zinc-100">Привязка к сервисам</div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      Управление привязкой доступно в мобильном приложении Anixart
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 pl-7 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#18181B] px-3.5 py-2.5">
                    <span className="text-xs font-medium text-zinc-200">Telegram</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        prefs?.is_telegram_bound
                          ? 'bg-[#4CAF50]/15 text-[#4CAF50]'
                          : 'bg-[#222226] text-zinc-500'
                      }`}
                    >
                      {prefs?.is_telegram_bound ? 'Привязан' : 'Не привязан'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#18181B] px-3.5 py-2.5">
                    <span className="text-xs font-medium text-zinc-200">Google</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        prefs?.is_google_bound
                          ? 'bg-[#4CAF50]/15 text-[#4CAF50]'
                          : 'bg-[#222226] text-zinc-500'
                      }`}
                    >
                      {prefs?.is_google_bound ? 'Привязан' : 'Не привязан'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSignOutConfirmOpen(true)}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              Выйти из учетной записи
            </button>
          </section>
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none fixed right-6 bottom-6 z-50 rounded-full border border-white/[0.12] bg-[#222226] px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}

      {profileId !== null && (
        <>
          <BadgePickerModal
            open={badgePickerOpen}
            profileId={profileId}
            activeBadgeId={activeBadge?.id ?? null}
            onClose={() => setBadgePickerOpen(false)}
            onNotify={showToast}
          />
          <LoginHistoryModal
            open={loginHistoryOpen}
            profileId={profileId}
            currentLogin={currentLogin}
            onClose={() => setLoginHistoryOpen(false)}
          />
        </>
      )}

      <SocialsModal
        open={socialsOpen}
        initialValues={socialValues}
        onClose={() => setSocialsOpen(false)}
        onNotify={showToast}
      />

      <BlocklistModal
        open={blocklistOpen}
        onClose={() => setBlocklistOpen(false)}
        onNotify={showToast}
      />

      <ChangeLoginModal
        open={changeLoginOpen}
        currentLogin={currentLogin}
        onClose={() => setChangeLoginOpen(false)}
        onOpenHistory={() => setLoginHistoryOpen(true)}
        onNotify={showToast}
      />

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onNotify={showToast}
      />

      <PrivacyPickerModal
        open={activePrivacyRow !== null}
        title={activePrivacyRow?.label ?? ''}
        currentLevel={activePrivacyRow ? getPrivacyLevel(activePrivacyRow) : 0}
        isSaving={editPrivacy.isPending}
        onClose={() => setActivePrivacyRow(null)}
        onSelect={(level) => {
          if (!activePrivacyRow) {
            return
          }
          const field = activePrivacyRow.field
          setActivePrivacyRow(null)
          editPrivacy.mutate(
            { field, permission: level },
            {
              onSuccess: () => showToast('Настройка приватности обновлена'),
              onError: (err) => showToast(err.message)
            }
          )
        }}
      />

      {signOutConfirmOpen && (
        <div
          onClick={() => setSignOutConfirmOpen(false)}
          className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-white/[0.1] bg-[#18181B] p-6 shadow-2xl"
          >
            <h2 className="text-base font-semibold text-white">Выйти из учетной записи?</h2>
            <p className="mt-2 text-sm text-zinc-400">
              После выхода локальная синхронизация списков и закладок будет приостановлена до
              следующего входа.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSignOutConfirmOpen(false)}
                className="cursor-pointer rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31]"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setSignOutConfirmOpen(false)
                  onSignOut()
                }}
                className="cursor-pointer rounded-full bg-red-500 px-5 py-2 text-xs font-semibold text-white hover:bg-red-400"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
