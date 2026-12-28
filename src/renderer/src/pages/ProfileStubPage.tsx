import { useState } from 'react'
import { LogOut, User } from 'lucide-react'
import type { AuthSessionState } from '@shared/types/auth'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'

interface ProfileStubPageProps {
  session: AuthSessionState | undefined
  onSignOut: () => void
  onOpenAuth: () => void
}

export function ProfileStubPage({
  session,
  onSignOut,
  onOpenAuth
}: ProfileStubPageProps): React.JSX.Element {
  const [avatarError, setAvatarError] = useState(false)

  const profile = session?.profile ?? null
  const displayName = profile?.login || session?.login || 'Профиль'
  const badgeIcon = profile?.badge?.image_url || profile?.badge?.url || null

  if (!session?.isAuthenticated) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4">
          <h1 className="text-lg font-semibold text-white">Профиль</h1>
        </header>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex max-w-md flex-col items-center rounded-3xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
            <h2 className="text-base font-semibold text-white">Вы не авторизованы</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Войдите в аккаунт Anixart, чтобы открыть свой профиль и статистику.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-5 cursor-pointer rounded-full bg-[#EAEAEA] px-6 py-2.5 text-sm font-semibold text-[#111113] hover:bg-white"
            >
              Войти в аккаунт
            </button>
          </div>
        </div>
      </div>
    )
  }

  const statItems = profile
    ? [
        {
          label: BOOKMARK_STATUS_STYLES[1].label,
          value: profile.watching_count,
          color: BOOKMARK_STATUS_STYLES[1].color
        },
        {
          label: BOOKMARK_STATUS_STYLES[2].label,
          value: profile.plan_count,
          color: BOOKMARK_STATUS_STYLES[2].color
        },
        {
          label: BOOKMARK_STATUS_STYLES[3].label,
          value: profile.completed_count,
          color: BOOKMARK_STATUS_STYLES[3].color
        },
        {
          label: BOOKMARK_STATUS_STYLES[4].label,
          value: profile.hold_on_count,
          color: BOOKMARK_STATUS_STYLES[4].color
        },
        {
          label: BOOKMARK_STATUS_STYLES[5].label,
          value: profile.dropped_count,
          color: BOOKMARK_STATUS_STYLES[5].color
        }
      ]
    : []

  const watchedHours = profile ? Math.round(profile.watched_time / 60) : 0

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4">
        <h1 className="text-lg font-semibold text-white">Профиль</h1>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-red-500/25 bg-red-500/10 px-4 py-1.5 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Выйти из аккаунта
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-3xl space-y-5">
          <section className="flex flex-col items-center gap-5 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6 sm:flex-row">
            <div className="relative h-20 w-20 shrink-0">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-500">
                {profile?.avatar && !avatarError ? (
                  <img
                    src={profile.avatar}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-9 w-9" />
                )}
              </div>
              <span className="absolute right-0.5 bottom-0.5 h-4 w-4 rounded-full bg-[#4CAF50] ring-3 ring-[#18181B]" />
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="text-xl font-bold text-white">{displayName}</h2>
                {badgeIcon && (
                  <img
                    src={badgeIcon}
                    alt={profile?.badge?.name || ''}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 object-contain"
                  />
                )}
                {session.profileId != null && session.profileId > 0 && (
                  <span className="rounded-full border border-white/[0.08] bg-[#222226] px-2.5 py-0.5 text-xs text-zinc-400">
                    ID {session.profileId}
                  </span>
                )}
              </div>

              {profile?.status?.trim() && (
                <p className="mt-1.5 text-sm text-zinc-400">{profile.status.trim()}</p>
              )}

              {profile && (
                <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-zinc-400 sm:justify-start">
                  <span>
                    Серий просмотрено:{' '}
                    <strong className="text-zinc-100">
                      {profile.watched_episode_count.toLocaleString('ru-RU')}
                    </strong>
                  </span>
                  <span>
                    Время просмотра: <strong className="text-zinc-100">{watchedHours} ч</strong>
                  </span>
                  <span>
                    Избранное: <strong className="text-zinc-100">{profile.favorite_count}</strong>
                  </span>
                </div>
              )}
            </div>
          </section>

          {statItems.length > 0 && (
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {statItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-4 text-center"
                >
                  <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-400">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="mt-1.5 text-xl font-bold text-white">{item.value}</div>
                </div>
              ))}
            </section>
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] px-5 py-4 text-xs text-zinc-400">
            Полная страница профиля со статистикой динамики просмотров, друзьями, значками и
            настройками будет добавлена на следующем этапе.
          </div>
        </div>
      </div>
    </div>
  )
}
