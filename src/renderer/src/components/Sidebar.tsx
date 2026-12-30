import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Compass,
  Home,
  LogIn,
  LogOut,
  MoreVertical,
  Search,
  Settings,
  User,
  Users
} from 'lucide-react'
import type { AuthSessionState } from '@shared/types/auth'
import type { AppIconId } from '@shared/types/settings'
import { useUpdater } from '../hooks/useUpdater'
import { EASE_OUT_EXPO, PILL_SPRING } from '../utils/motion'
import { AppLogo } from './AppLogo'

export type NavSection = 'home' | 'discover' | 'bookmarks' | 'search' | 'settings' | 'profile'

interface SidebarProps {
  activeSection: NavSection
  session: AuthSessionState | undefined
  appIcon: AppIconId
  compact: boolean
  onSelectSection: (section: NavSection) => void
  onOpenAuth: () => void
  onOpenEditProfile: () => void
  onOpenFriends: () => void
  onSignOut: () => void
}

interface NavItem {
  id: Exclude<NavSection, 'profile'>
  label: string
  icon: typeof Home
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'discover', label: 'Обзор', icon: Compass },
  { id: 'bookmarks', label: 'Закладки', icon: Bookmark },
  { id: 'search', label: 'Поиск', icon: Search },
  { id: 'settings', label: 'Настройки', icon: Settings }
]

export function Sidebar({
  activeSection,
  session,
  appIcon,
  compact,
  onSelectSection,
  onOpenAuth,
  onOpenEditProfile,
  onOpenFriends,
  onSignOut
}: SidebarProps): React.JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const { state: updaterState } = useUpdater()

  const hasUpdateBadge =
    updaterState.status === 'downloading' || updaterState.status === 'downloaded'
  const isUpdateDownloaded = updaterState.status === 'downloaded'

  const isAuthenticated = Boolean(session?.isAuthenticated)
  const profile = session?.profile ?? null
  const displayName = profile?.login || session?.login || 'Профиль'
  const avatarUrl = profile?.avatar ?? null
  const badgeIcon =
    profile?.badge?.image_small_url || profile?.badge?.image_url || profile?.badge?.url || null

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-white/[0.08] bg-[#141417] py-4 transition-[width] duration-200 select-none ${
        compact ? 'w-[74px] items-center px-2' : 'w-56 px-3'
      }`}
    >
      <div
        className={`mb-6 flex items-center ${compact ? 'justify-center' : 'px-2.5'}`}
        title="Anixart Desktop"
      >
        <AppLogo iconId={appIcon} size={36} showText={!compact} />
      </div>

      <nav className={`flex flex-1 flex-col gap-1 ${compact ? 'w-full items-center' : ''}`}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeSection === item.id

          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              data-dark-surface={isActive ? 'true' : undefined}
              onClick={() => onSelectSection(item.id)}
              className={`relative flex cursor-pointer items-center rounded-full transition-colors active:scale-[0.98] ${
                compact
                  ? 'h-11 w-11 justify-center'
                  : 'w-full gap-3 px-3.5 py-2.5 text-sm font-medium'
              } ${isActive ? 'text-white' : 'text-zinc-400 hover:bg-[#222226] hover:text-zinc-100'}`}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-pill"
                  transition={PILL_SPRING}
                  className="pointer-events-none absolute inset-0 rounded-full bg-[#4A4259]"
                />
              )}
              <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" />
              {!compact && <span className="relative z-10 truncate">{item.label}</span>}
              {item.id === 'settings' && hasUpdateBadge && (
                <span
                  title={
                    isUpdateDownloaded ? 'Обновление готово к установке' : 'Загрузка обновления'
                  }
                  className={`z-10 h-2 w-2 shrink-0 rounded-full ${
                    isUpdateDownloaded
                      ? 'bg-[#4CAF50] shadow-[0_0_8px_rgba(76,175,80,0.7)]'
                      : 'animate-pulse bg-sky-400'
                  } ${compact ? 'absolute top-2 right-2' : 'ml-auto'}`}
                />
              )}
            </button>
          )
        })}
      </nav>

      <div className={`relative mt-auto ${compact ? 'w-full' : ''}`}>
        {isAuthenticated ? (
          <div
            onContextMenu={(event) => {
              event.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            className={`flex items-center rounded-2xl border transition-colors ${
              compact ? 'justify-center p-1.5' : 'gap-2.5 p-2.5'
            } ${
              activeSection === 'profile'
                ? 'border-[#4A4259] bg-[#4A4259]/20'
                : 'border-white/[0.08] bg-[#18181B]'
            }`}
          >
            <button
              type="button"
              title={displayName}
              onClick={() => {
                setMenuOpen(false)
                onSelectSection('profile')
              }}
              className={`flex cursor-pointer items-center text-left ${
                compact ? 'justify-center' : 'min-w-0 flex-1 gap-2.5'
              }`}
            >
              <div className="relative h-9 w-9 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#222226] text-zinc-400">
                  {avatarUrl && !avatarError ? (
                    <img
                      key={avatarUrl}
                      src={avatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </div>
                <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-[#4CAF50] ring-2 ring-[#18181B]" />
              </div>

              {!compact && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {displayName}
                    </span>
                    {badgeIcon && (
                      <img
                        src={badgeIcon}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-3.5 w-3.5 shrink-0 object-contain"
                      />
                    )}
                  </div>
                  <div className="truncate text-[11px] text-zinc-400">В сети</div>
                </div>
              )}
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Меню профиля"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            )}

            <AnimatePresence>
              {menuOpen && (
                <>
                  <div onClick={() => setMenuOpen(false)} className="fixed inset-0 z-20" />
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                    className={`absolute bottom-full z-30 mb-2 rounded-2xl border border-white/[0.1] bg-[#18181B] p-1.5 shadow-2xl ${
                      compact ? 'left-0 w-48' : 'right-0 left-0'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onSelectSection('profile')
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                    >
                      <User className="h-3.5 w-3.5 text-zinc-400" />
                      <span>Профиль</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenEditProfile()
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                    >
                      <Settings className="h-3.5 w-3.5 text-zinc-400" />
                      <span>Редактировать</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onOpenFriends()
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                    >
                      <Users className="h-3.5 w-3.5 text-zinc-400" />
                      <span>Мои друзья</span>
                    </button>
                    <div className="my-1 border-t border-white/[0.06]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        onSignOut()
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-300 transition-colors hover:bg-red-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Выйти из аккаунта</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        ) : compact ? (
          <button
            type="button"
            title="Войти в аккаунт"
            aria-label="Войти в аккаунт"
            onClick={onOpenAuth}
            className="mx-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#EAEAEA] text-[#111113] transition-all hover:bg-white active:scale-[0.96]"
          >
            <LogIn className="h-4 w-4" />
          </button>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-3">
            <div className="text-xs font-medium text-zinc-200">Гостевой режим</div>
            <div className="mt-0.5 text-[11px] text-zinc-500">
              Войдите для синхронизации закладок и истории
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-3 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Войти в аккаунт
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
