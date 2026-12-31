import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import type {
  AuthCodeStepResult,
  AuthResendResult,
  AuthSessionState,
  ResendRestorePasswordPayload,
  ResendSignUpPayload,
  RestorePasswordPayload,
  SignUpPayload,
  VerifyRestorePasswordPayload,
  VerifySignUpPayload
} from '@shared/types/auth'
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

export function useSignUp(): UseMutationResult<AuthCodeStepResult, Error, SignUpPayload> {
  return useMutation({
    mutationFn: async (payload: SignUpPayload) =>
      unwrapIpcResult(await window.anixart.signUp(payload))
  })
}

export function useVerifySignUp(): UseMutationResult<AuthSessionState, Error, VerifySignUpPayload> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: VerifySignUpPayload) =>
      unwrapIpcResult(await window.anixart.verifySignUp(payload)),
    onSuccess: async (session) => {
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, session)
      await queryClient.invalidateQueries()
    }
  })
}

export function useResendSignUpCode(): UseMutationResult<
  AuthResendResult,
  Error,
  ResendSignUpPayload
> {
  return useMutation({
    mutationFn: async (payload: ResendSignUpPayload) =>
      unwrapIpcResult(await window.anixart.resendSignUpCode(payload))
  })
}

export function useRestorePassword(): UseMutationResult<
  AuthCodeStepResult,
  Error,
  RestorePasswordPayload
> {
  return useMutation({
    mutationFn: async (payload: RestorePasswordPayload) =>
      unwrapIpcResult(await window.anixart.restorePassword(payload))
  })
}

export function useVerifyRestorePassword(): UseMutationResult<
  AuthSessionState,
  Error,
  VerifyRestorePasswordPayload
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: VerifyRestorePasswordPayload) =>
      unwrapIpcResult(await window.anixart.verifyRestorePassword(payload)),
    onSuccess: async (session) => {
      queryClient.setQueryData(AUTH_SESSION_QUERY_KEY, session)
      await queryClient.invalidateQueries()
    }
  })
}

export function useResendRestoreCode(): UseMutationResult<
  AuthResendResult,
  Error,
  ResendRestorePasswordPayload
> {
  return useMutation({
    mutationFn: async (payload: ResendRestorePasswordPayload) =>
      unwrapIpcResult(await window.anixart.resendRestoreCode(payload))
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
