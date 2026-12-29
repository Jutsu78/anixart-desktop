const MIRROR_HOST_MAP: Record<string, string> = {
  's.anixmirai.com': 'mirror-s.anixmirai.com',
  's3.anixmirai.com': 'mirror-s3.anixmirai.com'
}

const HTTPS_UPGRADE_HOSTS = new Set(['img.youtube.com', 'i.ytimg.com'])

const ANIXART_MEDIA_HOSTS = new Set([
  's.anixmirai.com',
  's3.anixmirai.com',
  'mirror-s.anixmirai.com',
  'mirror-s3.anixmirai.com'
])

let mediaMirrorEnabled = true

export function setMediaMirrorEnabled(enabled: boolean): void {
  mediaMirrorEnabled = enabled
}

export function isMediaMirrorEnabled(): boolean {
  return mediaMirrorEnabled
}

export function isAnixartMediaHost(hostname: string): boolean {
  return ANIXART_MEDIA_HOSTS.has(hostname)
}

export function rewriteToMirrorUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl)
    if (mediaMirrorEnabled) {
      const mirrorHost = MIRROR_HOST_MAP[parsed.hostname]
      if (mirrorHost) {
        parsed.protocol = 'https:'
        parsed.hostname = mirrorHost
        return parsed.toString()
      }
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
