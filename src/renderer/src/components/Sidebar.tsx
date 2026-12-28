import { useState } from 'react'
import {
  Bookmark,
  Compass,
  Home,
  LogIn,
  LogOut,
  MoreVertical,
  Play,
  Search,
  Settings,
  User,
  Users
} from 'lucide-react'
import type { AuthSessionState } from '@shared/types/auth'

export type NavSection = 'home' | 'discover' | 'bookmarks' | 'search' | 'profile'

interface SidebarProps {
  activeSection: NavSection
  session: AuthSessionState | undefined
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
  { id: 'search', label: 'Поиск', icon: Search }
]

export function Sidebar({
  activeSection,
  session,
  onSelectSection,
  onOpenAuth,
  onOpenEditProfile,
  onOpenFriends,
  onSignOut
}: SidebarProps): React.JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)

  const isAuthenticated = Boolean(session?.isAuthenticated)
  const profile = session?.profile ?? null
  const displayName = profile?.login || session?.login || 'Профиль'
  const avatarUrl = profile?.avatar ?? null
  const badgeIcon =
    profile?.badge?.image_small_url || profile?.badge?.image_url || profile?.badge?.url || null

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-white/[0.08] bg-[#141417] px-3 py-4 select-none">
      <div className="mb-6 flex items-center gap-3 px-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A4259] text-white shadow-sm">
          <Play className="h-4 w-4 fill-current" />
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold tracking-tight text-white">Anixart</div>
          <div className="text-[11px] font-medium text-zinc-500">Desktop v11.3</div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeSection === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#4A4259] text-white'
                  : 'text-zinc-400 hover:bg-[#222226] hover:text-zinc-100'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="relative mt-auto">
        {isAuthenticated ? (
          <div
            onContextMenu={(event) => {
              event.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition-colors ${
              activeSection === 'profile'
                ? 'border-[#4A4259] bg-[#4A4259]/20'
                : 'border-white/[0.08] bg-[#18181B]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onSelectSection('profile')
              }}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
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
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Меню профиля"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <>
                <div onClick={() => setMenuOpen(false)} className="fixed inset-0 z-20" />
                <div className="absolute right-0 bottom-full left-0 z-30 mb-2 rounded-2xl border border-white/[0.1] bg-[#18181B] p-1.5 shadow-2xl">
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
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#18181B] p-3">
            <div className="text-xs font-medium text-zinc-200">Гостевой режим</div>
            <div className="mt-0.5 text-[11px] text-zinc-500">
              Войдите для синхронизации закладок и истории
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-3 py-2 text-xs font-semibold text-[#111113] transition-colors hover:bg-white"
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
