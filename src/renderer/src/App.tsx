import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import type { Release, ReleaseFilterRequest } from '@shared/types/release'
import { AuthModal } from './components/AuthModal'
import { FilterDrawer } from './components/FilterDrawer'
import { FriendsModal } from './components/ProfileModals'
import { Sidebar, type NavSection } from './components/Sidebar'
import { SplashScreen } from './components/SplashScreen'
import { TitleBar } from './components/TitleBar'
import type { WatchInitialSelection } from './components/WatchModal'
import { countActiveFilterFields, type HomeTabId } from './constants/catalog'
import { useAuthSession, useSignOut } from './hooks/useAuth'
import { useRandomRelease } from './hooks/useDiscover'
import { FALLBACK_APP_SETTINGS, useAppSettings } from './hooks/useSettings'
import { BookmarksPage, type BookmarksTabId } from './pages/BookmarksPage'
import { CollectionDetailPage } from './pages/CollectionDetailPage'
import { CollectionsPage } from './pages/CollectionsPage'
import { DiscoverListPage } from './pages/DiscoverListPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { EditProfilePage } from './pages/EditProfilePage'
import { HomePage } from './pages/HomePage'
import { PopularPage } from './pages/PopularPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReleasePage } from './pages/ReleasePage'
import { SchedulePage } from './pages/SchedulePage'
import { SearchPage } from './pages/SearchPage'
import { SettingsPage } from './pages/SettingsPage'
import { EASE_OUT_EXPO, PAGE_TRANSITION } from './utils/motion'

type OverlayView =
  | {
      kind: 'release'
      releaseId: number
      isRandom?: boolean
      autoContinueSelection?: WatchInitialSelection
    }
  | { kind: 'profile'; profileId: number }
  | { kind: 'edit-profile' }
  | { kind: 'popular' }
  | { kind: 'schedule' }
  | { kind: 'collections' }
  | { kind: 'collection'; collectionId: number }
  | { kind: 'discover-list'; mode: 'watching' | 'recommendations' }

