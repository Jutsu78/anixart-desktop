import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc'
import type {
  AuthCodeStepResult,
  AuthResendResult,
  AuthSessionState,
  ProfileToken,
  ResendRestorePasswordPayload,
  ResendSignUpPayload,
  RestorePasswordPayload,
  SignUpPayload,
  VerifyRestorePasswordPayload,
  VerifySignUpPayload
} from '@shared/types/auth'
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

const DEFAULT_RESEND_COOLDOWN_SEC = 60
const DEFAULT_CODE_LENGTH = 5

function computeCooldownSeconds(
  timestampExpires?: number | null,
  codeTimeLeft?: number | null
): number {
  if (typeof codeTimeLeft === 'number' && Number.isFinite(codeTimeLeft) && codeTimeLeft > 0) {
    const secs = codeTimeLeft > 10000 ? Math.round(codeTimeLeft / 1000) : Math.round(codeTimeLeft)
    return Math.min(300, Math.max(15, secs))
  }

  if (
    typeof timestampExpires === 'number' &&
    Number.isFinite(timestampExpires) &&
    timestampExpires > 0
  ) {
    const expiresMs = timestampExpires > 1e12 ? timestampExpires : timestampExpires * 1000
    const diffSec = Math.ceil((expiresMs - Date.now()) / 1000)
    if (diffSec >= 10 && diffSec <= 600) {
      return Math.min(180, diffSec)
    }
  }

  return DEFAULT_RESEND_COOLDOWN_SEC
}

function formatSuggestedLogins(suggested?: string[] | null): string {
  if (!Array.isArray(suggested)) {
    return ''
  }
  const clean = suggested.map((item) => item.trim()).filter((item) => item.length > 0)
  if (clean.length === 0) {
    return ''
  }
  return ` Свободные варианты: ${clean.slice(0, 3).join(', ')}`
}

function mapSignUpError(code: number, suggested?: string[] | null): string {
  switch (code) {
    case 2:
      return 'Некорректный логин. Используйте от 3 до 32 латинских букв, цифр или подчёркивание'
    case 3:
      return 'Указан некорректный адрес электронной почты'
    case 4:
      return 'Пароль слишком короткий или не соответствует требованиям (минимум 6 символов)'
    case 5:
      return `Этот логин уже занят.${formatSuggestedLogins(suggested)}`
    case 6:
      return 'Эта электронная почта уже используется другим аккаунтом'
    case 7:
      return 'Код подтверждения уже отправлен. Подождите немного перед повторной отправкой'
    case 8:
      return 'Не удалось отправить письмо с кодом. Попробуйте позже'
    case 9:
      return 'Этот почтовый сервис не поддерживается. Используйте Gmail, Outlook, iCloud, Proton и др.'
    case 10:
      return 'Достигнут лимит регистраций. Попробуйте позже'
    default:
      return `Ошибка регистрации (код ${code})`
  }
}

function mapVerifySignUpError(code: number, suggested?: string[] | null): string {
  switch (code) {
    case 2:
      return 'Некорректный логин'
    case 3:
      return 'Некорректный адрес электронной почты'
    case 4:
      return 'Некорректный пароль'
    case 5:
      return `Этот логин уже занят.${formatSuggestedLogins(suggested)}`
    case 6:
      return 'Эта электронная почта уже используется другим аккаунтом'
    case 7:
      return 'Неверный код подтверждения'
    case 8:
      return 'Срок действия кода истёк. Запросите новый код'
    case 9:
      return 'Сессия подтверждения устарела. Вернитесь назад и отправьте форму снова'
    case 10:
      return 'Этот почтовый сервис не поддерживается'
    case 11:
      return 'Достигнут лимит регистраций. Попробуйте позже'
    default:
      return `Ошибка подтверждения регистрации (код ${code})`
  }
}

function mapResendSignUpError(code: number): string {
  switch (code) {
    case 2:
      return 'Некорректный логин'
    case 3:
      return 'Некорректный адрес электронной почты'
    case 4:
      return 'Некорректный пароль'
    case 5:
      return 'Сессия подтверждения устарела. Вернитесь назад и повторите регистрацию'
    case 6:
      return 'Не удалось отправить код повторно. Попробуйте позже'
    default:
      return `Не удалось отправить код повторно (код ${code})`
  }
}

