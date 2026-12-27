export const ANIXART_APP_VERSION = '11.1'
export const ANIXART_BUILD_CODE = 26122006
export const ANIXART_USER_AGENT =
  'AnixartApp/11.1-26122006 (Android 13; SDK 33; arm64-v8a; Google Pixel 7; ru)'
export const ANIXART_CONTENT_TYPE = 'application/json; charset=UTF-8'

export type AnixartApiVersion = 'v2'

export interface AnixartHeaderOptions {
  apiVersion?: AnixartApiVersion
  extra?: Record<string, string>
}

export function createAnixartHeaders(options: AnixartHeaderOptions = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': ANIXART_USER_AGENT,
    'Content-Type': ANIXART_CONTENT_TYPE
  }

  if (options.apiVersion) {
    headers['API-Version'] = options.apiVersion
  }

  if (options.extra) {
    Object.assign(headers, options.extra)
  }

  return headers
}
