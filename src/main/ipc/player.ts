import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { PlaybackSettings, SaveProgressPayload } from '@shared/types/player'
import type { AppSettings } from '@shared/types/settings'
import {
  getAllPlaybackStates,
  getPlaybackSettings,
  getReleasePlaybackState,
  saveEpisodeProgress,
  toggleEpisodeWatched,
  updatePlaybackSettings
} from '../services/playbackStore'
import { updateAppSettings } from '../services/settingsStore'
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
      executeIpc(async () => {
        const updated = updatePlaybackSettings(partialSettings)
        const appPatch: Partial<AppSettings> = {}
        if (partialSettings.playerMode !== undefined)
          appPatch.playerMode = partialSettings.playerMode
        if (partialSettings.qualityPriority !== undefined)
          appPatch.qualityPriority = partialSettings.qualityPriority
        if (partialSettings.skipMode !== undefined) appPatch.skipMode = partialSettings.skipMode
        if (partialSettings.customSkipSec !== undefined)
          appPatch.customSkipSec = partialSettings.customSkipSec
        if (partialSettings.autoSkipSegments !== undefined)
          appPatch.autoSkipSegments = partialSettings.autoSkipSegments
        if (partialSettings.seekStepSec !== undefined)
          appPatch.seekStepSec = partialSettings.seekStepSec
        if (partialSettings.autoPlayNext !== undefined)
          appPatch.autoPlayNext = partialSettings.autoPlayNext
        if (partialSettings.continueFromLast !== undefined)
          appPatch.continueFromLast = partialSettings.continueFromLast
        if (partialSettings.unverifiedSources !== undefined)
          appPatch.unverifiedSources = partialSettings.unverifiedSources
        if (partialSettings.kodikQuality !== undefined)
          appPatch.kodikQuality = partialSettings.kodikQuality
        if (partialSettings.anime4kPreset !== undefined)
          appPatch.anime4kPreset = partialSettings.anime4kPreset
        if (partialSettings.anime4kTier !== undefined)
          appPatch.anime4kTier = partialSettings.anime4kTier
        if (partialSettings.videoFilters !== undefined)
          appPatch.videoFilters = partialSettings.videoFilters
        if (Object.keys(appPatch).length > 0) {
          updateAppSettings(appPatch)
        }
        return updated
      })
  )
}
