import { useState } from 'react'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { FilterDrawer } from './components/FilterDrawer'
import { Sidebar, type NavSection } from './components/Sidebar'
import { countActiveFilterFields, type HomeTabId } from './constants/catalog'
import { HomePage } from './pages/HomePage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { ReleaseStubPage } from './pages/ReleaseStubPage'
import { SearchPage } from './pages/SearchPage'

function App(): React.JSX.Element {
  const [activeSection, setActiveSection] = useState<NavSection>('home')
  const [activeHomeTab, setActiveHomeTab] = useState<HomeTabId>('anime')
  const [customFilter, setCustomFilter] = useState<ReleaseFilterRequest | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const handleSelectSection = (section: NavSection): void => {
    setActiveSection(section)
    setSelectedRelease(null)
  }

  const handleSelectHomeTab = (tab: HomeTabId): void => {
    setActiveHomeTab(tab)
    setCustomFilter(null)
    setSelectedRelease(null)
  }

  const handleApplyFilter = (filter: ReleaseFilterRequest): void => {
    setCustomFilter(countActiveFilterFields(filter) > 0 ? filter : null)
    setIsFilterOpen(false)
    setActiveSection('home')
    setSelectedRelease(null)
  }

  const handleResetFilter = (): void => {
    setCustomFilter(null)
    setIsFilterOpen(false)
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0E0E10] text-zinc-100">
      <Sidebar activeSection={activeSection} onSelectSection={handleSelectSection} />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0E0E10]">
        {selectedRelease ? (
          <ReleaseStubPage release={selectedRelease} onBack={() => setSelectedRelease(null)} />
        ) : activeSection === 'home' ? (
          <HomePage
            activeTab={activeHomeTab}
            customFilter={customFilter}
            onSelectTab={handleSelectHomeTab}
            onOpenFilter={() => setIsFilterOpen(true)}
            onResetFilter={() => setCustomFilter(null)}
            onSelectRelease={setSelectedRelease}
          />
        ) : activeSection === 'search' ? (
          <SearchPage
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onOpenFilter={() => setIsFilterOpen(true)}
            onSelectRelease={setSelectedRelease}
          />
        ) : activeSection === 'discover' ? (
          <PlaceholderPage
            title="Обзор"
            description="Подборки, рекомендации и расписание онгоингов появятся в следующих обновлениях."
          />
        ) : (
          <PlaceholderPage
            title="Закладки"
            description="Списки закладок и синхронизация прогресса просмотра появятся после подключения авторизации."
            showBookmarkStatuses
          />
        )}
      </main>

      <FilterDrawer
        open={isFilterOpen}
        initialFilter={customFilter ?? {}}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleApplyFilter}
        onReset={handleResetFilter}
      />
    </div>
  )
}

export default App
