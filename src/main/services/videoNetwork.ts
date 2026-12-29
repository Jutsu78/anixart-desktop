import { session } from 'electron'
import type { OnBeforeRequestListenerDetails } from 'electron'
import { ANIXART_USER_AGENT } from '../api/headers'
import { isAnixartMediaHost, rewriteToMirrorUrl } from './mediaMirror'
import { getAppSettings } from './settingsStore'

interface StreamHostRule {
  referer: string
  origin: string
}

export interface AdBlockEvaluationInput {
  url: string
  resourceType: OnBeforeRequestListenerDetails['resourceType']
  frameUrls: string[]
  parentFrameUrl?: string
  initiatorOrigin?: string
  referrer?: string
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
  {
    suffix: 'cache.libria.fun',
    referer: 'https://anixart.libria.fun/',
    origin: 'https://anixart.libria.fun'
  },
  { suffix: 'sibnet.ru', referer: 'https://video.sibnet.ru/', origin: 'https://video.sibnet.ru' }
]

const BALANCER_HOST_SUFFIXES = [
  'kodikplayer.com',
  'kodik.info',
  'kodik.cc',
  'kodik.biz',
  'kodik.online',
  'kodik.me',
  'kodikdb.com',
  'aniqit.com',
  'anivod.com',
  'sibnet.ru',
  'libria.fun',
  'anilibria.tv',
  'anilibria.top',
  'aniliberty.top',
  'aniboom.one',
  'sovetromantica.com',
  'rutube.ru'
]

const KNOWN_EMBED_SUFFIXES = [...BALANCER_HOST_SUFFIXES, 'anixmirai.com']

