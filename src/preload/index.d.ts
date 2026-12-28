import type { ElectronAPI } from '@electron-toolkit/preload'
import type { AnixartApi } from '@shared/ipc'

declare global {
  interface Window {
    electron: ElectronAPI
    anixart: AnixartApi
  }
}
