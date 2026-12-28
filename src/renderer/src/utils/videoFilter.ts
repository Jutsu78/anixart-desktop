import type { ReleaseVideo } from '@shared/types/release'

const BLOCKED_VIDEO_HOSTS = ['vk.com', 'vk.ru', 'vkvideo.ru', 'vkuservideo.net', 'userapi.com']

export function isAllowedReleaseVideo(video: ReleaseVideo): boolean {
  const hostingName = (video.hosting?.name ?? '').toLowerCase()
  if (
    hostingName.includes('вконтакте') ||
    /\bvk\b/.test(hostingName) ||
    hostingName.includes('vkvideo')
  ) {
    return false
  }
  const urlsToCheck = [video.url, video.player_url, video.image]
  for (const raw of urlsToCheck) {
    if (!raw) {
      continue
    }
    try {
      const host = new URL(raw).hostname.toLowerCase()
      if (BLOCKED_VIDEO_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))) {
        return false
      }
    } catch {
      const lower = raw.toLowerCase()
      if (lower.includes('vk.com') || lower.includes('vkvideo')) {
        return false
      }
    }
  }
  return true
}