const TRUSTED_VIDEO_CDN_SUFFIXES = [
  'solodcdn.com',
  'kodik-cdn.com',
  'kodik-storage.com',
  'kodikplayer.com',
  'kodik.info',
  'kodik.cc',
  'kodik.biz',
  'kodik.online',
  'kodik.me',
  'kodikdb.com',
  'aniqit.com',
  'anivod.com',
  'sibnet.ru',
  'libria.fun',
  'anilibria.tv',
  'anilibria.top',
  'aniliberty.top',
  'aniboom.one',
  'stormmedia.shop',
  'rtbcdn.ru',
  'rutubelist.ru',
  'rutube.ru',
  'sovetromantica.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]

const AD_PROTECTED_HOST_SUFFIXES = [
  'anixsekai.com',
  'anixmirai.com',
  'anixart.tv',
  'solodcdn.com',
  'kodik-cdn.com',
  'kodik-storage.com',
  'libria.fun',
  'anilibria.tv',
  'anilibria.top',
  'aniliberty.top',
  'aniboom.one',
  'stormmedia.shop',
  'rtbcdn.ru',
  'rutubelist.ru',
  'youtube.com',
  'ytimg.com',
  'youtu.be',
  'github.com',
  'githubusercontent.com',
  'localhost',
  '127.0.0.1'
]

const NON_BALANCER_SUBFRAME_SUFFIXES = [
  'anixsekai.com',
  'anixmirai.com',
  'anixart.tv',
  'youtube.com',
  'youtu.be',
  'localhost',
  '127.0.0.1'
]

const AD_BLOCK_HOST_SUFFIXES = [
  'kodikres.com',
  'allvideometrika.com',
  'buzzoola.com',
  'bracdn.online',
  'ipvertnet.com',
  'traffer.net',
  'aj2204.online',
  'franecki.net',
  'reichelcormier.bid',
  'bashirian.biz',
  'moviead55.ru',
  'traffmovie.com',
  'surfy.space',
  'moe.video',
  'ufouxbwn.com',
  'adstag0102.xyz',
  'admixer.net',
  'admixer.ua',
  'admixer.co',
  'bidease.com',
  'videonow.ru',
  'traforet.com',
  'viqeo.tv',
  'pladform.ru',
  'getintent.com',
  'adwise.agency',
  'adwise.media',
  'adhigh.net',
  'videoroll.net',
  'videoroll.tv',
  'nativeroll.tv',
  'uniontraff.com',
  'adlook.me',
  'adlook.tech',
  'vidigital.ru',
  'digitaltarget.ru',
  'hybrid.ai',
  'otm-r.com',
  'soloway.ru',
  'relap.io',
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'googletagservices.com',
  'googletagmanager.com',
  'google-analytics.com',
  'imasdk.googleapis.com',
  'adservice.google.com',
  'mc.yandex.ru',
  'an.yandex.ru',
  'mc.yandex.com',
  'yandex.ru',
  'yandex.net',
  'yandex.com',
  'yastatic.net',
  'ads.adfox.ru',
  'adfox.ru',
  'adriver.ru',
  'vk.com',
  'vk.ru',
  'top-fwz1.mail.ru',
  'ad.mail.ru',
  'r.mradx.net',
  'betweendigital.com',
  'betweenx.com',
  'marketgid.com',
  'mgid.com',
  'trafmag.com',
  'trafficstars.com',
  'exoclick.com',
  'exosrv.com',
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'adsterra.com',
  'hilltopads.net',
  'hilltopads.com',
  'acint.net',
  'bidswitch.net',
  'criteo.com',
  'criteo.net',
  'taboola.com',
  'outbrain.com',
  'rtbhouse.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'adnxs.com',
  'adsrvr.org',
  'moatads.com',
  'scorecardresearch.com',
  'quantserve.com',
  'serving-sys.com',
  'clickadu.com',
  'onclkds.com',
  'recreativ.ru',
  'directadvert.ru',
  'smi2.ru',
  'lentainform.com',
  'begun.ru',
  'adskeeper.com',
  'juicyads.com',
  'adsystem.com',
  'amazon-adsystem.com',
  'prebid.org',
  'videoads.com'
]

const GLOBAL_MEDIA_FILE_RE =
  /\.(?:m3u8|ts|mp4|m4s|webm|vtt|srt|jpg|jpeg|png|webp|gif|woff2?)(?:$|\?)/i

const EPISODE_STREAM_ASSET_RE = /\.(?:m3u8|ts|m4s|mpd|vtt|srt|aac|key)(?:$|\?)/i

const AD_URL_PATTERNS = [
  /[/?&_-]vast\d*(?:\b|[./?=_-])/i,
  /vast\.xml/i,
  /o?vpaid/i,
  /\bpreroll\b/i,
  /\bmidroll\b/i,
  /\boutstream\b/i,
  /\bprebid\b/i,
  /\bvideoads\b/i,
  /\badsystem\b/i,
  /\bpopunder\b/i,
  /\/ads\/adfox\//i,
  /\/ads\/[^/]+\.(?:js|xml|json)/i,
  /\/adserver\//i,
  /\/adtrack\//i,
  /\/code\/video-steam\//i,
  /\/wrapper\d*\.php/i,
  /\/kodikstats\.php/i
]

const BALANCER_FIRST_PARTY_AD_PATTERNS = [
  /[/?&_-]vast\d*(?:\b|[./?=_-])/i,
  /vast\.xml/i,
  /o?vpaid/i,
  /\bpreroll\b/i,
  /\bmidroll\b/i,
  /\/adserver\//i,
  /\/adtrack\//i
]

const TWO_PART_SLDS = new Set(['co', 'com', 'org', 'net', 'gov', 'edu'])

function matchesSuffix(hostname: string, suffix: string): boolean {
  return hostname === suffix || hostname.endsWith(`.${suffix}`)
}

function matchesAnySuffix(hostname: string, suffixes: readonly string[]): boolean {
  return suffixes.some((suffix) => matchesSuffix(hostname, suffix))
}

function getSiteKey(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean)
  if (parts.length <= 2) {
    return parts.join('.')
  }
  const last = parts[parts.length - 1]
  const secondLast = parts[parts.length - 2]
  if (last.length === 2 && TWO_PART_SLDS.has(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.')
  }
  return parts.slice(-2).join('.')
}

function isSameSite(hostA: string, hostB: string): boolean {
  return getSiteKey(hostA) === getSiteKey(hostB)
}

function parseHostname(rawUrl: string | undefined): string | null {
  if (!rawUrl || rawUrl === 'null') {
    return null
  }
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return parsed.hostname.toLowerCase()
  } catch {
    return null
  }
}

function isAppFrameUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) {
    return false
  }
  if (rawUrl.startsWith('file://')) {
    return true
  }
  const host = parseHostname(rawUrl)
  return host === 'localhost' || host === '127.0.0.1'
}

function isAppOrigin(origin: string | undefined): boolean {
  if (!origin) {
    return true
  }
  if (origin === 'null' || origin === 'file://' || origin.startsWith('file://')) {
    return true
  }
  const host = parseHostname(origin)
  return host === 'localhost' || host === '127.0.0.1'
}

function isBalancerHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (dynamicEmbedHosts.has(lower)) {
    return true
  }
  return matchesAnySuffix(lower, BALANCER_HOST_SUFFIXES)
}

function isTrustedVideoCdnHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (dynamicStreamHosts.has(lower)) {
    return true
  }
  return matchesAnySuffix(lower, TRUSTED_VIDEO_CDN_SUFFIXES)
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

function collectFrameContext(details: OnBeforeRequestListenerDetails): {
  frameUrls: string[]
  parentFrameUrl?: string
} {
  const frameUrls: string[] = []
  let parentFrameUrl: string | undefined
  try {
    let current = details.frame ?? null
    let depth = 0
    while (current && depth < 8) {
      const url = current.url
      if (url) {
        frameUrls.push(url)
      }
      const parent = current.parent
      if (depth === 0 && parent) {
        parentFrameUrl = parent.url || undefined
      }
      current = parent
      depth += 1
    }
  } catch {
    return { frameUrls, parentFrameUrl }
  }
  return { frameUrls, parentFrameUrl }
}

function isTopLevelPlayerIframe(input: AdBlockEvaluationInput): boolean {
  if (input.resourceType !== 'subFrame') {
    return false
  }
  if (input.parentFrameUrl !== undefined) {
    if (!isAppFrameUrl(input.parentFrameUrl)) {
      return false
    }
    return isAppOrigin(input.initiatorOrigin)
  }
  if (input.referrer && isAppFrameUrl(input.referrer)) {
    return isAppOrigin(input.initiatorOrigin)
  }
  return (
    input.initiatorOrigin !== undefined &&
    input.initiatorOrigin !== 'null' &&
    isAppOrigin(input.initiatorOrigin)
  )
}

function resolveBalancerFrameHost(input: AdBlockEvaluationInput): string | null {
  for (const frameUrl of input.frameUrls) {
    if (isAppFrameUrl(frameUrl)) {
      continue
    }
    const frameHost = parseHostname(frameUrl)
    if (frameHost && isBalancerHost(frameHost)) {
      return frameHost
    }
  }

  const initiatorHost = parseHostname(input.initiatorOrigin)
  if (initiatorHost && isBalancerHost(initiatorHost)) {
    return initiatorHost
  }

  const referrerHost = parseHostname(input.referrer)
  if (referrerHost && isBalancerHost(referrerHost)) {
    return referrerHost
  }

  return null
}

export function isEmbedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (dynamicEmbedHosts.has(lower)) {
    return true
  }
  return matchesAnySuffix(lower, KNOWN_EMBED_SUFFIXES)
}

export function isAdBlockedUrl(rawUrl: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return false
  }

  const host = parsed.hostname.toLowerCase()
  if (
    dynamicStreamHosts.has(host) ||
    matchesAnySuffix(host, AD_PROTECTED_HOST_SUFFIXES) ||
    isBalancerHost(host)
  ) {
    return false
  }

  if (matchesAnySuffix(host, AD_BLOCK_HOST_SUFFIXES)) {
    return true
  }

  if (GLOBAL_MEDIA_FILE_RE.test(parsed.pathname)) {
    return false
  }

  const pathAndQuery = `${parsed.pathname}${parsed.search}`
  if (AD_URL_PATTERNS.some((pattern) => pattern.test(pathAndQuery))) {
    return true
  }

  return false
}

