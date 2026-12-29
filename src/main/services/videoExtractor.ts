import type { VideoExtractResult, VideoStreamSource, VideoStreamType } from '@shared/types/player'
import { registerEmbedHost, registerStreamHost } from './videoNetwork'

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const EXTRACT_TIMEOUT_MS = 12000

const KODIK_HOST_MARKERS = ['kodik', 'aniqit', 'anivod']
const LIBRIA_HOST_MARKERS = ['libria.fun', 'anilibria.tv', 'anilibria.top', 'aniliberty.top']

const kodikPostPathCache = new Map<string, string>()

function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`
  }
  return trimmed
}

function rotAlpha(input: string, shift: number): string {
  return input.replace(/[a-zA-Z]/g, (char) => {
    const base = char <= 'Z' ? 65 : 97
    return String.fromCharCode(((char.charCodeAt(0) - base + shift + 26) % 26) + base)
  })
}

function decodeKodikLink(encoded: string): string | null {
  const trimmed = encoded.trim()
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('//')) {
    return normalizeUrl(trimmed)
  }

  const shiftsToTry = [18, 0, ...Array.from({ length: 26 }, (_, i) => i)]
  const seen = new Set<number>()

  for (const shift of shiftsToTry) {
    if (seen.has(shift)) {
      continue
    }
    seen.add(shift)

    try {
      const shifted = rotAlpha(trimmed, shift)
      const decoded = Buffer.from(shifted, 'base64').toString('utf8').trim()
      if (
        (decoded.startsWith('https://') ||
          decoded.startsWith('http://') ||
          decoded.startsWith('//')) &&
        (decoded.includes('.m3u8') || decoded.includes('.mp4') || decoded.includes('/'))
      ) {
        return normalizeUrl(decoded)
      }
    } catch {
      continue
    }
  }

  return null
}

function detectStreamType(url: string, mimeType?: string): VideoStreamType {
  const lowerUrl = url.toLowerCase()
  const lowerMime = mimeType?.toLowerCase() ?? ''
  if (lowerUrl.includes('.m3u8') || lowerMime.includes('mpegurl')) {
    return 'hls'
  }
  return 'mp4'
}

function formatQualityLabel(rawKey: string): string {
  const cleaned = rawKey.trim()
  if (/^\d+$/.test(cleaned)) {
    return `${cleaned}p`
  }
  return cleaned
}

function parseQualityRank(label: string): number {
  const match = label.match(/(\d+)/)
  return match ? Number.parseInt(match[1], 10) : 0
}

function sortStreamsByQuality(streams: VideoStreamSource[]): VideoStreamSource[] {
  return [...streams].sort((a, b) => parseQualityRank(a.quality) - parseQualityRank(b.quality))
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), EXTRACT_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function resolveKodikPostPath(
  origin: string,
  html: string,
  pageUrl: string
): Promise<string> {
  const jsMatch = html.match(/src=["'](\/assets\/js\/app\.player_single\.[^"']+\.js)["']/)
  if (!jsMatch?.[1]) {
    return '/ftor'
  }

  const scriptPath = jsMatch[1]
  const cacheKey = `${origin}${scriptPath}`
  const cached = kodikPostPathCache.get(cacheKey)
  if (cached) {
    return cached
  }

  try {
    const jsRes = await fetchWithTimeout(cacheKey, {
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Referer: pageUrl
      }
    })
    if (!jsRes.ok) {
      return '/ftor'
    }
    const js = await jsRes.text()
    const ajaxMatch =
      js.match(/type:\s*["']POST["']\s*,\s*url:\s*atob\(["']([^"']+)["']\)/) ||
      js.match(/url:\s*atob\(["']([^"']+)["']\)/) ||
      js.match(/\$\.ajax\(\{[^}]*url:\s*["']([^"']+)["']/)

    if (ajaxMatch?.[1]) {
      const raw = ajaxMatch[1]
      const decoded = raw.startsWith('/') ? raw : Buffer.from(raw, 'base64').toString('utf8')
      if (decoded.startsWith('/')) {
        kodikPostPathCache.set(cacheKey, decoded)
        return decoded
      }
    }
  } catch {
    return '/ftor'
  }

  return '/ftor'
}

interface KodikLinkEntry {
  src?: string
  type?: string
}

interface KodikFtorResponse {
  links?: Record<string, KodikLinkEntry[]>
}

async function extractKodikStreams(pageUrl: string): Promise<VideoExtractResult> {
  const pageRes = await fetchWithTimeout(pageUrl, {
    headers: {
      'User-Agent': BROWSER_USER_AGENT
    }
  })

  const finalUrl = pageRes.url || pageUrl
  registerEmbedHost(finalUrl)

  if (!pageRes.ok) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: `Kodik вернул HTTP ${pageRes.status}`
    }
  }

  const html = await pageRes.text()
  const urlParamsMatch = html.match(/var\s+urlParams\s*=\s*'([^']+)'/)
  const typeMatch =
    html.match(/vInfo\.type\s*=\s*'([^']+)'/) || html.match(/videoInfo\.type\s*=\s*'([^']+)'/)
  const hashMatch =
    html.match(/vInfo\.hash\s*=\s*'([^']+)'/) || html.match(/videoInfo\.hash\s*=\s*'([^']+)'/)
  const idMatch =
    html.match(/vInfo\.id\s*=\s*'([^']+)'/) || html.match(/videoInfo\.id\s*=\s*'([^']+)'/)

  if (!urlParamsMatch?.[1] || !typeMatch?.[1] || !hashMatch?.[1] || !idMatch?.[1]) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: 'Не удалось извлечь параметры плеера Kodik'
    }
  }

  const parsedParams = JSON.parse(urlParamsMatch[1]) as Record<string, unknown>
  const origin = new URL(finalUrl).origin
  const postPath = await resolveKodikPostPath(origin, html, finalUrl)

  const form = new URLSearchParams({
    d: String(parsedParams.d ?? ''),
    d_sign: String(parsedParams.d_sign ?? ''),
    pd: String(parsedParams.pd ?? ''),
    pd_sign: String(parsedParams.pd_sign ?? ''),
    ref: String(parsedParams.ref ?? ''),
    ref_sign: String(parsedParams.ref_sign ?? ''),
    bad_user: 'false',
    cdn_is_working: 'true',
    type: typeMatch[1],
    hash: hashMatch[1],
    id: idMatch[1],
    info: '{}'
  })

  const postRes = await fetchWithTimeout(`${origin}${postPath}`, {
    method: 'POST',
    headers: {
      'User-Agent': BROWSER_USER_AGENT,
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: origin,
      Referer: finalUrl,
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: form.toString()
  })

  if (!postRes.ok) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: `Kodik API вернул HTTP ${postRes.status}`
    }
  }

  const data = (await postRes.json()) as KodikFtorResponse
  const referer = `${origin}/`
  const streams: VideoStreamSource[] = []

  for (const [qualityKey, entries] of Object.entries(data.links ?? {})) {
    const first = Array.isArray(entries) ? entries[0] : undefined
    if (!first?.src) {
      continue
    }
    const decodedUrl = decodeKodikLink(first.src)
    if (!decodedUrl) {
      continue
    }
    registerStreamHost(decodedUrl, referer)
    streams.push({
      quality: formatQualityLabel(qualityKey),
      url: decodedUrl,
      type: detectStreamType(decodedUrl, first.type)
    })
  }

  if (streams.length === 0) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: 'Kodik не вернул доступных видеопотоков'
    }
  }

  return {
    mode: 'direct',
    streams: sortStreamsByQuality(streams),
    embedUrl: finalUrl,
    referer
  }
}

async function extractSibnetStreams(pageUrl: string): Promise<VideoExtractResult> {
  const pageRes = await fetchWithTimeout(pageUrl, {
    headers: {
      'User-Agent': BROWSER_USER_AGENT,
      Referer: 'https://video.sibnet.ru/'
    }
  })

  const finalUrl = pageRes.url || pageUrl
  registerEmbedHost(finalUrl)

  if (!pageRes.ok) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: `Sibnet вернул HTTP ${pageRes.status}`
    }
  }

  const html = await pageRes.text()
  const srcMatch =
    html.match(/player\.src\(\[\{\s*src:\s*["']([^"']+)["']/) ||
    html.match(/["'](\/v\/[^"']+\.mp4)["']/)

  if (!srcMatch?.[1]) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: 'Не удалось найти видеопоток на странице Sibnet'
    }
  }

  const stubUrl = srcMatch[1].startsWith('http')
    ? srcMatch[1]
    : `https://video.sibnet.ru${srcMatch[1]}`

  let directUrl = stubUrl
  try {
    const headRes = await fetchWithTimeout(stubUrl, {
      method: 'HEAD',
      redirect: 'manual',
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Referer: finalUrl
      }
    })
    const location = headRes.headers.get('location')
    if (location) {
      directUrl = normalizeUrl(location)
    }
  } catch {
    directUrl = stubUrl
  }

  registerStreamHost(stubUrl, finalUrl)
  registerStreamHost(directUrl, finalUrl)

  return {
    mode: 'direct',
    streams: [
      {
        quality: '480p',
        url: directUrl,
        type: 'mp4'
      }
    ],
    embedUrl: finalUrl,
    referer: finalUrl
  }
}

