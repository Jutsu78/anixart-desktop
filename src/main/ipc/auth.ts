import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type { AuthSessionState } from '@shared/types/auth'
import type { ProfileDetails } from '@shared/types/profile'
import { AnixartApiError, anixartClient } from '../api/client'
import { clearAuthSession, loadAuthSession, saveAuthSession } from '../services/authStore'
import { executeIpc } from './utils'

const GUEST_SESSION: AuthSessionState = {
  isAuthenticated: false,
  profileId: null,
  login: null,
  profile: null
}

function mapAuthError(error: unknown): AnixartApiError {
  if (error instanceof AnixartApiError) {
    if (error.code === 2) {
      return new AnixartApiError('Неверный логин или аккаунт не найден', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 3) {
      return new AnixartApiError('Неверный пароль', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 401) {
      return new AnixartApiError('Сессия недействительна или токен устарел', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    if (error.code === 403) {
      return new AnixartApiError('Аккаунт заблокирован', {
        endpoint: error.endpoint,
        code: error.code,
        httpStatus: error.httpStatus
      })
    }
    return error
  }

  return new AnixartApiError(error instanceof Error ? error.message : 'Ошибка авторизации', {
    endpoint: '/auth/signIn',
    cause: error
  })
}

export function registerAuthHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.AUTH_GET_SESSION, () =>
    executeIpc<AuthSessionState>(async () => {
      const stored = loadAuthSession()
      if (!stored) {
        anixartClient.setToken(null)
        return GUEST_SESSION
      }

      anixartClient.setToken(stored.token)

      try {
        await anixartClient.getMyPreferences(stored.token)
      } catch (error) {
        if (error instanceof AnixartApiError && (error.code === 401 || error.code === 403)) {
          clearAuthSession()
          anixartClient.setToken(null)
          return GUEST_SESSION
        }
        return {
          isAuthenticated: true,
          profileId: stored.profileId,
          login: stored.login,
          profile: null
        }
      }

      try {
        const profRes = await anixartClient.getProfile(stored.profileId, stored.token)
        const profile = profRes.profile
        const resolvedId = profile?.id ?? stored.profileId
        const resolvedLogin = profile?.login ?? stored.login

        if (resolvedId !== stored.profileId || resolvedLogin !== stored.login) {
          saveAuthSession({
            token: stored.token,
            profileId: resolvedId,
            login: resolvedLogin
          })
        }

        return {
          isAuthenticated: true,
          profileId: resolvedId,
          login: resolvedLogin,
          profile
        }
      } catch {
        return {
          isAuthenticated: true,
          profileId: stored.profileId,
          login: stored.login,
          profile: null
        }
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_SIGN_IN, (_event, login: string, password: string) =>
    executeIpc<AuthSessionState>(async () => {
      const cleanLogin = login.trim()
      if (!cleanLogin || !password) {
        throw new AnixartApiError('Введите логин и пароль', { endpoint: '/auth/signIn' })
      }

      let signInRes
      try {
        signInRes = await anixartClient.signIn(cleanLogin, password)
      } catch (error) {
        throw mapAuthError(error)
      }

      const token = signInRes.profileToken?.token?.trim()
      if (!token) {
        throw new AnixartApiError('Сервер не вернул токен авторизации', {
          endpoint: '/auth/signIn'
        })
      }

      const profileId = signInRes.profile?.id ?? signInRes.profileToken?.id ?? 0
      const resolvedLogin = signInRes.profile?.login ?? cleanLogin

      saveAuthSession({ token, profileId, login: resolvedLogin })
      anixartClient.setToken(token)

      let fullProfile = signInRes.profile
      if (profileId > 0) {
        try {
          const profRes = await anixartClient.getProfile(profileId, token)
          if (profRes.profile) {
            fullProfile = profRes.profile
          }
        } catch {
          fullProfile = signInRes.profile
        }
      }

      return {
        isAuthenticated: true,
        profileId: fullProfile?.id ?? profileId,
        login: fullProfile?.login ?? resolvedLogin,
        profile: fullProfile
      }
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.AUTH_SIGN_IN_WITH_TOKEN,
    (_event, token: string, profileId?: number) =>
      executeIpc<AuthSessionState>(async () => {
        const cleanToken = token.trim()
        if (!cleanToken) {
          throw new AnixartApiError('Введите токен сессии', {
            endpoint: '/profile/preference/my'
          })
        }

        try {
          await anixartClient.getMyPreferences(cleanToken)
        } catch (error) {
          throw mapAuthError(error)
        }

        const lookupId = profileId && profileId > 0 ? profileId : 0
        let profile: ProfileDetails | null = null
        try {
          const profRes = await anixartClient.getProfile(lookupId, cleanToken)
          if (profRes.profile && (lookupId === 0 || profRes.is_my_profile !== false)) {
            profile = profRes.profile
          }
        } catch {
          profile = null
        }

        const resolvedId = profile?.id ?? lookupId
        const resolvedLogin = profile?.login ?? (resolvedId > 0 ? `ID ${resolvedId}` : 'Аккаунт')

        saveAuthSession({
          token: cleanToken,
          profileId: resolvedId,
          login: resolvedLogin
        })
        anixartClient.setToken(cleanToken)

        return {
          isAuthenticated: true,
          profileId: resolvedId,
          login: resolvedLogin,
          profile
        }
      })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_SIGN_OUT, () =>
    executeIpc<AuthSessionState>(async () => {
      clearAuthSession()
      anixartClient.setToken(null)
      return GUEST_SESSION
    })
  )
}
