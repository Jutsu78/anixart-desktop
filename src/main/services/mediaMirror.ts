import { session } from 'electron'
import { ANIXART_USER_AGENT } from '../api/headers'

const MIRROR_HOST_MAP: Record<string, string> = {
  's.anixmirai.com': 'mirror-s.anixmirai.com',
  's3.anixmirai.com': 'mirror-s3.anixmirai.com'
}

const HTTPS_UPGRADE_HOSTS = new Set(['img.youtube.com', 'i.ytimg.com'])

const REWRITE_MEDIA_URLS = [
  'https://s.anixmirai.com/*',
  'http://s.anixmirai.com/*',
  'https://s3.anixmirai.com/*',
  'http://s3.anixmirai.com/*',
  'http://img.youtube.com/*',
  'http://i.ytimg.com/*'
]

const ANIXART_MEDIA_URLS = [
  'https://mirror-s.anixmirai.com/*',
  'https://mirror-s3.anixmirai.com/*',
  'https://s.anixmirai.com/*',
  'http://s.anixmirai.com/*',
  'https://s3.anixmirai.com/*',
  'http://s3.anixmirai.com/*'
]

export function rewriteToMirrorUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl)
    const mirrorHost = MIRROR_HOST_MAP[parsed.hostname]
    if (mirrorHost) {
      parsed.protocol = 'https:'
      parsed.hostname = mirrorHost
      return parsed.toString()
    }
    if (parsed.protocol === 'http:' && HTTPS_UPGRADE_HOSTS.has(parsed.hostname)) {
      parsed.protocol = 'https:'
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function setupMediaMirror(): void {
  const defaultSession = session.defaultSession

  defaultSession.webRequest.onBeforeRequest({ urls: REWRITE_MEDIA_URLS }, (details, callback) => {
    const redirectURL = rewriteToMirrorUrl(details.url)
    if (redirectURL) {
      callback({ redirectURL })
      return
    }
    callback({})
  })

  defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ANIXART_MEDIA_URLS },
    (details, callback) => {
      const requestHeaders = { ...details.requestHeaders }
      delete requestHeaders.Referer
      delete requestHeaders.referer
      requestHeaders['User-Agent'] = ANIXART_USER_AGENT
      callback({ requestHeaders })
    }
  )
}
