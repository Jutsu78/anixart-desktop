import type { AlternativeConnectionMode } from '@shared/types/settings'
import { anixartClient } from '../api/client'
import { MIRROR_ANIXART_BASE_URL, PRIMARY_ANIXART_BASE_URL } from '../api/endpoints'
import { setMediaMirrorEnabled } from './mediaMirror'

export async function applyAlternativeConnectionMode(
  mode: AlternativeConnectionMode
): Promise<void> {
  if (mode === 'always') {
    anixartClient.setBaseUrl(MIRROR_ANIXART_BASE_URL)
    setMediaMirrorEnabled(true)
    return
  }

  if (mode === 'never') {
    anixartClient.setBaseUrl(PRIMARY_ANIXART_BASE_URL)
    setMediaMirrorEnabled(false)
    return
  }

  try {
    anixartClient.setBaseUrl(MIRROR_ANIXART_BASE_URL)
    const config = await anixartClient.getConfigUrls()
    const useMirrors = config.should_use_mirror_urls !== false
    const firstUrl = config.api_urls?.find((u) => u.trim().startsWith('http'))?.trim()
    if (useMirrors) {
      anixartClient.setBaseUrl(firstUrl || MIRROR_ANIXART_BASE_URL)
      setMediaMirrorEnabled(true)
    } else {
      anixartClient.setBaseUrl(firstUrl || PRIMARY_ANIXART_BASE_URL)
      setMediaMirrorEnabled(false)
    }
  } catch {
    anixartClient.setBaseUrl(MIRROR_ANIXART_BASE_URL)
    setMediaMirrorEnabled(true)
  }
}
