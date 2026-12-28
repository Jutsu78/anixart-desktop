import type {
  AnixartConfigUrlsResponse,
  AnixartPageableResponse,
  AnixartResponse
} from '@shared/types/api'
import type {
  EpisodeSourcesResponse,
  EpisodesResponse,
  EpisodeTypesResponse
} from '@shared/types/episode'
import type {
  Release,
  ReleaseComment,
  ReleaseCommentSort,
  ReleaseDetailsResponse,
  ReleaseFilterRequest,
  ReleaseSearchRequest,
  ReleaseVideosResponse
} from '@shared/types/release'
import {
  ANIXART_ENDPOINTS,
  buildEndpointUrl,
  DEFAULT_ANIXART_BASE_URL,
  normalizeBaseUrl,
  type QueryParams
} from './endpoints'
import { ANIXART_BUILD_CODE, createAnixartHeaders, type AnixartApiVersion } from './headers'

export interface AnixartApiErrorOptions {
  endpoint: string
  code?: number
  httpStatus?: number
  cause?: unknown
}

export class AnixartApiError extends Error {
  readonly code?: number
  readonly httpStatus?: number
  readonly endpoint: string

  constructor(message: string, options: AnixartApiErrorOptions) {
    super(message, { cause: options.cause })
    this.name = 'AnixartApiError'
    this.code = options.code
    this.httpStatus = options.httpStatus
    this.endpoint = options.endpoint
  }
}

export interface AnixartClientOptions {
  baseUrl?: string
  token?: string | null
  timeoutMs?: number
}

export interface ConfigUrlsOptions {
  versionCode?: number
  isBeta?: boolean
  isApiAlt?: boolean
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: QueryParams
  body?: unknown
  apiVersion?: AnixartApiVersion
  headers?: Record<string, string>
  expectCode?: boolean
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15000

export class AnixartClient {
  private baseUrl: string
  private token: string | null
  private timeoutMs: number

  constructor(options: AnixartClientOptions = {}) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl ?? DEFAULT_ANIXART_BASE_URL)
    this.token = options.token ?? null
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  }

  setToken(token: string | null): void {
    const normalized = token?.trim() ?? ''
    this.token = normalized.length > 0 ? normalized : null
  }

  getToken(): string | null {
    return this.token
  }

  setBaseUrl(url: string): void {
    this.baseUrl = normalizeBaseUrl(url)
  }

  getBaseUrl(): string {
    return this.baseUrl
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = options.method ?? 'GET'
    const timeoutMs = options.timeoutMs ?? this.timeoutMs
    const expectCode = options.expectCode ?? true

    const query: QueryParams = { ...options.query }
    if (this.token) {
      query.token = this.token
    }

    const url = buildEndpointUrl(this.baseUrl, path, query)
    const headers = createAnixartHeaders({
      apiVersion: options.apiVersion,
      extra: options.headers
    })

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response: Response
    try {
      response = await fetch(url, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AnixartApiError(`Request timed out after ${timeoutMs}ms: ${path}`, {
          endpoint: path,
          cause: error
        })
      }

      throw new AnixartApiError(`Network request failed for ${path}`, {
        endpoint: path,
        cause: error
      })
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      throw new AnixartApiError(`HTTP ${response.status} for ${path}`, {
        endpoint: path,
        httpStatus: response.status
      })
    }

    const rawText = await response.text()
    let parsed: unknown
    try {
      parsed = JSON.parse(rawText)
    } catch (error) {
      throw new AnixartApiError(`Invalid JSON response from ${path}`, {
        endpoint: path,
        httpStatus: response.status,
        cause: error
      })
    }

    if (expectCode) {
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        typeof (parsed as Partial<AnixartResponse>).code !== 'number'
      ) {
        throw new AnixartApiError(`Missing API status code in response for ${path}`, {
          endpoint: path,
          httpStatus: response.status
        })
      }

      const apiCode = (parsed as AnixartResponse).code
      if (apiCode !== 0) {
        throw new AnixartApiError(`Anixart API error (code ${apiCode}) for ${path}`, {
          endpoint: path,
          code: apiCode,
          httpStatus: response.status
        })
      }
    }

    return parsed as T
  }

  getConfigUrls(options: ConfigUrlsOptions = {}): Promise<AnixartConfigUrlsResponse> {
    return this.request<AnixartConfigUrlsResponse>(ANIXART_ENDPOINTS.configUrls, {
      method: 'GET',
      query: {
        version_code: options.versionCode ?? ANIXART_BUILD_CODE,
        is_beta: options.isBeta ?? false,
        is_api_alt: options.isApiAlt ?? false
      },
      expectCode: false
    })
  }

  getFilterReleases(
    page: number,
    filter: ReleaseFilterRequest = {}
  ): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(ANIXART_ENDPOINTS.filterReleases(page), {
      method: 'POST',
      body: filter
    })
  }

  searchReleases(
    page: number,
    query: string | ReleaseSearchRequest
  ): Promise<AnixartPageableResponse<Release>> {
    const body: ReleaseSearchRequest =
      typeof query === 'string'
        ? { query, searchBy: 0 }
        : { query: query.query, searchBy: query.searchBy ?? 0 }

    return this.request<AnixartPageableResponse<Release>>(ANIXART_ENDPOINTS.searchReleases(page), {
      method: 'POST',
      body
    })
  }

  getRelease(id: number): Promise<ReleaseDetailsResponse> {
    return this.request<ReleaseDetailsResponse>(ANIXART_ENDPOINTS.release(id), {
      method: 'GET'
    })
  }

  getRelatedReleases(relatedId: number, page: number): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.relatedReleases(relatedId, page),
      {
        method: 'GET'
      }
    )
  }

  getReleaseComments(
    releaseId: number,
    page: number,
    sort: ReleaseCommentSort = 3
  ): Promise<AnixartPageableResponse<ReleaseComment>> {
    return this.request<AnixartPageableResponse<ReleaseComment>>(
      ANIXART_ENDPOINTS.releaseComments(releaseId, page),
      {
        method: 'GET',
        query: { sort }
      }
    )
  }

  getReleaseVideos(releaseId: number): Promise<ReleaseVideosResponse> {
    return this.request<ReleaseVideosResponse>(ANIXART_ENDPOINTS.releaseVideos(releaseId), {
      method: 'GET'
    })
  }

  getEpisodeTypes(releaseId: number): Promise<EpisodeTypesResponse> {
    return this.request<EpisodeTypesResponse>(ANIXART_ENDPOINTS.episodeTypes(releaseId), {
      method: 'GET'
    })
  }

  getEpisodeSources(releaseId: number, typeId: number): Promise<EpisodeSourcesResponse> {
    return this.request<EpisodeSourcesResponse>(
      ANIXART_ENDPOINTS.episodeSources(releaseId, typeId),
      {
        method: 'GET'
      }
    )
  }

  getEpisodes(
    releaseId: number,
    typeId: number,
    sourceId: number,
    sort?: number
  ): Promise<EpisodesResponse> {
    return this.request<EpisodesResponse>(ANIXART_ENDPOINTS.episodes(releaseId, typeId, sourceId), {
      method: 'GET',
      query: sort !== undefined ? { sort } : undefined
    })
  }
}

export const anixartClient = new AnixartClient()
