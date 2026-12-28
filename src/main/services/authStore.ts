import { app, safeStorage } from 'electron'
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'

interface StoredAuthRecord {
  encryptedToken: string
  isEncrypted: boolean
  profileId: number
  login: string
}

export interface AuthSessionRecord {
  token: string
  profileId: number
  login: string
}

let cachedSession: AuthSessionRecord | null | undefined

function getAuthStorePath(): string {
  return join(app.getPath('userData'), 'auth-session.json')
}

export function loadAuthSession(): AuthSessionRecord | null {
  if (cachedSession !== undefined) {
    return cachedSession
  }

  const filePath = getAuthStorePath()
  try {
    const raw = readFileSync(filePath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>
    if (
      typeof parsed.encryptedToken !== 'string' ||
      parsed.encryptedToken.length === 0 ||
      typeof parsed.profileId !== 'number'
    ) {
      cachedSession = null
      return null
    }

    const buf = Buffer.from(parsed.encryptedToken, 'base64')
    let token: string
    if (parsed.isEncrypted) {
      if (!safeStorage.isEncryptionAvailable()) {
        cachedSession = null
        return null
      }
      token = safeStorage.decryptString(buf)
    } else {
      token = buf.toString('utf8')
    }

    if (!token.trim()) {
      cachedSession = null
      return null
    }

    cachedSession = {
      token,
      profileId: parsed.profileId,
      login: typeof parsed.login === 'string' ? parsed.login : ''
    }
    return cachedSession
  } catch {
    cachedSession = null
    return null
  }
}

export function saveAuthSession(session: AuthSessionRecord): void {
  const filePath = getAuthStorePath()
  const tempPath = `${filePath}.tmp`
  const canEncrypt = safeStorage.isEncryptionAvailable()
  const encoded = canEncrypt
    ? safeStorage.encryptString(session.token).toString('base64')
    : Buffer.from(session.token, 'utf8').toString('base64')

  const record: StoredAuthRecord = {
    encryptedToken: encoded,
    isEncrypted: canEncrypt,
    profileId: session.profileId,
    login: session.login
  }

  mkdirSync(dirname(filePath), { recursive: true })
  const payload = JSON.stringify(record, null, 2)
  try {
    writeFileSync(tempPath, payload, 'utf8')
    renameSync(tempPath, filePath)
  } catch {
    writeFileSync(filePath, payload, 'utf8')
  }

  cachedSession = { ...session }
}

export function clearAuthSession(): void {
  cachedSession = null
  const filePath = getAuthStorePath()
  try {
    unlinkSync(filePath)
  } catch {
    return
  }
}