function App(): React.JSX.Element {
  const [activeSection, setActiveSection] = useState<NavSection>('home')
  const [selectedHomeTab, setSelectedHomeTab] = useState<HomeTabId | null>(null)
  const [selectedBookmarksTab, setSelectedBookmarksTab] = useState<BookmarksTabId | null>(null)
  const [customFilter, setCustomFilter] = useState<ReleaseFilterRequest | null>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isMyFriendsOpen, setIsMyFriendsOpen] = useState(false)
  const [viewStack, setViewStack] = useState<OverlayView[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [splashDismissed, setSplashDismissed] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const isCustomTitleBar = window.electron?.process?.platform === 'win32'

  const appSettingsQuery = useAppSettings()
  const sessionQuery = useAuthSession()
  const signOut = useSignOut()
  const randomRelease = useRandomRelease()

  const appSettings = appSettingsQuery.data ?? FALLBACK_APP_SETTINGS
  const settingsReady = appSettingsQuery.isFetched || appSettingsQuery.isError
  const showSplash = !splashDismissed && !(settingsReady && appSettings.resourceSaverMode)
  const activeHomeTab: HomeTabId = selectedHomeTab ?? appSettings.defaultHomeTab
  const bookmarksTab: BookmarksTabId = selectedBookmarksTab ?? appSettings.defaultBookmarksTab

  useEffect(() => {
    if (splashDismissed || !settingsReady || appSettings.resourceSaverMode) {
      return
    }
    const timer = window.setTimeout(() => {
      setSplashDismissed(true)
    }, 600)
    return () => window.clearTimeout(timer)
  }, [splashDismissed, settingsReady, appSettings.resourceSaverMode])

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-titlebar', isCustomTitleBar ? 'true' : 'false')
    root.setAttribute('data-fullscreen', isFullscreen ? 'true' : 'false')
  }, [isCustomTitleBar, isFullscreen])

  useEffect(() => {
    let active = true
    void window.anixart
      .isWindowFullscreen()
      .then((res) => {
        if (active && res.ok) {
          setIsFullscreen(Boolean(res.data.isFullscreen || document.fullscreenElement))
        }
      })
      .catch(() => {})

    const unsubscribe = window.anixart.onWindowFullscreenChange((nextFullscreen) => {
      setIsFullscreen(nextFullscreen || Boolean(document.fullscreenElement))
    })

    const handleDomFullscreen = (): void => {
      if (document.fullscreenElement) {
        setIsFullscreen(true)
      } else {
        void window.anixart
          .isWindowFullscreen()
          .then((res) => {
            if (active && res.ok) {
              setIsFullscreen(res.data.isFullscreen)
            } else if (active) {
              setIsFullscreen(false)
            }
          })
          .catch(() => {
            if (active) {
              setIsFullscreen(false)
            }
          })
      }
    }

    document.addEventListener('fullscreenchange', handleDomFullscreen)
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('fullscreenchange', handleDomFullscreen)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = (): void => {
      const resolvedTheme =
        appSettings.themeMode === 'system'
          ? mediaQuery.matches
            ? 'dark'
            : 'light'
          : appSettings.themeMode

      root.setAttribute('data-theme', resolvedTheme)
      root.setAttribute(
        'data-amoled',
        resolvedTheme === 'dark' && appSettings.amoledBlack ? 'true' : 'false'
      )
      root.setAttribute('data-reduced-motion', appSettings.resourceSaverMode ? 'true' : 'false')
    }

    applyTheme()
    mediaQuery.addEventListener('change', applyTheme)
    return () => mediaQuery.removeEventListener('change', applyTheme)
  }, [appSettings.themeMode, appSettings.amoledBlack, appSettings.resourceSaverMode])

  const session = sessionQuery.data
  const isAuthenticated = Boolean(session?.isAuthenticated)
  const currentUserId = session?.profileId ?? null

  const currentView = viewStack.length > 0 ? viewStack[viewStack.length - 1] : null

  const handleOpenReleaseById = (
    releaseId: number,
    isRandom = false,
    autoContinueSelection?: WatchInitialSelection
  ): void => {
    setViewStack((prev) => {
      const top = prev[prev.length - 1]
      if (
        !autoContinueSelection &&
        top?.kind === 'release' &&
        top.releaseId === releaseId &&
        Boolean(top.isRandom) === isRandom
      ) {
        return prev
      }
      return [...prev, { kind: 'release', releaseId, isRandom, autoContinueSelection }]
    })
  }

  const handleRollRandom = (replaceTop: boolean): void => {
    randomRelease.mutate(undefined, {
      onSuccess: (res) => {
        const nextId = res.release?.id
        if (!nextId) {
          return
        }
        setViewStack((prev) => {
          const entry: OverlayView = { kind: 'release', releaseId: nextId, isRandom: true }
          if (replaceTop && prev.length > 0) {
            return [...prev.slice(0, -1), entry]
          }
          return [...prev, entry]
        })
      }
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

  const handleOpenCollectionById = (collectionId: number): void => {
    setViewStack((prev) => {
      const top = prev[prev.length - 1]
      if (top?.kind === 'collection' && top.collectionId === collectionId) {
        return prev
      }
      return [...prev, { kind: 'collection', collectionId }]
    })
  }

  const handlePushView = (view: OverlayView): void => {
    setViewStack((prev) => [...prev, view])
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

  const handleSelectRandomRelease = (release: Release): void => {
    handleOpenReleaseById(release.id, true)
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
      setSelectedBookmarksTab(tab)
    }
    setActiveSection('bookmarks')
    setViewStack([])
  }

  const handleSelectHomeTab = (tab: HomeTabId): void => {
    setSelectedHomeTab(tab)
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

  const pageKey =
    currentView?.kind === 'release'
      ? `release-${currentView.releaseId}-${currentView.autoContinueSelection ? 'continue' : 'view'}`
      : currentView?.kind === 'profile'
        ? `profile-${currentView.profileId}`
        : currentView?.kind === 'edit-profile'
          ? 'edit-profile'
          : currentView?.kind === 'popular'
            ? 'popular'
            : currentView?.kind === 'schedule'
              ? 'schedule'
              : currentView?.kind === 'collections'
                ? 'collections'
                : currentView?.kind === 'collection'
                  ? `collection-${currentView.collectionId}`
                  : currentView?.kind === 'discover-list'
                    ? `discover-list-${currentView.mode}`
                    : `section-${activeSection}`

  const renderedPage =
    currentView?.kind === 'release' ? (
      <ReleasePage
        releaseId={currentView.releaseId}
        isAuthenticated={isAuthenticated}
        autoContinueSelection={currentView.autoContinueSelection}
        onOpenAuth={() => setIsAuthOpen(true)}
        onBack={handlePopView}
        onOpenRelease={(id) => handleOpenReleaseById(id)}
        onOpenProfile={handleOpenProfileById}
        onOpenCollection={handleOpenCollectionById}
        onSelectGenre={handleSelectGenre}
        onRollRandom={currentView.isRandom ? () => handleRollRandom(true) : undefined}
        isRollingRandom={randomRelease.isPending}
      />
    ) : currentView?.kind === 'profile' ? (
      <ProfilePage
        profileId={currentView.profileId}
        currentUserId={currentUserId}
        isAuthenticated={isAuthenticated}
        canGoBack
        onBack={handlePopView}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenEditProfile={handleOpenEditProfile}
        onOpenRelease={(id) => handleOpenReleaseById(id)}
        onOpenProfile={handleOpenProfileById}
        onOpenCollection={handleOpenCollectionById}
        onOpenBookmarks={handleOpenBookmarks}
      />
    ) : currentView?.kind === 'edit-profile' ? (
      <EditProfilePage session={session} onBack={handlePopView} onSignOut={handleSignOut} />
    ) : currentView?.kind === 'popular' ? (
      <PopularPage onBack={handlePopView} onSelectRelease={handleSelectRelease} />
    ) : currentView?.kind === 'schedule' ? (
      <SchedulePage onBack={handlePopView} onOpenRelease={(id) => handleOpenReleaseById(id)} />
    ) : currentView?.kind === 'collections' ? (
      <CollectionsPage
        isAuthenticated={isAuthenticated}
        onBack={handlePopView}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCollection={handleOpenCollectionById}
      />
    ) : currentView?.kind === 'collection' ? (
      <CollectionDetailPage
        collectionId={currentView.collectionId}
        isAuthenticated={isAuthenticated}
        onBack={handlePopView}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenRelease={(id) => handleOpenReleaseById(id)}
        onOpenProfile={handleOpenProfileById}
      />
    ) : currentView?.kind === 'discover-list' ? (
      <DiscoverListPage
        mode={currentView.mode}
        onBack={handlePopView}
        onSelectRelease={handleSelectRelease}
      />
    ) : activeSection === 'home' ? (
      <HomePage
        activeTab={activeHomeTab}
        customFilter={customFilter}
        onSelectTab={handleSelectHomeTab}
        onOpenFilter={() => setIsFilterOpen(true)}
        onResetFilter={() => setCustomFilter(null)}
        onSelectRelease={handleSelectRelease}
        onOpenReleaseById={(id) => handleOpenReleaseById(id)}
        onContinueRelease={(id, selection) => handleOpenReleaseById(id, false, selection)}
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
        onSelectTab={setSelectedBookmarksTab}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSelectRelease={handleSelectRelease}
        onOpenReleaseById={(id) => handleOpenReleaseById(id)}
        onContinueRelease={(id, selection) => handleOpenReleaseById(id, false, selection)}
        onSelectRandomRelease={handleSelectRandomRelease}
        onOpenCollection={handleOpenCollectionById}
        onOpenCollectionsCatalog={() => handlePushView({ kind: 'collections' })}
      />
    ) : activeSection === 'settings' ? (
      <SettingsPage isAuthenticated={isAuthenticated} onOpenAuth={() => setIsAuthOpen(true)} />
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
        onOpenRelease={(id) => handleOpenReleaseById(id)}
        onOpenProfile={handleOpenProfileById}
        onOpenCollection={handleOpenCollectionById}
        onOpenBookmarks={handleOpenBookmarks}
      />
    ) : (
      <DiscoverPage
        isAuthenticated={isAuthenticated}
        isRollingRandom={randomRelease.isPending}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenRelease={(id) => handleOpenReleaseById(id)}
        onOpenProfile={handleOpenProfileById}
        onOpenCollection={handleOpenCollectionById}
        onOpenPopular={() => handlePushView({ kind: 'popular' })}
        onOpenSchedule={() => handlePushView({ kind: 'schedule' })}
        onOpenCollections={() => handlePushView({ kind: 'collections' })}
        onOpenFilter={() => setIsFilterOpen(true)}
        onRollRandom={() => handleRollRandom(false)}
        onOpenWatchingAll={() => handlePushView({ kind: 'discover-list', mode: 'watching' })}
        onOpenRecommendationsAll={() =>
          handlePushView({ kind: 'discover-list', mode: 'recommendations' })
        }
      />
    )

  return (
    <MotionConfig reducedMotion={appSettings.resourceSaverMode ? 'always' : 'user'}>
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E0E10] text-zinc-100">
        {isCustomTitleBar && !isFullscreen && (
          <TitleBar
            appIcon={appSettings.appIcon}
            canGoBack={viewStack.length > 0}
            onBack={handlePopView}
          />
        )}

        <motion.div
          initial={appSettings.resourceSaverMode ? false : { opacity: 0 }}
          animate={{ opacity: showSplash ? 0.35 : 1 }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          className="flex min-h-0 flex-1 overflow-hidden"
        >
          <Sidebar
            activeSection={activeSection}
            session={session}
            appIcon={appSettings.appIcon}
            compact={appSettings.compactSidebar}
            onSelectSection={handleSelectSection}
            onOpenAuth={() => setIsAuthOpen(true)}
            onOpenEditProfile={handleOpenEditProfile}
            onOpenFriends={() => setIsMyFriendsOpen(true)}
            onSignOut={handleSignOut}
          />

          <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#0E0E10]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pageKey}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
                transition={PAGE_TRANSITION}
                className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
              >
                {renderedPage}
              </motion.div>
            </AnimatePresence>
          </main>

          <FilterDrawer
            open={isFilterOpen}
            initialFilter={customFilter ?? {}}
            onClose={() => setIsFilterOpen(false)}
            onApply={handleApplyFilter}
            onReset={handleResetFilter}
          />

          <AuthModal
            open={isAuthOpen}
            appIcon={appSettings.appIcon}
            onClose={() => setIsAuthOpen(false)}
          />

          <FriendsModal
            open={isMyFriendsOpen}
            profileId={currentUserId}
            title="Мои друзья"
            onClose={() => setIsMyFriendsOpen(false)}
            onOpenProfile={handleOpenProfileById}
          />
        </motion.div>
      </div>

      <SplashScreen
        visible={showSplash}
        appIcon={appSettings.appIcon}
        resourceSaverMode={appSettings.resourceSaverMode}
      />
    </MotionConfig>
  )
}

export default App
