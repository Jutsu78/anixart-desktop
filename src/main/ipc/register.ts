import { registerCatalogHandlers } from './catalog'
import { registerReleaseHandlers } from './release'

export function registerIpcHandlers(): void {
  registerCatalogHandlers()
  registerReleaseHandlers()
}
