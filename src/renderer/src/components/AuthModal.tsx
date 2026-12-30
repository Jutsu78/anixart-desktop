import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  X
} from 'lucide-react'
import type { AppIconId } from '@shared/types/settings'
import { useSignIn, useSignInWithToken } from '../hooks/useAuth'
import { MODAL_BACKDROP_TRANSITION, MODAL_CONTENT_TRANSITION } from '../utils/motion'
import { AppLogo } from './AppLogo'

interface AuthModalProps {
  open: boolean
  appIcon?: AppIconId
  onClose: () => void
}

function AuthModalContent({
  appIcon = 'default',
  onClose
}: {
  appIcon?: AppIconId
  onClose: () => void
}): React.JSX.Element {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showTokenLogin, setShowTokenLogin] = useState(false)
  const [tokenInput, setTokenInput] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [profileIdInput, setProfileIdInput] = useState('')

  const signIn = useSignIn()
  const signInWithToken = useSignInWithToken()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const isBusy = signIn.isPending || signInWithToken.isPending
  const errorMessage = signIn.error?.message || signInWithToken.error?.message || null

  const handleSubmitCredentials = (event: React.FormEvent): void => {
    event.preventDefault()
    if (!login.trim() || !password || isBusy) {
      return
    }
    signIn.mutate(
      { login: login.trim(), password },
      {
        onSuccess: () => {
          onClose()
        }
      }
    )
  }

  const handleSubmitToken = (event: React.FormEvent): void => {
    event.preventDefault()
    if (!tokenInput.trim() || isBusy) {
      return
    }
    const parsedId = profileIdInput.trim() ? Number.parseInt(profileIdInput.trim(), 10) : undefined
    signInWithToken.mutate(
      {
        token: tokenInput.trim(),
        profileId: parsedId && Number.isFinite(parsedId) && parsedId > 0 ? parsedId : undefined
      },
      {
        onSuccess: () => {
          onClose()
        }
      }
    )
  }

  return (
    <motion.div
      key="auth-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        key="auth-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={MODAL_CONTENT_TRANSITION}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.1] bg-[#141417] p-7 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно входа"
          className="absolute top-5 right-5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <AppLogo iconId={appIcon} size={56} />
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">С возвращением</h2>
          <p className="mt-1 text-sm text-zinc-400">Войдите, чтобы продолжить</p>
        </div>

        {errorMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmitCredentials} className="mt-6 space-y-3.5">
          <div>
            <input
              type="text"
              value={login}
              onChange={(event) => setLogin(event.target.value)}
              placeholder="Почта или никнейм"
              autoComplete="username"
              autoFocus
              disabled={isBusy}
              className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
            />
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Пароль"
              autoComplete="current-password"
              disabled={isBusy}
              className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] py-3 pr-11 pl-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              className="absolute top-1/2 right-3.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-200"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={isBusy || !login.trim() || !password}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {signIn.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Вход...
              </>
            ) : (
              'Войти'
            )}
          </button>
        </form>

        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => setShowTokenLogin((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
          >
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5" />
              Вход по токену (резервный)
            </span>
            {showTokenLogin ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showTokenLogin && (
            <form onSubmit={handleSubmitToken} className="mt-3 space-y-2.5">
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(event) => setTokenInput(event.target.value)}
                  placeholder="Токен сессии Anixart"
                  disabled={isBusy}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#18181B] py-2.5 pr-10 pl-3.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? 'Скрыть токен' : 'Показать токен'}
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 hover:text-zinc-200"
                >
                  {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>

              <input
                type="number"
                min={1}
                value={profileIdInput}
                onChange={(event) => setProfileIdInput(event.target.value)}
                placeholder="ID профиля (необязательно)"
                disabled={isBusy}
                className="w-full rounded-xl border border-white/[0.08] bg-[#18181B] px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#4A4259]"
              />

              <button
                type="submit"
                disabled={isBusy || !tokenInput.trim()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-100 transition-colors hover:bg-[#222226] disabled:opacity-50"
              >
                {signInWithToken.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Проверка токена...
                  </>
                ) : (
                  'Войти по токену'
                )}
              </button>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full cursor-pointer rounded-full py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-200"
        >
          Пропустить
        </button>
      </motion.div>
    </motion.div>
  )
}

export function AuthModal({ open, appIcon, onClose }: AuthModalProps): React.JSX.Element {
  return (
    <AnimatePresence>
      {open && <AuthModalContent appIcon={appIcon} onClose={onClose} />}
    </AnimatePresence>
  )
}
