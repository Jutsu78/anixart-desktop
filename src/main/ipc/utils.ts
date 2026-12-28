import type { IpcResult } from '@shared/types/api'
import { AnixartApiError } from '../api/client'

export async function executeIpc<T>(action: () => Promise<T>): Promise<IpcResult<T>> {
  try {
    const data = await action()
    return { ok: true, data }
  } catch (error) {
    if (error instanceof AnixartApiError) {
      return {
        ok: false,
        error: {
          message: error.message,
          code: error.code,
          httpStatus: error.httpStatus
        }
      }
    }

    const message = error instanceof Error ? error.message : 'Неизвестная ошибка'
    return {
      ok: false,
      error: { message }
    }
  }
}
