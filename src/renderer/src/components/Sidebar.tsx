import { Bookmark, Compass, Home, Play, Search } from 'lucide-react'

export type NavSection = 'home' | 'discover' | 'bookmarks' | 'search'

interface SidebarProps {
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
}

interface NavItem {
  id: NavSection
  label: string
  icon: typeof Home
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'discover', label: 'Обзор', icon: Compass },
  { id: 'bookmarks', label: 'Закладки', icon: Bookmark },
  { id: 'search', label: 'Поиск', icon: Search }
]

export function Sidebar({ activeSection, onSelectSection }: SidebarProps): React.JSX.Element {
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

      <div className="mt-auto rounded-xl border border-white/[0.06] bg-[#18181B] px-3 py-2.5">
        <div className="text-xs font-medium text-zinc-300">Гостевой режим</div>
        <div className="mt-0.5 text-[11px] text-zinc-500">Каталог и поиск доступны без входа</div>
      </div>
    </aside>
  )
}
