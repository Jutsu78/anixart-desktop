import { session } from 'electron'
import { ANIXART_USER_AGENT } from '../api/headers'

const MIRROR_HOST_MAP: Record<string, string> = {
  's.anixmirai.com': 'mirror-s.anixmirai.com',
  's3.anixmirai.com': 'mirror-s3.anixmirai.com'
}

const ORIGIN_MEDIA_URLS = [
  'https://s.anixmirai.com/*',
  'http://s.anixmirai.com/*',
  'https://s3.anixmirai.com/*',
  'http://s3.anixmirai.com/*'
]

const MIRROR_MEDIA_URLS = [
  'https://mirror-s.anixmirai.com/*',
  'https://mirror-s3.anixmirai.com/*',
  ...ORIGIN_MEDIA_URLS
]

export function rewriteToMirrorUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl)
    const mirrorHost = MIRROR_HOST_MAP[parsed.hostname]
    if (!mirrorHost) {
      return null
    }
    parsed.protocol = 'https:'
    parsed.hostname = mirrorHost
    return parsed.toString()
  } catch {
    return null
  }
}

export function setupMediaMirror(): void {
  const defaultSession = session.defaultSession

  defaultSession.webRequest.onBeforeRequest({ urls: ORIGIN_MEDIA_URLS }, (details, callback) => {
    const redirectURL = rewriteToMirrorUrl(details.url)
    if (redirectURL) {
      callback({ redirectURL })
      return
    }
    callback({})
  })

  defaultSession.webRequest.onBeforeSendHeaders(
    { urls: MIRROR_MEDIA_URLS },
    (details, callback) => {
      const requestHeaders = { ...details.requestHeaders }
      delete requestHeaders.Referer
      delete requestHeaders.referer
      requestHeaders['User-Agent'] = ANIXART_USER_AGENT
      callback({ requestHeaders })
    }
  )
}
