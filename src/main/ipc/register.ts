import { registerAuthHandlers } from './auth'
import { registerBookmarksHandlers } from './bookmarks'
import { registerCatalogHandlers } from './catalog'
import { registerDiscoverHandlers } from './discover'
import { registerPlayerHandlers } from './player'
import { registerProfileHandlers } from './profile'
import { registerReleaseHandlers } from './release'
import { registerSettingsHandlers } from './settings'

export function registerIpcHandlers(): void {
  registerAuthHandlers()
  registerBookmarksHandlers()
  registerCatalogHandlers()
  registerDiscoverHandlers()
  registerReleaseHandlers()
  registerPlayerHandlers()
  registerProfileHandlers()
  registerSettingsHandlers()
}
