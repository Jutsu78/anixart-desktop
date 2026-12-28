import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type { AuthSessionState } from '@shared/types/auth'
import { unwrapIpcResult } from './useCatalog'

export const AUTH_SESSION_QUERY_KEY = ['auth', 'session'] as const

export function useAuthSession(): UseQueryResult<AuthSessionState, Error> {
  return useQuery({
    queryKey: AUTH_SESSION_QUERY_KEY,
    staleTime: 5 * 60_000,
    queryFn: async () => unwrapIpcResult(await window.anixart.getSession())
  })
}

interface SignInArgs {
  login: string
  password: string
}

export function useSignIn(): UseMutationResult<AuthSessionState, Error, SignInArgs> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ login, password }: SignInArgs) =>
      unwrapIpcResult(await window.anixart.signIn(login, password)),
    onSuccess: async (session) => {
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, session)
      await queryClient.invalidateQueries()
    }
  })
}

interface SignInWithTokenArgs {
  token: string
  profileId?: number
}

export function useSignInWithToken(): UseMutationResult<
  AuthSessionState,
  Error,
  SignInWithTokenArgs
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ token, profileId }: SignInWithTokenArgs) =>
      unwrapIpcResult(await window.anixart.signInWithToken(token, profileId)),
    onSuccess: async (session) => {
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, session)
      await queryClient.invalidateQueries()
    }
  })
}

export function useSignOut(): UseMutationResult<AuthSessionState, Error, void> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => unwrapIpcResult(await window.anixart.signOut()),
    onSuccess: async (session) => {
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, session)
      await queryClient.invalidateQueries()
    }
  })
}
