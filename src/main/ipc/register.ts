import { registerCatalogHandlers } from './catalog'
import { registerPlayerHandlers } from './player'
import { registerReleaseHandlers } from './release'

export function registerIpcHandlers(): void {
  registerCatalogHandlers()
  registerReleaseHandlers()
  registerPlayerHandlers()
}
