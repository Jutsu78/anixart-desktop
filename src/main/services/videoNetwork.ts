import { session } from 'electron'
import { ANIXART_USER_AGENT } from '../api/headers'
import { isAnixartMediaHost, rewriteToMirrorUrl } from './mediaMirror'

interface StreamHostRule {
  referer: string
  origin: string
}

const dynamicStreamHosts = new Map<string, StreamHostRule>()
const dynamicEmbedHosts = new Set<string>()

const KNOWN_STREAM_SUFFIXES: readonly { suffix: string; referer: string; origin: string }[] = [
  {
    suffix: 'solodcdn.com',
    referer: 'https://kodikplayer.com/',
    origin: 'https://kodikplayer.com'
  },
  {
    suffix: 'kodik-cdn.com',
    referer: 'https://kodikplayer.com/',
    origin: 'https://kodikplayer.com'
  },
  {
    suffix: 'kodik-storage.com',
    referer: 'https://kodikplayer.com/',
    origin: 'https://kodikplayer.com'
  },
  { suffix: 'sibnet.ru', referer: 'https://video.sibnet.ru/', origin: 'https://video.sibnet.ru' }
]

const KNOWN_EMBED_SUFFIXES = [
  'kodikplayer.com',
  'kodik.info',
  'kodik.cc',
  'kodik.biz',
  'aniqit.com',
  'anivod.com',
  'sibnet.ru',
  'libria.fun',
  'anilibria.tv',
  'aniboom.one',
  'anixmirai.com'
]

function matchesSuffix(hostname: string, suffix: string): boolean {
  return hostname === suffix || hostname.endsWith(`.${suffix}`)
}

function getStreamRule(hostname: string): StreamHostRule | null {
  const exact = dynamicStreamHosts.get(hostname)
  if (exact) {
    return exact
  }
  for (const item of KNOWN_STREAM_SUFFIXES) {
    if (matchesSuffix(hostname, item.suffix)) {
      return { referer: item.referer, origin: item.origin }
    }
  }
  return null
}

function isEmbedHost(hostname: string): boolean {
  if (dynamicEmbedHosts.has(hostname)) {
    return true
  }
  return KNOWN_EMBED_SUFFIXES.some((suffix) => matchesSuffix(hostname, suffix))
}

function removeHeaderCaseInsensitive(headers: Record<string, string>, name: string): void {
  const lower = name.toLowerCase()
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) {
      delete headers[key]
    }
  }
}

function removeResponseHeaderCaseInsensitive(
  headers: Record<string, string[]>,
  name: string
): void {
  const lower = name.toLowerCase()
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) {
      delete headers[key]
    }
  }
}

function stripFrameAncestorsFromCsp(headers: Record<string, string[]>): void {
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === 'content-security-policy') {
      headers[key] = headers[key].map((policy) =>
        policy
          .split(';')
          .filter((directive) => !directive.trim().toLowerCase().startsWith('frame-ancestors'))
          .join(';')
      )
    }
  }
}

export function registerStreamHost(streamUrl: string, referer: string): void {
  try {
    const parsedStream = new URL(streamUrl)
    const parsedReferer = new URL(referer)
    dynamicStreamHosts.set(parsedStream.hostname, {
      referer: parsedReferer.toString(),
      origin: parsedReferer.origin
    })
  } catch {
    return
  }
}

export function registerEmbedHost(embedUrl: string): void {
  try {
    const parsed = new URL(embedUrl)
    dynamicEmbedHosts.add(parsed.hostname)
  } catch {
    return
  }
}

export function setupNetworkInterceptors(): void {
  const defaultSession = session.defaultSession

  defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      const redirectURL = rewriteToMirrorUrl(details.url)
      if (redirectURL) {
        callback({ redirectURL })
        return
      }
      callback({})
    }
  )

  defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      let hostname: string
      try {
        hostname = new URL(details.url).hostname
      } catch {
        callback({})
        return
      }

      if (isAnixartMediaHost(hostname)) {
        const requestHeaders = { ...details.requestHeaders }
        removeHeaderCaseInsensitive(requestHeaders, 'referer')
        requestHeaders['User-Agent'] = ANIXART_USER_AGENT
        callback({ requestHeaders })
        return
      }

      const streamRule = getStreamRule(hostname)
      if (streamRule) {
        const requestHeaders = { ...details.requestHeaders }
        removeHeaderCaseInsensitive(requestHeaders, 'referer')
        removeHeaderCaseInsensitive(requestHeaders, 'origin')
        requestHeaders['Referer'] = streamRule.referer
        requestHeaders['Origin'] = streamRule.origin
        callback({ requestHeaders })
        return
      }

      callback({})
    }
  )

  defaultSession.webRequest.onHeadersReceived(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      let hostname: string
      try {
        hostname = new URL(details.url).hostname
      } catch {
        callback({})
        return
      }

      const streamRule = getStreamRule(hostname)
      const embedMatch = isEmbedHost(hostname)

      if (!streamRule && !embedMatch) {
        callback({})
        return
      }

      const responseHeaders: Record<string, string[]> = { ...(details.responseHeaders ?? {}) }

      if (streamRule) {
        removeResponseHeaderCaseInsensitive(responseHeaders, 'access-control-allow-origin')
        removeResponseHeaderCaseInsensitive(responseHeaders, 'access-control-allow-methods')
        removeResponseHeaderCaseInsensitive(responseHeaders, 'access-control-allow-headers')
        responseHeaders['Access-Control-Allow-Origin'] = ['*']
        responseHeaders['Access-Control-Allow-Methods'] = ['GET, HEAD, OPTIONS']
        responseHeaders['Access-Control-Allow-Headers'] = ['*']
      }

      if (embedMatch) {
        removeResponseHeaderCaseInsensitive(responseHeaders, 'x-frame-options')
        stripFrameAncestorsFromCsp(responseHeaders)
      }

      callback({ responseHeaders })
    }
  )
}
