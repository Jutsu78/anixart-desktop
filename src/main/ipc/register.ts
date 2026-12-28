import { registerAuthHandlers } from './auth'
import { registerBookmarksHandlers } from './bookmarks'
import { registerCatalogHandlers } from './catalog'
import { registerPlayerHandlers } from './player'
import { registerReleaseHandlers } from './release'

export function registerIpcHandlers(): void {
  registerAuthHandlers()
  registerBookmarksHandlers()
  registerCatalogHandlers()
  registerReleaseHandlers()
  registerPlayerHandlers()
}