function isKodikCandidate(hostname: string, sourceName?: string): boolean {
  const lowerHost = hostname.toLowerCase()
  const lowerSource = sourceName?.toLowerCase() ?? ''
  return (
    KODIK_HOST_MARKERS.some((marker) => lowerHost.includes(marker)) || lowerSource.includes('kodik')
  )
}

function isSibnetCandidate(hostname: string, sourceName?: string): boolean {
  const lowerHost = hostname.toLowerCase()
  const lowerSource = sourceName?.toLowerCase() ?? ''
  return lowerHost.includes('sibnet.ru') || lowerSource.includes('sibnet')
}

function isLibriaCandidate(hostname: string, sourceName?: string): boolean {
  const lowerHost = hostname.toLowerCase()
  const lowerSource = sourceName?.toLowerCase() ?? ''
  return (
    LIBRIA_HOST_MARKERS.some((marker) => lowerHost.includes(marker)) ||
    lowerSource.includes('libria') ||
    lowerSource.includes('liberty')
  )
}

interface LibriaPlayerjsEpisode {
  id?: string
  file?: string
  title?: string
}

function parseQualityFileString(fileStr: string, referer: string): VideoStreamSource[] {
  const streams: VideoStreamSource[] = []
  const seen = new Set<string>()
  const taggedRegex = /\[(\d+p?)\](https?:\/\/[^,\s"']+)/gi
  let match: RegExpExecArray | null = taggedRegex.exec(fileStr)

  while (match !== null) {
    const qualityLabel = formatQualityLabel(match[1].replace(/p$/i, ''))
    const rawUrl = match[2].trim()
    if (rawUrl && !seen.has(rawUrl)) {
      seen.add(rawUrl)
      registerStreamHost(rawUrl, referer)
      streams.push({
        quality: qualityLabel,
        url: rawUrl,
        type: detectStreamType(rawUrl)
      })
    }
    match = taggedRegex.exec(fileStr)
  }

  if (streams.length === 0) {
    const trimmed = fileStr.trim()
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      registerStreamHost(trimmed, referer)
      streams.push({
        quality: 'auto',
        url: trimmed,
        type: detectStreamType(trimmed)
      })
    }
  }

  return sortStreamsByQuality(streams)
}

async function extractLibriaStreams(pageUrl: string): Promise<VideoExtractResult> {
  const pageRes = await fetchWithTimeout(pageUrl, {
    headers: {
      'User-Agent': BROWSER_USER_AGENT
    }
  })

  const finalUrl = pageRes.url || pageUrl
  registerEmbedHost(finalUrl)

  if (!pageRes.ok) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: finalUrl,
      reason: `Libria вернул HTTP ${pageRes.status}`
    }
  }

  const html = await pageRes.text()
  const parsedUrl = new URL(finalUrl)
  const epParam = parsedUrl.searchParams.get('ep')
  const indexMatch = html.match(/const\s+episodeIndex\s*=\s*(-?\d+)/)
  const targetEpId = epParam
    ? `s${epParam}`
    : indexMatch?.[1] && Number(indexMatch[1]) > 0
      ? `s${indexMatch[1]}`
      : null

  const arrayMatch = html.match(/file:\s*(\[[\s\S]*?\])\s*\}\s*\)\s*;/)
  if (arrayMatch?.[1]) {
    try {
      const episodes = JSON.parse(arrayMatch[1]) as LibriaPlayerjsEpisode[]
      if (Array.isArray(episodes) && episodes.length > 0) {
        const matched =
          (targetEpId ? episodes.find((item) => item.id === targetEpId) : undefined) ?? episodes[0]
        if (matched?.file) {
          const streams = parseQualityFileString(matched.file, finalUrl)
          if (streams.length > 0) {
            return {
              mode: 'direct',
              streams,
              embedUrl: finalUrl,
              referer: finalUrl
            }
          }
        }
      }
    } catch {
      return {
        mode: 'embed',
        streams: [],
        embedUrl: finalUrl,
        reason: 'Не удалось разобрать плейлист Libria'
      }
    }
  }

  const singleFileMatch = html.match(/file:\s*["']([^"']+\.m3u8[^"']*)["']/)
  if (singleFileMatch?.[1]) {
    const unescaped = singleFileMatch[1].replace(/\\\//g, '/')
    const streams = parseQualityFileString(unescaped, finalUrl)
    if (streams.length > 0) {
      return {
        mode: 'direct',
        streams,
        embedUrl: finalUrl,
        referer: finalUrl
      }
    }
  }

  return {
    mode: 'embed',
    streams: [],
    embedUrl: finalUrl,
    reason: 'Libria не вернул доступных потоков на странице плеера'
  }
}

export async function extractEpisodeStreams(
  episodeUrl: string,
  sourceName?: string
): Promise<VideoExtractResult> {
  const normalizedUrl = normalizeUrl(episodeUrl)
  registerEmbedHost(normalizedUrl)

  let parsed: URL
  try {
    parsed = new URL(normalizedUrl)
  } catch {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: normalizedUrl,
      reason: 'Некорректный URL серии'
    }
  }

  const lowerPath = parsed.pathname.toLowerCase()
  if (lowerPath.endsWith('.m3u8')) {
    registerStreamHost(normalizedUrl, `${parsed.origin}/`)
    return {
      mode: 'direct',
      streams: [{ quality: 'auto', url: normalizedUrl, type: 'hls' }],
      embedUrl: normalizedUrl
    }
  }

  if (lowerPath.endsWith('.mp4')) {
    registerStreamHost(normalizedUrl, `${parsed.origin}/`)
    return {
      mode: 'direct',
      streams: [{ quality: 'auto', url: normalizedUrl, type: 'mp4' }],
      embedUrl: normalizedUrl
    }
  }

  try {
    if (isKodikCandidate(parsed.hostname, sourceName)) {
      return await extractKodikStreams(normalizedUrl)
    }

    if (isLibriaCandidate(parsed.hostname, sourceName)) {
      return await extractLibriaStreams(normalizedUrl)
    }

    if (isSibnetCandidate(parsed.hostname, sourceName)) {
      return await extractSibnetStreams(normalizedUrl)
    }

    const probeRes = await fetchWithTimeout(normalizedUrl, {
      headers: { 'User-Agent': BROWSER_USER_AGENT }
    })
    if (probeRes.ok) {
      const html = await probeRes.text()
      if (
        html.includes('var urlParams') &&
        (html.includes('vInfo.') || html.includes('videoInfo.'))
      ) {
        return await extractKodikStreams(probeRes.url || normalizedUrl)
      }
    }

    return {
      mode: 'embed',
      streams: [],
      embedUrl: normalizedUrl,
      reason: 'Источник поддерживается через веб-плеер'
    }
  } catch (error) {
    return {
      mode: 'embed',
      streams: [],
      embedUrl: normalizedUrl,
      reason: error instanceof Error ? error.message : 'Ошибка извлечения видеопотока'
    }
  }
}
