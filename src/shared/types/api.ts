export interface AnixartResponse {
  code: number
}

export interface AnixartPageableResponse<T> extends AnixartResponse {
  content: T[]
  total_count: number
  total_page_count: number
  current_page: number
}

export interface AnixartConfigUrlsResponse {
  api_urls: string[]
  should_use_mirror_urls: boolean
  google_auth_available: boolean
  telegram_auth_available: boolean
  yandex_auth_available: boolean
  vk_auth_available: boolean
  consent_required: boolean
}

export interface IpcError {
  message: string
  code?: number
  httpStatus?: number
}

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: IpcError }
