import { useState } from 'react'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { AuthModal } from './components/AuthModal'
import { FilterDrawer } from './components/FilterDrawer'
import { FriendsModal } from './components/ProfileModals'
import { Sidebar, type NavSection } from './components/Sidebar'
import { countActiveFilterFields, type HomeTabId } from './constants/catalog'
import { useAuthSession, useSignOut } from './hooks/useAuth'
import { BookmarksPage, type BookmarksTabId } from './pages/BookmarksPage'
import { EditProfilePage } from './pages/EditProfilePage'
import { HomePage } from './pages/HomePage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReleasePage } from './pages/ReleasePage'
import { SearchPage } from './pages/SearchPage'

type OverlayView =
  | { kind: 'release'; releaseId: number }
  | { kind: 'profile'; profileId: number }
  | { kind: 'edit-profile' }

function App(): React.JSX.Element {
  const [activeSection, setActiveSection] = useState<NavSection>('home')
  const [activeHomeTab, setActiveHomeTab] = useState<HomeTabId>('anime')
  const [bookmarksTab, setBookmarksTab] = useState<BookmarksTabId>('watching')
  const [customFilter, setCustomFilter] = useState<ReleaseFilterRequest | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isMyFriendsOpen, setIsMyFriendsOpen] = useState(false)
  const [viewStack, setViewStack] = useState<OverlayView[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  const sessionQuery = useAuthSession()
  const signOut = useSignOut()
  const session = sessionQuery.data
  const isAuthenticated = Boolean(session?.isAuthenticated)
  const currentUserId = session?.profileId ?? null

  const currentView = viewStack.length > 0 ? viewStack[viewStack.length - 1] : null

  const handleOpenReleaseById = (releaseId: number): void => {
    setViewStack((prev) => {
      const top = prev[prev.length - 1]
      if (top?.kind === 'release' && top.releaseId === releaseId) {
        return prev
      }
      return [...prev, { kind: 'release', releaseId }]
    })
  }

  const handleOpenProfileById = (profileId: number): void => {
    setViewStack((prev) => {
      const top = prev[prev.length - 1]
      if (top?.kind === 'profile' && top.profileId === profileId) {
        return prev
      }
      return [...prev, { kind: 'profile', profileId }]
    })
  }

  const handleOpenEditProfile = (): void => {
    if (!isAuthenticated) {
      setIsAuthOpen(true)
      return
    }
    setViewStack((prev) => {
      const top = prev[prev.length - 1]
      if (top?.kind === 'edit-profile') {
        return prev
      }
      return [...prev, { kind: 'edit-profile' }]
    })
  }

  const handleSelectRelease = (release: Release): void => {
    handleOpenReleaseById(release.id)
  }

  const handlePopView = (): void => {
    setViewStack((prev) => prev.slice(0, -1))
  }

  const handleSelectSection = (section: NavSection): void => {
    setActiveSection(section)
    setViewStack([])
  }

  const handleOpenBookmarks = (tab?: BookmarksTabId): void => {
    if (tab) {
      setBookmarksTab(tab)
    }
    setActiveSection('bookmarks')
    setViewStack([])
  }

  const handleSelectHomeTab = (tab: HomeTabId): void => {
    setActiveHomeTab(tab)
    setCustomFilter(null)
    setViewStack([])
  }

  const handleSelectGenre = (genre: string): void => {
    setViewStack([])
    setActiveSection('home')
    setCustomFilter({ genres: [genre], sort: 0 })
  }

  const handleApplyFilter = (filter: ReleaseFilterRequest): void => {
    setCustomFilter(countActiveFilterFields(filter) > 0 ? filter : null)
    setIsFilterOpen(false)
    setActiveSection('home')
    setViewStack([])
  }

  const handleResetFilter = (): void => {
    setCustomFilter(null)
    setIsFilterOpen(false)
  }

  const handleSignOut = (): void => {
    signOut.mutate(undefined, {
      onSuccess: () => {
        setIsMyFriendsOpen(false)
        setViewStack([])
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
        onOpenEditProfile={handleOpenEditProfile}
        onOpenFriends={() => setIsMyFriendsOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0E0E10]">
        {currentView?.kind === 'release' ? (
          <ReleasePage
            key={`release-${currentView.releaseId}`}
            releaseId={currentView.releaseId}
            isAuthenticated={isAuthenticated}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBack={handlePopView}
            onOpenRelease={handleOpenReleaseById}
            onOpenProfile={handleOpenProfileById}
            onSelectGenre={handleSelectGenre}
          />
        ) : currentView?.kind === 'profile' ? (
          <ProfilePage
            key={`profile-${currentView.profileId}`}
            profileId={currentView.profileId}
            currentUserId={currentUserId}
            isAuthenticated={isAuthenticated}
            canGoBack
            onBack={handlePopView}
            onOpenAuth={() => setIsAuthOpen(true)}
            onOpenEditProfile={handleOpenEditProfile}
            onOpenRelease={handleOpenReleaseById}
            onOpenProfile={handleOpenProfileById}
            onOpenBookmarks={handleOpenBookmarks}
          />
        ) : currentView?.kind === 'edit-profile' ? (
          <EditProfilePage session={session} onBack={handlePopView} onSignOut={handleSignOut} />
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
            activeTab={bookmarksTab}
            onSelectTab={setBookmarksTab}
            onOpenAuth={() => setIsAuthOpen(true)}
            onSelectRelease={handleSelectRelease}
          />
        ) : activeSection === 'profile' ? (
          <ProfilePage
            key={`my-profile-${currentUserId ?? 'guest'}`}
            profileId={isAuthenticated ? currentUserId : null}
            currentUserId={currentUserId}
            isAuthenticated={isAuthenticated}
            canGoBack={false}
            onBack={handlePopView}
            onOpenAuth={() => setIsAuthOpen(true)}
            onOpenEditProfile={handleOpenEditProfile}
            onOpenRelease={handleOpenReleaseById}
            onOpenProfile={handleOpenProfileById}
            onOpenBookmarks={handleOpenBookmarks}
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

      <FriendsModal
        open={isMyFriendsOpen}
        profileId={currentUserId}
        title="Мои друзья"
        onClose={() => setIsMyFriendsOpen(false)}
        onOpenProfile={handleOpenProfileById}
      />
    </div>
  )
}

export default App
