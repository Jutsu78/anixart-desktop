import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { CollectionSort, CreateCollectionPayload } from '@shared/types/discover'
import { AnixartApiError, anixartClient } from '../api/client'
import { executeIpc } from './utils'

function mapCreateCollectionError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 2) {
      return new AnixartApiError('Некорректное название коллекции', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 3) {
      return new AnixartApiError('Некорректное описание коллекции', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 5) {
      return new AnixartApiError('Достигнут лимит созданных коллекций', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 9) {
      return new AnixartApiError('Достигнут лимит релизов в коллекции', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }
  return new AnixartApiError(
    error instanceof Error ? error.message : 'Не удалось создать коллекцию',
    { endpoint: '/collectionMy/create', cause: error }
  )
}

function mapCollectionReleaseError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 7) {
      return new AnixartApiError('В коллекции должен остаться хотя бы один релиз', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 5) {
      return new AnixartApiError('Релиз уже изменён в этой коллекции', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 2 || error.code === 6) {
      return new AnixartApiError('Коллекция не найдена или удалена', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }
  return new AnixartApiError(
    error instanceof Error ? error.message : 'Не удалось обновить коллекцию',
    { endpoint: '/collectionMy/release', cause: error }
  )
}

export function registerDiscoverHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.DISCOVER_HUB, () => executeIpc(() => anixartClient.getDiscoverHub()))

  ipcMain.handle(IPC_CHANNELS.DISCOVER_WATCHING, (_event, page: number) =>
    executeIpc(() => anixartClient.getDiscoverWatching(page))
  )

  ipcMain.handle(
    IPC_CHANNELS.DISCOVER_RECOMMENDATIONS,
    (_event, page: number, previousPage?: number) =>
      executeIpc(() => anixartClient.getDiscoverRecommendations(page, previousPage ?? -1))
  )

  ipcMain.handle(IPC_CHANNELS.SCHEDULE_GET, () => executeIpc(() => anixartClient.getSchedule()))

  ipcMain.handle(IPC_CHANNELS.RELEASE_RANDOM, () =>
    executeIpc(() => anixartClient.getRandomRelease())
  )

  ipcMain.handle(IPC_CHANNELS.COLLECTION_HUB, () =>
    executeIpc(() => anixartClient.getCollectionHub())
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_ALL,
    (_event, page: number, sort?: CollectionSort, previousPage?: number) =>
      executeIpc(() => anixartClient.getCollections(page, sort ?? 3, previousPage ?? -1))
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_SEARCH,
    (_event, page: number, query: string, searchBy?: number) =>
      executeIpc(() => anixartClient.searchCollections(page, query, searchBy ?? 0))
  )

  ipcMain.handle(IPC_CHANNELS.COLLECTION_GET, (_event, id: number) =>
    executeIpc(() => anixartClient.getCollectionDetails(id))
  )

  ipcMain.handle(IPC_CHANNELS.COLLECTION_RELEASES, (_event, id: number, page: number) =>
    executeIpc(() => anixartClient.getCollectionReleases(id, page))
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_TOGGLE_FAVORITE,
    (_event, id: number, isFavorite: boolean) =>
      executeIpc(() =>
        isFavorite
          ? anixartClient.addFavoriteCollection(id)
          : anixartClient.removeFavoriteCollection(id)
      )
  )

  ipcMain.handle(IPC_CHANNELS.COLLECTION_CREATE, (_event, payload: CreateCollectionPayload) =>
    executeIpc(async () => {
      const cleanTitle = payload.title.trim()
      if (!cleanTitle) {
        throw new AnixartApiError('Введите название коллекции', {
          endpoint: '/collectionMy/create'
        })
      }
      try {
        return await anixartClient.createCollection({
          title: cleanTitle,
          description: payload.description.trim(),
          is_private: payload.is_private,
          releases: payload.releases ?? []
        })
      } catch (error) {
        throw mapCreateCollectionError(error)
      }
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_BY_RELEASE,
    (_event, releaseId: number, page: number, sort?: number) =>
      executeIpc(() => anixartClient.getReleaseCollections(releaseId, page, sort ?? 1))
  )

  ipcMain.handle(IPC_CHANNELS.COLLECTION_MY_BY_RELEASE, (_event, releaseId: number, page: number) =>
    executeIpc(() => anixartClient.getMyCollectionsForRelease(releaseId, page))
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_MY_RELEASE_ADD,
    (_event, collectionId: number, releaseId: number) =>
      executeIpc(async () => {
        try {
          return await anixartClient.addReleaseToMyCollection(collectionId, releaseId)
        } catch (error) {
          throw mapCollectionReleaseError(error)
        }
      })
  )

  ipcMain.handle(
    IPC_CHANNELS.COLLECTION_MY_RELEASE_REMOVE,
    (_event, collectionId: number, releaseId: number) =>
      executeIpc(async () => {
        try {
          return await anixartClient.removeReleaseFromMyCollection(collectionId, releaseId)
        } catch (error) {
          throw mapCollectionReleaseError(error)
        }
      })
  )
}
