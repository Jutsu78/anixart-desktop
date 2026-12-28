import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { PlaybackSettings, SaveProgressPayload } from '@shared/types/player'
import {
  getAllPlaybackStates,
  getPlaybackSettings,
  getReleasePlaybackState,
  saveEpisodeProgress,
  toggleEpisodeWatched,
  updatePlaybackSettings
} from '../services/playbackStore'
import { extractEpisodeStreams } from '../services/videoExtractor'
import { executeIpc } from './utils'

export function registerPlayerHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.PLAYER_EXTRACT, (_event, url: string, sourceName?: string) =>
    executeIpc(() => extractEpisodeStreams(url, sourceName))
  )

  ipcMain.handle(IPC_CHANNELS.PLAYBACK_GET_RELEASE_STATE, (_event, releaseId: number) =>
    executeIpc(async () => getReleasePlaybackState(releaseId))
  )

  ipcMain.handle(IPC_CHANNELS.PLAYBACK_GET_ALL_STATES, () =>
    executeIpc(async () => getAllPlaybackStates())
  )

  ipcMain.handle(IPC_CHANNELS.PLAYBACK_SAVE_PROGRESS, (_event, payload: SaveProgressPayload) =>
    executeIpc(async () => saveEpisodeProgress(payload))
  )

  ipcMain.handle(
    IPC_CHANNELS.PLAYBACK_TOGGLE_WATCHED,
    (_event, releaseId: number, position: number, isWatched: boolean) =>
      executeIpc(async () => toggleEpisodeWatched(releaseId, position, isWatched))
  )

  ipcMain.handle(IPC_CHANNELS.PLAYBACK_GET_SETTINGS, () =>
    executeIpc(async () => getPlaybackSettings())
  )

  ipcMain.handle(
    IPC_CHANNELS.PLAYBACK_UPDATE_SETTINGS,
    (_event, partialSettings: Partial<PlaybackSettings>) =>
      executeIpc(async () => updatePlaybackSettings(partialSettings))
  )
}