export function evaluateAdBlockDecision(input: AdBlockEvaluationInput): 'allow' | 'cancel' {
  let parsed: URL
  try {
    parsed = new URL(input.url)
  } catch {
    return 'allow'
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'allow'
  }

  const host = parsed.hostname.toLowerCase()
  const pathname = parsed.pathname
  const pathAndQuery = `${pathname}${parsed.search}`

  if (isTopLevelPlayerIframe(input)) {
    if (matchesAnySuffix(host, AD_BLOCK_HOST_SUFFIXES)) {
      return 'cancel'
    }
    return 'allow'
  }

  const balancerHost = resolveBalancerFrameHost(input)
  if (balancerHost) {
    if (isSameSite(host, balancerHost)) {
      if (pathname.toLowerCase() === '/adsbygoogle.js') {
        return 'allow'
      }
      if (matchesAnySuffix(host, AD_BLOCK_HOST_SUFFIXES)) {
        return 'cancel'
      }
      if (BALANCER_FIRST_PARTY_AD_PATTERNS.some((pattern) => pattern.test(pathAndQuery))) {
        return 'cancel'
      }
      return 'allow'
    }

    if (matchesAnySuffix(host, AD_BLOCK_HOST_SUFFIXES)) {
      return 'cancel'
    }

    if (isTrustedVideoCdnHost(host) || matchesAnySuffix(host, AD_PROTECTED_HOST_SUFFIXES)) {
      return 'allow'
    }

    if (AD_URL_PATTERNS.some((pattern) => pattern.test(pathAndQuery))) {
      return 'cancel'
    }

    if (EPISODE_STREAM_ASSET_RE.test(pathname)) {
      return 'allow'
    }

    return 'cancel'
  }

  return isAdBlockedUrl(input.url) ? 'cancel' : 'allow'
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
    dynamicStreamHosts.set(parsedStream.hostname.toLowerCase(), {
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
    dynamicEmbedHosts.add(parsed.hostname.toLowerCase())
  } catch {
    return
  }
}

export function setupNetworkInterceptors(): void {
  const defaultSession = session.defaultSession

  defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*'] },
    (details, callback) => {
      const { frameUrls, parentFrameUrl } = collectFrameContext(details)
      const evaluationInput: AdBlockEvaluationInput = {
        url: details.url,
        resourceType: details.resourceType,
        frameUrls,
        parentFrameUrl,
        initiatorOrigin: details.initiatorOrigin,
        referrer: details.referrer
      }

      if (isTopLevelPlayerIframe(evaluationInput)) {
        const subFrameHost = parseHostname(details.url)
        if (
          subFrameHost &&
          !matchesAnySuffix(subFrameHost, AD_BLOCK_HOST_SUFFIXES) &&
          !matchesAnySuffix(subFrameHost, NON_BALANCER_SUBFRAME_SUFFIXES)
        ) {
          dynamicEmbedHosts.add(subFrameHost)
        }
      }

      if (
        getAppSettings().webPlayerAdBlock &&
        evaluateAdBlockDecision(evaluationInput) === 'cancel'
      ) {
        callback({ cancel: true })
        return
      }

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
        hostname = new URL(details.url).hostname.toLowerCase()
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
        hostname = new URL(details.url).hostname.toLowerCase()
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
        removeResponseHeaderCaseInsensitive(responseHeaders, 'access-control-expose-headers')
        responseHeaders['Access-Control-Allow-Origin'] = ['*']
        responseHeaders['Access-Control-Allow-Methods'] = ['GET, HEAD, OPTIONS']
        responseHeaders['Access-Control-Allow-Headers'] = ['*']
        responseHeaders['Access-Control-Expose-Headers'] = [
          'Content-Length, Content-Range, Accept-Ranges'
        ]
      }

      if (embedMatch) {
        removeResponseHeaderCaseInsensitive(responseHeaders, 'x-frame-options')
        stripFrameAncestorsFromCsp(responseHeaders)
      }

      if (streamRule && details.method === 'OPTIONS' && details.statusCode >= 400) {
        callback({ responseHeaders, statusLine: 'HTTP/1.1 204 No Content' })
        return
      }

      callback({ responseHeaders })
    }
  )
}
