import { readFile, stat } from 'fs/promises'
import { basename, extname } from 'path'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type {
  PrivacyField,
  PrivacyLevel,
  ProfileBlogResponse,
  ProfilePreferenceResponse,
  ProfileSocialEditPayload
} from '@shared/types/profile'
import { AnixartApiError, anixartClient } from '../api/client'
import { loadAuthSession, saveAuthSession } from '../services/authStore'
import { executeIpc } from './utils'

const MAX_AVATAR_BYTES = 5 * 1024 * 1024

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp'
}

function mapSocialError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 3) {
      return new AnixartApiError('Некорректный формат ссылки или логина Telegram', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 4) {
      return new AnixartApiError('Некорректный формат ссылки или логина Instagram', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 5) {
      return new AnixartApiError('Некорректный формат ссылки или логина TikTok', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 6) {
      return new AnixartApiError('Некорректный формат имени пользователя Discord', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }
  return new AnixartApiError(
    error instanceof Error ? error.message : 'Не удалось сохранить социальные сети',
    { endpoint: '/profile/preference/social/edit', cause: error }
  )
}

function mapChangeLoginError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 2) {
      return new AnixartApiError('Никнейм не соответствует требованиям', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 3) {
      return new AnixartApiError('Этот никнейм уже занят другим пользователем', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 4) {
      return new AnixartApiError('Смена никнейма временно недоступна по ограничению времени', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }
  return new AnixartApiError(
    error instanceof Error ? error.message : 'Не удалось изменить никнейм',
    { endpoint: '/profile/preference/login/change', cause: error }
  )
}

function mapChangePasswordError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 2) {
      return new AnixartApiError('Новый пароль не соответствует требованиям безопасности', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 3) {
      return new AnixartApiError('Текущий пароль указан неверно', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }
  return new AnixartApiError(
    error instanceof Error ? error.message : 'Не удалось изменить пароль',
    { endpoint: '/profile/preference/password/change', cause: error }
  )
}

export function registerProfileHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.PROFILE_GET, (_event, id: number) =>
    executeIpc(() => anixartClient.getProfile(id))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_LOGIN_HISTORY, (_event, profileId: number, page: number) =>
    executeIpc(() => anixartClient.getProfileLoginHistory(profileId, page))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_FRIENDS, (_event, profileId: number, page: number) =>
    executeIpc(() => anixartClient.getProfileFriends(profileId, page))
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_VOTES,
    (_event, profileId: number, page: number, sort?: number) =>
      executeIpc(() => anixartClient.getProfileVotedReleases(profileId, page, sort))
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_COLLECTIONS,
    (_event, profileId: number, page: number, sort?: number) =>
      executeIpc(() => anixartClient.getProfileCollections(profileId, page, sort))
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_COMMENTS,
    (_event, profileId: number, page: number, sort?: number) =>
      executeIpc(() => anixartClient.getProfileComments(profileId, page, sort))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_VIDEOS, (_event, profileId: number, page: number) =>
    executeIpc(() => anixartClient.getProfileVideos(profileId, page))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BADGES, (_event, profileId: number) =>
    executeIpc(() => anixartClient.getProfileBadges(profileId))
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_BADGE_CATEGORY,
    (_event, profileId: number, categoryId: number, page: number) =>
      executeIpc(() => anixartClient.getProfileBadgeCategory(profileId, categoryId, page))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BADGE_SELECT, (_event, badgeId: number) =>
    executeIpc(() => anixartClient.selectProfileBadge(badgeId))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BADGE_REMOVE, () =>
    executeIpc(() => anixartClient.removeProfileBadge())
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BLOG, (_event, profileId: number) =>
    executeIpc<ProfileBlogResponse>(async () => {
      try {
        return await anixartClient.getProfileBlog(profileId)
      } catch (error) {
        if (error instanceof AnixartApiError && error.code !== undefined && error.code !== 401) {
          return { code: 0, channel: null }
        }
        throw error
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BLOG_ARTICLES, (_event, channelId: number, page: number) =>
    executeIpc(() => anixartClient.getChannelArticles(channelId, page))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_PREFERENCES, () =>
    executeIpc(() => anixartClient.getMyPreferences())
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_SOCIAL, (_event, profileId?: number) =>
    executeIpc(() =>
      profileId !== undefined && profileId > 0
        ? anixartClient.getProfileSocials(profileId)
        : anixartClient.getMySocials()
    )
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_EDIT_STATUS, (_event, status: string) =>
    executeIpc(() => anixartClient.editMyStatus(status.slice(0, 80)))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_EDIT_SOCIAL, (_event, payload: ProfileSocialEditPayload) =>
    executeIpc(async () => {
      try {
        return await anixartClient.editMySocials(payload)
      } catch (error) {
        throw mapSocialError(error)
      }
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_EDIT_PRIVACY,
    (_event, field: PrivacyField, permission: PrivacyLevel) =>
      executeIpc(() => anixartClient.editMyPrivacy(field, permission))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BLOCKLIST, (_event, page: number) =>
    executeIpc(() => anixartClient.getBlocklist(page))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_BLOCKLIST_REMOVE, (_event, profileId: number) =>
    executeIpc(() => anixartClient.removeFromBlocklist(profileId))
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_LOGIN_INFO, () =>
    executeIpc(() => anixartClient.getChangeLoginInfo())
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_CHANGE_LOGIN, (_event, newLogin: string) =>
    executeIpc(async () => {
      const cleanLogin = newLogin.trim()
      if (!cleanLogin) {
        throw new AnixartApiError('Введите новый никнейм', {
          endpoint: '/profile/preference/login/change'
        })
      }

      try {
        const res = await anixartClient.changeLogin(cleanLogin)
        const stored = loadAuthSession()
        if (stored) {
          saveAuthSession({
            token: stored.token,
            profileId: stored.profileId,
            login: cleanLogin
          })
        }
        return res
      } catch (error) {
        throw mapChangeLoginError(error)
      }
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.PROFILE_CHANGE_PASSWORD,
    (_event, currentPassword: string, newPassword: string) =>
      executeIpc(async () => {
        if (!currentPassword || !newPassword) {
          throw new AnixartApiError('Заполните текущий и новый пароли', {
            endpoint: '/profile/preference/password/change'
          })
        }

        try {
          const res = await anixartClient.changePassword(currentPassword, newPassword)
          const nextToken = res.token?.trim()
          if (nextToken) {
            anixartClient.setToken(nextToken)
            const stored = loadAuthSession()
            if (stored) {
              saveAuthSession({
                token: nextToken,
                profileId: stored.profileId,
                login: stored.login
              })
            }
          }
          return res
        } catch (error) {
          throw mapChangePasswordError(error)
        }
      })
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_PICK_UPLOAD_AVATAR, (event) =>
    executeIpc<ProfilePreferenceResponse | null>(async () => {
      const parentWindow = BrowserWindow.fromWebContents(event.sender)
      const dialogOptions: Electron.OpenDialogOptions = {
        title: 'Выберите изображение аватара',
        properties: ['openFile'],
        filters: [{ name: 'Изображения', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
      }
      const picked = parentWindow
        ? await dialog.showOpenDialog(parentWindow, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions)

      if (picked.canceled || picked.filePaths.length === 0) {
        return null
      }

      const filePath = picked.filePaths[0]
      const info = await stat(filePath)
      if (info.size > MAX_AVATAR_BYTES) {
        throw new AnixartApiError('Размер изображения не должен превышать 5 МБ', {
          endpoint: '/profile/preference/avatar/edit'
        })
      }

      const ext = extname(filePath).toLowerCase()
      const mimeType = MIME_BY_EXT[ext] ?? 'image/jpeg'
      const rawBuffer = await readFile(filePath)
      const fileName = basename(filePath)
      return anixartClient.uploadAvatar(rawBuffer, fileName, mimeType)
    })
  )

  ipcMain.handle(IPC_CHANNELS.PROFILE_DELETE_AVATAR, () =>
    executeIpc(() => anixartClient.deleteAvatar())
  )
}
