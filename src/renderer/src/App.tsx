import { useState } from 'react'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { AuthModal } from './components/AuthModal'
import { FilterDrawer } from './components/FilterDrawer'
import { Sidebar, type NavSection } from './components/Sidebar'
import { countActiveFilterFields, type HomeTabId } from './constants/catalog'
import { useAuthSession, useSignOut } from './hooks/useAuth'
import { BookmarksPage } from './pages/BookmarksPage'
import { HomePage } from './pages/HomePage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { ProfileStubPage } from './pages/ProfileStubPage'
import { ReleasePage } from './pages/ReleasePage'
import { SearchPage } from './pages/SearchPage'

function App(): React.JSX.Element {
  const [activeSection, setActiveSection] = useState<NavSection>('home')
  const [activeHomeTab, setActiveHomeTab] = useState<HomeTabId>('anime')
  const [customFilter, setCustomFilter] = useState<ReleaseFilterRequest | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [releaseHistory, setReleaseHistory] = useState<number[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  const sessionQuery = useAuthSession()
  const signOut = useSignOut()
  const session = sessionQuery.data
  const isAuthenticated = Boolean(session?.isAuthenticated)

  const currentReleaseId =
    releaseHistory.length > 0 ? releaseHistory[releaseHistory.length - 1] : null

  const handleOpenReleaseById = (releaseId: number): void => {
    setReleaseHistory((prev) => {
      if (prev[prev.length - 1] === releaseId) {
        return prev
      }
      return [...prev, releaseId]
    })
  }

  const handleSelectRelease = (release: Release): void => {
    handleOpenReleaseById(release.id)
  }

  const handleBackFromRelease = (): void => {
    setReleaseHistory((prev) => prev.slice(0, -1))
  }

  const handleSelectSection = (section: NavSection): void => {
    setActiveSection(section)
    setReleaseHistory([])
  }

  const handleSelectHomeTab = (tab: HomeTabId): void => {
    setActiveHomeTab(tab)
    setCustomFilter(null)
    setReleaseHistory([])
  }

  const handleSelectGenre = (genre: string): void => {
    setReleaseHistory([])
    setActiveSection('home')
    setCustomFilter({ genres: [genre], sort: 0 })
  }

  const handleApplyFilter = (filter: ReleaseFilterRequest): void => {
    setCustomFilter(countActiveFilterFields(filter) > 0 ? filter : null)
    setIsFilterOpen(false)
    setActiveSection('home')
    setReleaseHistory([])
  }

  const handleResetFilter = (): void => {
    setCustomFilter(null)
    setIsFilterOpen(false)
  }

  const handleSignOut = (): void => {
    signOut.mutate(undefined, {
      onSuccess: () => {
        if (activeSection === 'profile') {
          setActiveSection('home')
        }
      }
    })
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0E0E10] text-zinc-100">
      <Sidebar
        activeSection={activeSection}
        session={session}
        onSelectSection={handleSelectSection}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0E0E10]">
        {currentReleaseId !== null ? (
          <ReleasePage
            key={currentReleaseId}
            releaseId={currentReleaseId}
            isAuthenticated={isAuthenticated}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBack={handleBackFromRelease}
            onOpenRelease={handleOpenReleaseById}
            onSelectGenre={handleSelectGenre}
          />
        ) : activeSection === 'home' ? (
          <HomePage
            activeTab={activeHomeTab}
            customFilter={customFilter}
            onSelectTab={handleSelectHomeTab}
            onOpenFilter={() => setIsFilterOpen(true)}
            onResetFilter={() => setCustomFilter(null)}
            onSelectRelease={handleSelectRelease}
          />
        ) : activeSection === 'search' ? (
          <SearchPage
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onOpenFilter={() => setIsFilterOpen(true)}
            onSelectRelease={handleSelectRelease}
          />
        ) : activeSection === 'bookmarks' ? (
          <BookmarksPage
            isAuthenticated={isAuthenticated}
            onOpenAuth={() => setIsAuthOpen(true)}
            onSelectRelease={handleSelectRelease}
          />
        ) : activeSection === 'profile' ? (
          <ProfileStubPage
            session={session}
            onSignOut={handleSignOut}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        ) : (
          <PlaceholderPage
            title="Обзор"
            description="Подборки, рекомендации и расписание онгоингов появятся в следующих обновлениях."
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

      <AuthModal open={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </div>
  )
}

export default App
