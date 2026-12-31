import type {
  AnixartConfigUrlsResponse,
  AnixartPageableResponse,
  AnixartResponse
} from '@shared/types/api'
import type {
  BookmarkListStatus,
  BookmarkSort,
  CollectionItem,
  ResendCodeResponse,
  ResendRestorePasswordPayload,
  ResendSignUpPayload,
  RestorePasswordResponse,
  SignInResponse,
  SignUpPayload,
  SignUpResponse,
  VerifyRestorePasswordPayload,
  VerifyRestorePasswordResponse,
  VerifySignUpPayload,
  VerifySignUpResponse
} from '@shared/types/auth'
import type {
  CollectionDetailsResponse,
  CollectionHubResponse,
  CollectionReleaseActionResponse,
  CollectionSort,
  CreateCollectionPayload,
  CreateCollectionResponse,
  DiscoverHubResponse,
  ScheduleResponse
} from '@shared/types/discover'
import type {
  EpisodeSourcesResponse,
  EpisodesResponse,
  EpisodeTypesResponse
} from '@shared/types/episode'
import type {
  ChangeLoginInfoResponse,
  ChangeLoginResponse,
  ChangePasswordResponse,
  PrivacyField,
  PrivacyLevel,
  ProfileBadgeCategoryPageResponse,
  ProfileBadgeEditResponse,
  ProfileBadgeSectionsResponse,
  ProfileBlogArticle,
  ProfileBlogResponse,
  ProfileDetails,
  ProfileLoginHistoryItem,
  ProfilePreferenceResponse,
  ProfileResponse,
  ProfileSocialEditPayload,
  ProfileSocialResponse
} from '@shared/types/profile'
import type {
  Release,
  ReleaseComment,
  ReleaseCommentAddPayload,
  ReleaseCommentAddResponse,
  ReleaseCommentSort,
  ReleaseDetailsResponse,
  ReleaseFilterRequest,
  ReleaseSearchRequest,
  ReleaseVideo,
  ReleaseVideosResponse
} from '@shared/types/release'
import type { NotificationPreferenceResponse, NotificationPrefKey } from '@shared/types/settings'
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
  formBody?: Record<string, string>
  multipartBody?: FormData
  apiVersion?: AnixartApiVersion
  headers?: Record<string, string>
  expectCode?: boolean
  timeoutMs?: number
  tokenOverride?: string | null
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

    const effectiveToken = options.tokenOverride !== undefined ? options.tokenOverride : this.token

    const query: QueryParams = { ...options.query }
    if (effectiveToken) {
      query.token = effectiveToken
    }

    const url = buildEndpointUrl(this.baseUrl, path, query)
    const extraHeaders: Record<string, string> = { ...(options.headers ?? {}) }
    let requestBody: BodyInit | undefined

    if (options.multipartBody !== undefined) {
      requestBody = options.multipartBody
    } else if (options.formBody !== undefined) {
      extraHeaders['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8'
      requestBody = new URLSearchParams(options.formBody).toString()
    } else if (options.body !== undefined) {
      requestBody = JSON.stringify(options.body)
    }

    const headers = createAnixartHeaders({
      apiVersion: options.apiVersion,
      extra: extraHeaders
    })

    if (options.multipartBody !== undefined) {
      delete headers['Content-Type']
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response: Response
    try {
      response = await fetch(url, {
        method,
        headers,
        body: requestBody,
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

  signIn(login: string, password: string): Promise<SignInResponse> {
    return this.request<SignInResponse>(ANIXART_ENDPOINTS.signIn, {
      method: 'POST',
      formBody: { login, password },
      tokenOverride: null
    })
  }

  signUp(payload: SignUpPayload): Promise<SignUpResponse> {
    return this.request<SignUpResponse>(ANIXART_ENDPOINTS.signUp, {
      method: 'POST',
      headers: { 'X-Long-Code': '1' },
      formBody: {
        login: payload.login,
        email: payload.email,
        password: payload.password
      },
      tokenOverride: null,
      expectCode: false
    })
  }

  verifySignUp(payload: VerifySignUpPayload): Promise<VerifySignUpResponse> {
    return this.request<VerifySignUpResponse>(ANIXART_ENDPOINTS.verify, {
      method: 'POST',
      formBody: {
        login: payload.login,
        email: payload.email,
        password: payload.password,
        hash: payload.hash,
        code: payload.code
      },
      tokenOverride: null,
      expectCode: false
    })
  }

  resendSignUpCode(payload: ResendSignUpPayload): Promise<ResendCodeResponse> {
    return this.request<ResendCodeResponse>(ANIXART_ENDPOINTS.resend, {
      method: 'POST',
      headers: { 'X-Long-Code': '1' },
      formBody: {
        login: payload.login,
        email: payload.email,
        password: payload.password,
        hash: payload.hash
      },
      tokenOverride: null,
      expectCode: false
    })
  }

  restorePassword(data: string): Promise<RestorePasswordResponse> {
    return this.request<RestorePasswordResponse>(ANIXART_ENDPOINTS.restore, {
      method: 'POST',
      headers: { 'X-Long-Code': '1' },
      formBody: { data },
      tokenOverride: null,
      expectCode: false
    })
  }

  verifyRestorePassword(
    payload: VerifyRestorePasswordPayload
  ): Promise<VerifyRestorePasswordResponse> {
    return this.request<VerifyRestorePasswordResponse>(ANIXART_ENDPOINTS.restoreVerify, {
      method: 'POST',
      formBody: {
        data: payload.data,
        password: payload.password,
        hash: payload.hash,
        code: payload.code
      },
      tokenOverride: null,
      expectCode: false
    })
  }

  resendRestoreCode(payload: ResendRestorePasswordPayload): Promise<ResendCodeResponse> {
    return this.request<ResendCodeResponse>(ANIXART_ENDPOINTS.restoreResend, {
      method: 'POST',
      headers: { 'X-Long-Code': '1' },
      formBody: {
        data: payload.data,
        password: payload.password,
        hash: payload.hash
      },
      tokenOverride: null,
      expectCode: false
    })
  }

  getProfile(id: number, tokenOverride?: string | null): Promise<ProfileResponse> {
    return this.request<ProfileResponse>(ANIXART_ENDPOINTS.profile(id), {
      method: 'GET',
      tokenOverride
    })
  }

  getProfileLoginHistory(
    profileId: number,
    page: number
  ): Promise<AnixartPageableResponse<ProfileLoginHistoryItem>> {
    return this.request<AnixartPageableResponse<ProfileLoginHistoryItem>>(
      ANIXART_ENDPOINTS.profileLoginHistory(profileId, page),
      {
        method: 'GET'
      }
    )
  }

  getProfileFriends(
    profileId: number,
    page: number
  ): Promise<AnixartPageableResponse<ProfileDetails>> {
    return this.request<AnixartPageableResponse<ProfileDetails>>(
      ANIXART_ENDPOINTS.profileFriends(profileId, page),
      {
        method: 'GET'
      }
    )
  }

  getProfileVotedReleases(
    profileId: number,
    page: number,
    sort = 1
  ): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.profileVotedReleases(profileId, page),
      {
        method: 'GET',
        query: { sort }
      }
    )
  }

  getProfileCollections(
    profileId: number,
    page: number,
    sort?: number
  ): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.profileCollections(profileId, page),
      {
        method: 'GET',
        query: sort !== undefined ? { sort } : undefined
      }
    )
  }

  getProfileComments(
    profileId: number,
    page: number,
    sort?: number
  ): Promise<AnixartPageableResponse<ReleaseComment>> {
    return this.request<AnixartPageableResponse<ReleaseComment>>(
      ANIXART_ENDPOINTS.profileComments(profileId, page),
      {
        method: 'GET',
        query: sort !== undefined ? { sort } : undefined
      }
    )
  }

  getProfileVideos(
    profileId: number,
    page: number
  ): Promise<AnixartPageableResponse<ReleaseVideo>> {
    return this.request<AnixartPageableResponse<ReleaseVideo>>(
      ANIXART_ENDPOINTS.profileVideos(profileId, page),
      {
        method: 'GET'
      }
    )
  }

  getProfileBadges(profileId: number): Promise<ProfileBadgeSectionsResponse> {
    return this.request<ProfileBadgeSectionsResponse>(
      ANIXART_ENDPOINTS.profileBadgeList(profileId),
      {
        method: 'GET'
      }
    )
  }

  getProfileBadgeCategory(
    profileId: number,
    categoryId: number,
    page: number
  ): Promise<ProfileBadgeCategoryPageResponse> {
    return this.request<ProfileBadgeCategoryPageResponse>(
      ANIXART_ENDPOINTS.profileBadgeCategory(profileId, categoryId, page),
      {
        method: 'GET'
      }
    )
  }

  selectProfileBadge(badgeId: number): Promise<ProfileBadgeEditResponse> {
    return this.request<ProfileBadgeEditResponse>(ANIXART_ENDPOINTS.profileBadgeEdit(badgeId), {
      method: 'GET'
    })
  }

  removeProfileBadge(): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileBadgeRemove, {
      method: 'GET'
    })
  }

  getMyPreferences(tokenOverride?: string | null): Promise<ProfilePreferenceResponse> {
    return this.request<ProfilePreferenceResponse>(ANIXART_ENDPOINTS.profilePreferenceMy, {
      method: 'GET',
      tokenOverride
    })
  }

  getNotificationPreferences(): Promise<NotificationPreferenceResponse> {
    return this.request<NotificationPreferenceResponse>(
      ANIXART_ENDPOINTS.notificationPreferenceMy,
      {
        method: 'GET'
      }
    )
  }

  toggleNotificationPreference(key: NotificationPrefKey): Promise<AnixartResponse> {
    const endpointByKey: Record<NotificationPrefKey, string> = {
      episode: ANIXART_ENDPOINTS.notificationEpisodeEdit,
      firstEpisode: ANIXART_ENDPOINTS.notificationFirstEpisodeEdit,
      relatedRelease: ANIXART_ENDPOINTS.notificationRelatedReleaseEdit,
      comment: ANIXART_ENDPOINTS.notificationCommentEdit,
      article: ANIXART_ENDPOINTS.notificationArticleEdit,
      myArticleComment: ANIXART_ENDPOINTS.notificationMyArticleCommentEdit,
      myCollectionComment: ANIXART_ENDPOINTS.notificationMyCollectionCommentEdit,
      reportProcess: ANIXART_ENDPOINTS.notificationReportProcessEdit
    }
    return this.request<AnixartResponse>(endpointByKey[key], {
      method: 'GET'
    })
  }

  editMyStatus(status: string): Promise<ProfilePreferenceResponse> {
    return this.request<ProfilePreferenceResponse>(ANIXART_ENDPOINTS.profileStatusEdit, {
      method: 'POST',
      body: { status }
    })
  }

  getMySocials(): Promise<ProfileSocialResponse> {
    return this.request<ProfileSocialResponse>(ANIXART_ENDPOINTS.profileSocialMy, {
      method: 'GET'
    })
  }

  getProfileSocials(profileId: number): Promise<ProfileSocialResponse> {
    return this.request<ProfileSocialResponse>(
      ANIXART_ENDPOINTS.profileSocialByProfile(profileId),
      {
        method: 'GET'
      }
    )
  }

  editMySocials(payload: ProfileSocialEditPayload): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileSocialEdit, {
      method: 'POST',
      body: {
        tgPage: payload.tgPage,
        instPage: payload.instPage,
        ttPage: payload.ttPage,
        discordPage: payload.discordPage
      }
    })
  }

  editMyPrivacy(field: PrivacyField, permission: PrivacyLevel): Promise<AnixartResponse> {
    const endpointMap: Record<PrivacyField, string> = {
      stats: ANIXART_ENDPOINTS.profilePrivacyStatsEdit,
      counts: ANIXART_ENDPOINTS.profilePrivacyCountsEdit,
      social: ANIXART_ENDPOINTS.profilePrivacySocialEdit,
      friendRequests: ANIXART_ENDPOINTS.profilePrivacyFriendRequestsEdit
    }
    return this.request<AnixartResponse>(endpointMap[field], {
      method: 'POST',
      body: { permission }
    })
  }

  getBlocklist(page: number): Promise<AnixartPageableResponse<ProfileDetails>> {
    return this.request<AnixartPageableResponse<ProfileDetails>>(
      ANIXART_ENDPOINTS.profileBlocklist(page),
      {
        method: 'GET'
      }
    )
  }

  addToBlocklist(profileId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileBlocklistAdd(profileId), {
      method: 'GET'
    })
  }

  removeFromBlocklist(profileId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileBlocklistRemove(profileId), {
      method: 'GET'
    })
  }

  getChangeLoginInfo(): Promise<ChangeLoginInfoResponse> {
    return this.request<ChangeLoginInfoResponse>(ANIXART_ENDPOINTS.profileLoginInfo, {
      method: 'POST'
    })
  }

  changeLogin(login: string): Promise<ChangeLoginResponse> {
    return this.request<ChangeLoginResponse>(ANIXART_ENDPOINTS.profileLoginChange, {
      method: 'POST',
      query: { login }
    })
  }

  changePassword(currentPassword: string, newPassword: string): Promise<ChangePasswordResponse> {
    return this.request<ChangePasswordResponse>(ANIXART_ENDPOINTS.profilePasswordChange, {
      method: 'POST',
      formBody: {
        current: currentPassword,
        new: newPassword
      }
    })
  }

  uploadAvatar(
    bytes: Uint8Array,
    fileName: string,
    mimeType: string
  ): Promise<ProfilePreferenceResponse> {
    const formData = new FormData()
    const copy = new Uint8Array(bytes.byteLength)
    copy.set(bytes)
    const blob = new Blob([copy], { type: mimeType })
    formData.append('file', blob, fileName)
    formData.append('name', fileName)
    return this.request<ProfilePreferenceResponse>(ANIXART_ENDPOINTS.profileAvatarEdit, {
      method: 'POST',
      multipartBody: formData,
      timeoutMs: 30000
    })
  }

  deleteAvatar(): Promise<ProfilePreferenceResponse> {
    return this.request<ProfilePreferenceResponse>(ANIXART_ENDPOINTS.profileAvatarDelete, {
      method: 'GET'
    })
  }

  getProfileBlog(profileId: number): Promise<ProfileBlogResponse> {
    return this.request<ProfileBlogResponse>(ANIXART_ENDPOINTS.profileBlog(profileId), {
      method: 'GET'
    })
  }

  getChannelArticles(
    channelId: number,
    page: number
  ): Promise<AnixartPageableResponse<ProfileBlogArticle>> {
    return this.request<AnixartPageableResponse<ProfileBlogArticle>>(
      ANIXART_ENDPOINTS.channelArticles(channelId, page),
      {
        method: 'POST',
        body: {}
      }
    )
  }

  getProfileList(
    status: BookmarkListStatus,
    page: number,
    sort: BookmarkSort = 1
  ): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.profileListMy(status, page),
      {
        method: 'GET',
        query: { sort }
      }
    )
  }

  addToProfileList(status: BookmarkListStatus, releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileListAdd(status, releaseId), {
      method: 'GET'
    })
  }

  removeFromProfileList(status: BookmarkListStatus, releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.profileListDelete(status, releaseId), {
      method: 'GET'
    })
  }

  getFavorites(page: number, sort: BookmarkSort = 1): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(ANIXART_ENDPOINTS.favoriteAll(page), {
      method: 'GET',
      query: { sort }
    })
  }

  addFavorite(releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.favoriteAdd(releaseId), {
      method: 'GET'
    })
  }

  removeFavorite(releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.favoriteDelete(releaseId), {
      method: 'GET'
    })
  }

  getHistory(page: number): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(ANIXART_ENDPOINTS.historyAll(page), {
      method: 'GET'
    })
  }

  addHistory(releaseId: number, sourceId: number, position: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(
      ANIXART_ENDPOINTS.historyAdd(releaseId, sourceId, position),
      {
        method: 'GET'
      }
    )
  }

  removeHistory(releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.historyDelete(releaseId), {
      method: 'GET'
    })
  }

  getFavoriteCollections(page: number): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.favoriteCollections(page),
      {
        method: 'GET'
      }
    )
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

  getDiscoverHub(): Promise<DiscoverHubResponse> {
    return this.request<DiscoverHubResponse>(ANIXART_ENDPOINTS.discoverHub, {
      method: 'GET',
      query: {
        recommendations_previous_page: -1,
        collections_previous_page: -1
      }
    })
  }

  getDiscoverWatching(page: number): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.discoverWatching(page),
      {
        method: 'POST',
        body: {}
      }
    )
  }

  getDiscoverRecommendations(
    page: number,
    previousPage = -1
  ): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.discoverRecommendations(page),
      {
        method: 'POST',
        query: { previous_page: previousPage },
        body: {}
      }
    )
  }

  getSchedule(): Promise<ScheduleResponse> {
    return this.request<ScheduleResponse>(ANIXART_ENDPOINTS.schedule, {
      method: 'GET'
    })
  }

  getRandomRelease(): Promise<ReleaseDetailsResponse> {
    return this.request<ReleaseDetailsResponse>(ANIXART_ENDPOINTS.releaseRandom, {
      method: 'GET'
    })
  }

  getCollectionHub(): Promise<CollectionHubResponse> {
    return this.request<CollectionHubResponse>(ANIXART_ENDPOINTS.collectionHub, {
      method: 'GET'
    })
  }

  getCollections(
    page: number,
    sort: CollectionSort = 3,
    previousPage = -1
  ): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.collectionsAll(page),
      {
        method: 'GET',
        query: {
          sort,
          previous_page: previousPage,
          where: 1
        }
      }
    )
  }

  searchCollections(
    page: number,
    query: string,
    searchBy = 0
  ): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.searchCollections(page),
      {
        method: 'POST',
        body: { query, searchBy }
      }
    )
  }

  getCollectionDetails(id: number): Promise<CollectionDetailsResponse> {
    return this.request<CollectionDetailsResponse>(ANIXART_ENDPOINTS.collectionDetails(id), {
      method: 'GET'
    })
  }

  getCollectionReleases(id: number, page: number): Promise<AnixartPageableResponse<Release>> {
    return this.request<AnixartPageableResponse<Release>>(
      ANIXART_ENDPOINTS.collectionReleases(id, page),
      {
        method: 'GET'
      }
    )
  }

  addFavoriteCollection(id: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.collectionFavoriteAdd(id), {
      method: 'GET'
    })
  }

  removeFavoriteCollection(id: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.collectionFavoriteDelete(id), {
      method: 'GET'
    })
  }

  createCollection(payload: CreateCollectionPayload): Promise<CreateCollectionResponse> {
    return this.request<CreateCollectionResponse>(ANIXART_ENDPOINTS.collectionMyCreate, {
      method: 'POST',
      body: {
        title: payload.title,
        description: payload.description,
        is_private: payload.is_private,
        releases: payload.releases ?? []
      }
    })
  }

  getReleaseCollections(
    releaseId: number,
    page: number,
    sort = 1
  ): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.collectionAllForRelease(releaseId, page),
      {
        method: 'GET',
        query: { sort }
      }
    )
  }

  getMyCollectionsForRelease(
    releaseId: number,
    page: number
  ): Promise<AnixartPageableResponse<CollectionItem>> {
    return this.request<AnixartPageableResponse<CollectionItem>>(
      ANIXART_ENDPOINTS.collectionMyForRelease(releaseId, page),
      {
        method: 'GET'
      }
    )
  }

  addReleaseToMyCollection(
    collectionId: number,
    releaseId: number
  ): Promise<CollectionReleaseActionResponse> {
    return this.request<CollectionReleaseActionResponse>(
      ANIXART_ENDPOINTS.collectionMyReleaseAdd(collectionId),
      {
        method: 'GET',
        query: { release_id: releaseId }
      }
    )
  }

  removeReleaseFromMyCollection(
    collectionId: number,
    releaseId: number
  ): Promise<CollectionReleaseActionResponse> {
    return this.request<CollectionReleaseActionResponse>(
      ANIXART_ENDPOINTS.collectionMyReleaseRemove(collectionId),
      {
        method: 'GET',
        query: { release_id: releaseId }
      }
    )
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

  setReleaseVote(releaseId: number, vote: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.releaseVoteAdd(releaseId, vote), {
      method: 'GET'
    })
  }

  deleteReleaseVote(releaseId: number): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(ANIXART_ENDPOINTS.releaseVoteDelete(releaseId), {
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

  addReleaseComment(
    releaseId: number,
    payload: ReleaseCommentAddPayload
  ): Promise<ReleaseCommentAddResponse> {
    return this.request<ReleaseCommentAddResponse>(ANIXART_ENDPOINTS.releaseCommentAdd(releaseId), {
      method: 'POST',
      body: {
        message: payload.message,
        parentCommentId: payload.parentCommentId ?? null,
        replyToProfileId: payload.replyToProfileId ?? null,
        spoiler: Boolean(payload.spoiler)
      }
    })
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

  markEpisodeWatched(
    releaseId: number,
    sourceId: number,
    position: number
  ): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(
      ANIXART_ENDPOINTS.episodeWatch(releaseId, sourceId, position),
      {
        method: 'POST'
      }
    )
  }

  markEpisodeUnwatched(
    releaseId: number,
    sourceId: number,
    position: number
  ): Promise<AnixartResponse> {
    return this.request<AnixartResponse>(
      ANIXART_ENDPOINTS.episodeUnwatch(releaseId, sourceId, position),
      {
        method: 'POST'
      }
    )
  }
}

export const anixartClient = new AnixartClient()
