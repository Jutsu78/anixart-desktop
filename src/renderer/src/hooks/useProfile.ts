import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type { AnixartPageableResponse, AnixartResponse } from '@shared/types/api'
import type { CollectionItem } from '@shared/types/auth'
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
import type { Release, ReleaseComment, ReleaseVideo } from '@shared/types/release'
import { AUTH_SESSION_QUERY_KEY } from './useAuth'
import { unwrapIpcResult } from './useCatalog'

const PAGE_SIZE = 25

function getNextPage<T>(
  lastPage: AnixartPageableResponse<T>,
  allPages: AnixartPageableResponse<T>[]
): number | undefined {
  if (lastPage.total_page_count > 0) {
    return lastPage.current_page + 1 < lastPage.total_page_count
      ? lastPage.current_page + 1
      : undefined
  }
  if (lastPage.content.length >= PAGE_SIZE) {
    return allPages.length
  }
  return undefined
}

export function useProfileDetails(
  profileId: number | null,
  enabled = true
): UseQueryResult<ProfileResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'details', profileId],
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getProfile(profileId as number))
  })
}

export function useProfileLoginHistory(
  profileId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<
  InfiniteData<AnixartPageableResponse<ProfileLoginHistoryItem>, number>,
  Error
> {
  return useInfiniteQuery({
    queryKey: ['profile', 'loginHistory', profileId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileLoginHistory(profileId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfileFriends(
  profileId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<ProfileDetails>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'friends', profileId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileFriends(profileId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfileVotes(
  profileId: number | null,
  sort: number,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<Release>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'votes', profileId, sort],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileVotes(profileId as number, pageParam, sort)),
    getNextPageParam: getNextPage
  })
}

export function useProfileCollections(
  profileId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<CollectionItem>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'collections', profileId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileCollections(profileId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfileComments(
  profileId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<ReleaseComment>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'comments', profileId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileComments(profileId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfileVideos(
  profileId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<ReleaseVideo>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'videos', profileId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileVideos(profileId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfileBadges(
  profileId: number | null,
  enabled: boolean
): UseQueryResult<ProfileBadgeSectionsResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'badges', profileId],
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getProfileBadges(profileId as number))
  })
}

export function useProfileBadgeCategory(
  profileId: number | null,
  categoryId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<ProfileBadgeCategoryPageResponse, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'badgeCategory', profileId, categoryId],
    initialPageParam: 0,
    enabled: enabled && profileId !== null && profileId > 0 && categoryId !== null,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(
        await window.anixart.getProfileBadgeCategory(
          profileId as number,
          categoryId as number,
          pageParam
        )
      ),
    getNextPageParam: getNextPage
  })
}

export function useProfileBlog(
  profileId: number | null,
  enabled: boolean
): UseQueryResult<ProfileBlogResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'blog', profileId],
    enabled: enabled && profileId !== null && profileId > 0,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => unwrapIpcResult(await window.anixart.getProfileBlog(profileId as number))
  })
}

export function useProfileBlogArticles(
  channelId: number | null,
  enabled: boolean
): UseInfiniteQueryResult<
  InfiniteData<AnixartPageableResponse<ProfileBlogArticle>, number>,
  Error
> {
  return useInfiniteQuery({
    queryKey: ['profile', 'blogArticles', channelId],
    initialPageParam: 0,
    enabled: enabled && channelId !== null && channelId > 0,
    staleTime: 60_000,
    retry: false,
    queryFn: async ({ pageParam }) =>
      unwrapIpcResult(await window.anixart.getProfileBlogArticles(channelId as number, pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useProfilePreferences(
  enabled: boolean
): UseQueryResult<ProfilePreferenceResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'preferences'],
    enabled,
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getProfilePreferences())
  })
}

export function useProfileSocials(
  profileId: number | undefined,
  enabled: boolean
): UseQueryResult<ProfileSocialResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'socials', profileId ?? 'my'],
    enabled,
    staleTime: 30_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getProfileSocials(profileId))
  })
}

export function useBlocklist(
  enabled: boolean
): UseInfiniteQueryResult<InfiniteData<AnixartPageableResponse<ProfileDetails>, number>, Error> {
  return useInfiniteQuery({
    queryKey: ['profile', 'blocklist'],
    initialPageParam: 0,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ pageParam }) => unwrapIpcResult(await window.anixart.getBlocklist(pageParam)),
    getNextPageParam: getNextPage
  })
}

export function useChangeLoginInfo(
  enabled: boolean
): UseQueryResult<ChangeLoginInfoResponse, Error> {
  return useQuery({
    queryKey: ['profile', 'loginInfo'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getChangeLoginInfo())
  })
}

export function useSelectProfileBadge(): UseMutationResult<
  ProfileBadgeEditResponse,
  Error,
  number
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (badgeId: number) =>
      unwrapIpcResult(await window.anixart.selectProfileBadge(badgeId)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

export function useRemoveProfileBadge(): UseMutationResult<AnixartResponse, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.removeProfileBadge()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

export function useEditProfileStatus(): UseMutationResult<
  ProfilePreferenceResponse,
  Error,
  string
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (status: string) =>
      unwrapIpcResult(await window.anixart.editProfileStatus(status)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

export function useEditProfileSocials(): UseMutationResult<
  AnixartResponse,
  Error,
  ProfileSocialEditPayload
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: ProfileSocialEditPayload) =>
      unwrapIpcResult(await window.anixart.editProfileSocials(payload)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile', 'socials'] }),
        queryClient.invalidateQueries({ queryKey: ['profile', 'details'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

interface EditPrivacyArgs {
  field: PrivacyField
  permission: PrivacyLevel
}

export function useEditProfilePrivacy(): UseMutationResult<
  AnixartResponse,
  Error,
  EditPrivacyArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ field, permission }: EditPrivacyArgs) =>
      unwrapIpcResult(await window.anixart.editProfilePrivacy(field, permission)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile', 'preferences'] })
    }
  })
}

export function useRemoveFromBlocklist(): UseMutationResult<AnixartResponse, Error, number> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (profileId: number) =>
      unwrapIpcResult(await window.anixart.removeFromBlocklist(profileId)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile', 'blocklist'] })
    }
  })
}

export function useChangeLogin(): UseMutationResult<ChangeLoginResponse, Error, string> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (newLogin: string) =>
      unwrapIpcResult(await window.anixart.changeLogin(newLogin)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}

interface ChangePasswordArgs {
  currentPassword: string
  newPassword: string
}

export function useChangePassword(): UseMutationResult<
  ChangePasswordResponse,
  Error,
  ChangePasswordArgs
> {
  return useMutation({
    mutationFn: async ({ currentPassword, newPassword }: ChangePasswordArgs) =>
      unwrapIpcResult(await window.anixart.changePassword(currentPassword, newPassword))
  })
}

export function usePickAndUploadAvatar(): UseMutationResult<
  ProfilePreferenceResponse | null,
  Error,
  void
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.pickAndUploadAvatar()),
    onSuccess: async (data) => {
      if (data) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['profile'] }),
          queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
        ])
      }
    }
  })
}

export function useDeleteAvatar(): UseMutationResult<ProfilePreferenceResponse, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.deleteAvatar()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profile'] }),
        queryClient.invalidateQueries({ queryKey: AUTH_SESSION_QUERY_KEY })
      ])
    }
  })
}