function mapRestoreError(code: number): string {
  switch (code) {
    case 2:
      return 'Аккаунт с таким логином или почтой не найден'
    case 3:
      return 'Код восстановления уже отправлен. Подождите немного перед повторной отправкой'
    case 4:
      return 'Не удалось отправить письмо с кодом. Попробуйте позже'
    default:
      return `Ошибка восстановления пароля (код ${code})`
  }
}

function mapVerifyRestoreError(code: number, attemptsLeft?: number | null): string {
  switch (code) {
    case 2:
      return 'Аккаунт не найден'
    case 3:
      return 'Новый пароль не соответствует требованиям (минимум 6 символов)'
    case 4:
      if (typeof attemptsLeft === 'number' && attemptsLeft >= 0) {
        return `Неверный код подтверждения (осталось попыток: ${attemptsLeft})`
      }
      return 'Неверный код подтверждения'
    case 5:
      return 'Срок действия кода истёк. Запросите новый код'
    case 6:
      return 'Сессия восстановления устарела. Вернитесь назад и начните заново'
    default:
      return `Ошибка подтверждения восстановления (код ${code})`
  }
}

function mapResendRestoreError(code: number): string {
  switch (code) {
    case 2:
      return 'Аккаунт не найден'
    case 3:
      return 'Сессия восстановления устарела. Вернитесь назад и начните заново'
    case 4:
      return 'Не удалось отправить код повторно. Попробуйте позже'
    default:
      return `Не удалось отправить код повторно (код ${code})`
  }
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

async function establishAuthenticatedSession(
  initialProfile: ProfileDetails | null,
  profileToken: ProfileToken | null,
  fallbackLogin: string,
  endpoint: string
): Promise<AuthSessionState> {
  const token = profileToken?.token?.trim()
  if (!token) {
    throw new AnixartApiError('Сервер не вернул токен авторизации', { endpoint })
  }

  const profileId = initialProfile?.id ?? profileToken?.id ?? 0
  const resolvedLogin = initialProfile?.login ?? fallbackLogin

  saveAuthSession({ token, profileId, login: resolvedLogin })
  anixartClient.setToken(token)

  let fullProfile = initialProfile
  if (profileId > 0) {
    try {
      const profRes = await anixartClient.getProfile(profileId, token)
      if (profRes.profile) {
        fullProfile = profRes.profile
      }
    } catch {
      fullProfile = initialProfile
    }
  }

  const finalId = fullProfile?.id ?? profileId
  const finalLogin = fullProfile?.login ?? resolvedLogin
  if (finalId !== profileId || finalLogin !== resolvedLogin) {
    saveAuthSession({ token, profileId: finalId, login: finalLogin })
  }

  return {
    isAuthenticated: true,
    profileId: finalId,
    login: finalLogin,
    profile: fullProfile
  }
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

      return establishAuthenticatedSession(
        signInRes.profile,
        signInRes.profileToken,
        cleanLogin,
        '/auth/signIn'
      )
    })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_SIGN_UP, (_event, payload: SignUpPayload) =>
    executeIpc<AuthCodeStepResult>(async () => {
      const login = payload.login.trim()
      const email = payload.email.trim()
      const password = payload.password

      if (!login || !email || !password) {
        throw new AnixartApiError('Заполните все поля регистрации', { endpoint: '/auth/signUp' })
      }

      const res = await anixartClient.signUp({ login, email, password })
      if (res.code !== 0) {
        throw new AnixartApiError(mapSignUpError(res.code, res.suggested_logins), {
          endpoint: '/auth/signUp',
          code: res.code
        })
      }

      const hash = res.hash?.trim()
      if (!hash) {
        throw new AnixartApiError('Сервер не вернул данные подтверждения', {
          endpoint: '/auth/signUp'
        })
      }

      return {
        hash,
        codeLength:
          typeof res.code_length === 'number' && res.code_length > 0
            ? res.code_length
            : DEFAULT_CODE_LENGTH,
        resendCooldownSec: computeCooldownSeconds(res.codeTimestampExpires, res.code_time_left)
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_VERIFY, (_event, payload: VerifySignUpPayload) =>
    executeIpc<AuthSessionState>(async () => {
      const login = payload.login.trim()
      const email = payload.email.trim()
      const hash = payload.hash.trim()
      const code = payload.code.trim()

      if (!code) {
        throw new AnixartApiError('Введите код подтверждения из письма', {
          endpoint: '/auth/verify'
        })
      }

      const res = await anixartClient.verifySignUp({
        login,
        email,
        password: payload.password,
        hash,
        code
      })
      if (res.code !== 0) {
        throw new AnixartApiError(mapVerifySignUpError(res.code, res.suggested_logins), {
          endpoint: '/auth/verify',
          code: res.code
        })
      }

      return establishAuthenticatedSession(res.profile, res.profileToken, login, '/auth/verify')
    })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_RESEND, (_event, payload: ResendSignUpPayload) =>
    executeIpc<AuthResendResult>(async () => {
      const res = await anixartClient.resendSignUpCode({
        login: payload.login.trim(),
        email: payload.email.trim(),
        password: payload.password,
        hash: payload.hash.trim()
      })
      if (res.code !== 0) {
        throw new AnixartApiError(mapResendSignUpError(res.code), {
          endpoint: '/auth/resend',
          code: res.code
        })
      }

      return {
        codeLength:
          typeof res.code_length === 'number' && res.code_length > 0
            ? res.code_length
            : DEFAULT_CODE_LENGTH,
        resendCooldownSec: computeCooldownSeconds(res.timestampExpires, res.code_time_left)
      }
    })
  )

  ipcMain.handle(IPC_CHANNELS.AUTH_RESTORE, (_event, payload: RestorePasswordPayload) =>
    executeIpc<AuthCodeStepResult>(async () => {
      const data = payload.data.trim()
      if (!data) {
        throw new AnixartApiError('Введите логин или электронную почту', {
          endpoint: '/auth/restore'
        })
      }

      const res = await anixartClient.restorePassword(data)
      if (res.code !== 0) {
        throw new AnixartApiError(mapRestoreError(res.code), {
          endpoint: '/auth/restore',
          code: res.code
        })
      }

      const hash = res.hash?.trim()
      if (!hash) {
        throw new AnixartApiError('Сервер не вернул данные восстановления', {
          endpoint: '/auth/restore'
        })
      }

      return {
        hash,
        codeLength:
          typeof res.code_length === 'number' && res.code_length > 0
            ? res.code_length
            : DEFAULT_CODE_LENGTH,
        resendCooldownSec: computeCooldownSeconds(res.codeTimestampExpires, res.code_time_left)
      }
    })
  )

  ipcMain.handle(
    IPC_CHANNELS.AUTH_RESTORE_VERIFY,
    (_event, payload: VerifyRestorePasswordPayload) =>
      executeIpc<AuthSessionState>(async () => {
        const data = payload.data.trim()
        const hash = payload.hash.trim()
        const code = payload.code.trim()

        if (!code || !payload.password) {
          throw new AnixartApiError('Введите код подтверждения и новый пароль', {
            endpoint: '/auth/restore/verify'
          })
        }

        const res = await anixartClient.verifyRestorePassword({
          data,
          password: payload.password,
          hash,
          code
        })
        if (res.code !== 0) {
          throw new AnixartApiError(mapVerifyRestoreError(res.code, res.attempts_left), {
            endpoint: '/auth/restore/verify',
            code: res.code
          })
        }

        return establishAuthenticatedSession(
          res.profile,
          res.profileToken,
          data,
          '/auth/restore/verify'
        )
      })
  )

  ipcMain.handle(
    IPC_CHANNELS.AUTH_RESTORE_RESEND,
    (_event, payload: ResendRestorePasswordPayload) =>
      executeIpc<AuthResendResult>(async () => {
        const res = await anixartClient.resendRestoreCode({
          data: payload.data.trim(),
          password: payload.password,
          hash: payload.hash.trim()
        })
        if (res.code !== 0) {
          throw new AnixartApiError(mapResendRestoreError(res.code), {
            endpoint: '/auth/restore/resend',
            code: res.code
          })
        }

        return {
          codeLength:
            typeof res.code_length === 'number' && res.code_length > 0
              ? res.code_length
              : DEFAULT_CODE_LENGTH,
          resendCooldownSec: computeCooldownSeconds(res.timestampExpires, res.code_time_left)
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
