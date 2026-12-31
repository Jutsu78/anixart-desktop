import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RotateCw,
  X
} from 'lucide-react'
import type { AppIconId } from '@shared/types/settings'
import {
  useResendRestoreCode,
  useResendSignUpCode,
  useRestorePassword,
  useSignIn,
  useSignInWithToken,
  useSignUp,
  useVerifyRestorePassword,
  useVerifySignUp
} from '../hooks/useAuth'
import {
  EASE_OUT_EXPO,
  MODAL_BACKDROP_TRANSITION,
  MODAL_CONTENT_TRANSITION,
  PILL_SPRING
} from '../utils/motion'
import { AppLogo } from './AppLogo'

interface AuthModalProps {
  open: boolean
  appIcon?: AppIconId
  onClose: () => void
}

type AuthView = 'signin' | 'signup' | 'signup-verify' | 'restore-request' | 'restore-verify'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const LOGIN_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/

function AuthModalContent({
  appIcon = 'default',
  onClose
}: {
  appIcon?: AppIconId
  onClose: () => void
}): React.JSX.Element {
  const [view, setView] = useState<AuthView>('signin')
  const [formError, setFormError] = useState<string | null>(null)
  const [infoNotice, setInfoNotice] = useState<string | null>(null)

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showTokenLogin, setShowTokenLogin] = useState(false)
  const [tokenInput, setTokenInput] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [profileIdInput, setProfileIdInput] = useState('')

  const [regLogin, setRegLogin] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirmPassword, setRegConfirmPassword] = useState('')
  const [showRegPassword, setShowRegPassword] = useState(false)
  const [regHash, setRegHash] = useState('')
  const [regCode, setRegCode] = useState('')
  const [regCodeLength, setRegCodeLength] = useState(5)

  const [restoreData, setRestoreData] = useState('')
  const [restoreHash, setRestoreHash] = useState('')
  const [restoreCode, setRestoreCode] = useState('')
  const [restoreCodeLength, setRestoreCodeLength] = useState(5)
  const [restorePassword, setRestorePassword] = useState('')
  const [restoreConfirmPassword, setRestoreConfirmPassword] = useState('')
  const [showRestorePassword, setShowRestorePassword] = useState(false)

  const [resendAvailableAt, setResendAvailableAt] = useState(0)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const shouldReduceMotion = useReducedMotion()

  const signIn = useSignIn()
  const signInWithToken = useSignInWithToken()
  const signUp = useSignUp()
  const verifySignUp = useVerifySignUp()
  const resendSignUpCode = useResendSignUpCode()
  const restorePasswordMutation = useRestorePassword()
  const verifyRestorePassword = useVerifyRestorePassword()
  const resendRestoreCode = useResendRestoreCode()

  const resendCooldownSec = Math.max(0, Math.ceil((resendAvailableAt - nowMs) / 1000))

  useEffect(() => {
    if (resendCooldownSec <= 0) {
      return
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldownSec])

  const isBusy =
    signIn.isPending ||
    signInWithToken.isPending ||
    signUp.isPending ||
    verifySignUp.isPending ||
    resendSignUpCode.isPending ||
    restorePasswordMutation.isPending ||
    verifyRestorePassword.isPending ||
    resendRestoreCode.isPending

  const switchView = (nextView: AuthView): void => {
    setFormError(null)
    setInfoNotice(null)
    setView(nextView)
  }

  const startResendCooldown = (seconds: number): void => {
    const now = Date.now()
    setNowMs(now)
    setResendAvailableAt(now + Math.max(15, seconds) * 1000)
  }

  const handleSubmitSignIn = (event: React.FormEvent): void => {
    event.preventDefault()
    if (!login.trim() || !password || isBusy) {
      return
    }
    setFormError(null)
    setInfoNotice(null)
    signIn.mutate(
      { login: login.trim(), password },
      {
        onSuccess: () => onClose(),
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleSubmitToken = (event: React.FormEvent): void => {
    event.preventDefault()
    if (!tokenInput.trim() || isBusy) {
      return
    }
    setFormError(null)
    setInfoNotice(null)
    const parsedId = profileIdInput.trim() ? Number.parseInt(profileIdInput.trim(), 10) : undefined
    signInWithToken.mutate(
      {
        token: tokenInput.trim(),
        profileId: parsedId && Number.isFinite(parsedId) && parsedId > 0 ? parsedId : undefined
      },
      {
        onSuccess: () => onClose(),
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleSubmitSignUp = (event: React.FormEvent): void => {
    event.preventDefault()
    if (isBusy) {
      return
    }
    const cleanLogin = regLogin.trim()
    const cleanEmail = regEmail.trim()

    if (!LOGIN_PATTERN.test(cleanLogin)) {
      setFormError('Логин должен содержать от 3 до 32 символов (латиница, цифры, _, -, .)')
      return
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setFormError('Введите корректный адрес электронной почты')
      return
    }
    if (regPassword.length < 6) {
      setFormError('Пароль должен содержать минимум 6 символов')
      return
    }
    if (regPassword !== regConfirmPassword) {
      setFormError('Пароли не совпадают')
      return
    }

    setFormError(null)
    setInfoNotice(null)
    signUp.mutate(
      { login: cleanLogin, email: cleanEmail, password: regPassword },
      {
        onSuccess: (res) => {
          setRegHash(res.hash)
          setRegCode('')
          setRegCodeLength(res.codeLength)
          startResendCooldown(res.resendCooldownSec)
          switchView('signup-verify')
        },
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleSubmitVerifySignUp = (event: React.FormEvent): void => {
    event.preventDefault()
    const cleanCode = regCode.trim()
    if (!cleanCode || isBusy) {
      return
    }
    setFormError(null)
    setInfoNotice(null)
    verifySignUp.mutate(
      {
        login: regLogin.trim(),
        email: regEmail.trim(),
        password: regPassword,
        hash: regHash,
        code: cleanCode
      },
      {
        onSuccess: () => onClose(),
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleResendSignUp = (): void => {
    if (isBusy || resendCooldownSec > 0) {
      return
    }
    setFormError(null)
    setInfoNotice(null)
    resendSignUpCode.mutate(
      {
        login: regLogin.trim(),
        email: regEmail.trim(),
        password: regPassword,
        hash: regHash
      },
      {
        onSuccess: (res) => {
          setRegCodeLength(res.codeLength)
          startResendCooldown(res.resendCooldownSec)
          setInfoNotice('Новый код подтверждения отправлен на почту')
        },
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleSubmitRestoreRequest = (event: React.FormEvent): void => {
    event.preventDefault()
    const cleanData = restoreData.trim()
    if (!cleanData || isBusy) {
      setFormError('Введите логин или электронную почту')
      return
    }
    setFormError(null)
    setInfoNotice(null)
    restorePasswordMutation.mutate(
      { data: cleanData },
      {
        onSuccess: (res) => {
          setRestoreHash(res.hash)
          setRestoreCode('')
          setRestoreCodeLength(res.codeLength)
          setRestorePassword('')
          setRestoreConfirmPassword('')
          startResendCooldown(res.resendCooldownSec)
          switchView('restore-verify')
        },
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleSubmitVerifyRestore = (event: React.FormEvent): void => {
    event.preventDefault()
    if (isBusy) {
      return
    }
    const cleanCode = restoreCode.trim()
    if (!cleanCode) {
      setFormError('Введите код подтверждения из письма')
      return
    }
    if (restorePassword.length < 6) {
      setFormError('Новый пароль должен содержать минимум 6 символов')
      return
    }
    if (restorePassword !== restoreConfirmPassword) {
      setFormError('Новые пароли не совпадают')
      return
    }

    setFormError(null)
    setInfoNotice(null)
    verifyRestorePassword.mutate(
      {
        data: restoreData.trim(),
        password: restorePassword,
        hash: restoreHash,
        code: cleanCode
      },
      {
        onSuccess: () => onClose(),
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const handleResendRestore = (): void => {
    if (isBusy || resendCooldownSec > 0) {
      return
    }
    setFormError(null)
    setInfoNotice(null)
    resendRestoreCode.mutate(
      {
        data: restoreData.trim(),
        password: restorePassword,
        hash: restoreHash
      },
      {
        onSuccess: (res) => {
          setRestoreCodeLength(res.codeLength)
          startResendCooldown(res.resendCooldownSec)
          setInfoNotice('Новый код восстановления отправлен на почту')
        },
        onError: (err) => setFormError(err.message)
      }
    )
  }

  const showTopTabs = view === 'signin' || view === 'signup'

  const headerTitle =
    view === 'signin'
      ? 'С возвращением'
      : view === 'signup'
        ? 'Создать аккаунт'
        : view === 'signup-verify'
          ? 'Подтверждение почты'
          : view === 'restore-request'
            ? 'Восстановление пароля'
            : 'Новый пароль'

  const headerSubtitle =
    view === 'signin'
      ? 'Войдите, чтобы продолжить'
      : view === 'signup'
        ? 'Заполните данные для регистрации'
        : view === 'signup-verify'
          ? 'Введите код подтверждения из письма'
          : view === 'restore-request'
            ? 'Укажите почту или никнейм аккаунта'
            : 'Введите код из письма и задайте новый пароль'

  const handleBackNavigation = (): void => {
    if (view === 'signup-verify') {
      switchView('signup')
      return
    }
    if (view === 'restore-verify') {
      switchView('restore-request')
      return
    }
    switchView('signin')
  }

  return (
    <motion.div
      key="auth-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={MODAL_BACKDROP_TRANSITION}
      className="fixed inset-x-0 top-[var(--anix-titlebar-height)] bottom-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-xs"
    >
      <motion.div
        key="auth-modal-card"
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={MODAL_CONTENT_TRANSITION}
        className="relative my-auto flex max-h-[calc(100vh-var(--anix-titlebar-height)-2rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#141417] shadow-2xl"
      >
        <div className="overflow-y-auto p-7">
          {!showTopTabs && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleBackNavigation}
              aria-label="Назад"
              className="absolute top-5 left-5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Закрыть окно входа"
            className="absolute top-5 right-5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-[#222226] hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <AppLogo iconId={appIcon} size={52} />
            <h2 className="mt-3.5 text-2xl font-bold tracking-tight text-white">{headerTitle}</h2>
            <p className="mt-1 text-sm text-zinc-400">{headerSubtitle}</p>
          </div>

          {showTopTabs && (
            <div className="mt-5 grid grid-cols-2 rounded-full border border-white/[0.08] bg-[#18181B] p-1">
              {(
                [
                  { id: 'signin' as const, label: 'Вход' },
                  { id: 'signup' as const, label: 'Регистрация' }
                ] as const
              ).map((tab) => {
                const isActive = view === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={isBusy}
                    data-dark-surface={isActive ? 'true' : undefined}
                    onClick={() => switchView(tab.id)}
                    className={`relative cursor-pointer rounded-full py-2 text-xs font-semibold transition-colors ${
                      isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="auth-mode-pill"
                        transition={PILL_SPRING}
                        className="pointer-events-none absolute inset-0 rounded-full bg-[#4A4259]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {formError && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{formError}</span>
            </div>
          )}

          {infoNotice && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{infoNotice}</span>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {view === 'signin' && (
              <motion.div
                key="auth-view-signin"
                initial={shouldReduceMotion ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              >
                <form onSubmit={handleSubmitSignIn} className="mt-5 space-y-3.5">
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

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRestoreData(login.trim())
                        switchView('restore-request')
                      }}
                      className="cursor-pointer text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
                    >
                      Забыли пароль?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isBusy || !login.trim() || !password}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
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
                          {showToken ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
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
              </motion.div>
            )}

            {view === 'signup' && (
              <motion.form
                key="auth-view-signup"
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: 12 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                onSubmit={handleSubmitSignUp}
                className="mt-5 space-y-3"
              >
                <input
                  type="text"
                  value={regLogin}
                  onChange={(event) => setRegLogin(event.target.value)}
                  placeholder="Логин"
                  autoComplete="username"
                  autoFocus
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <input
                  type="email"
                  value={regEmail}
                  onChange={(event) => setRegEmail(event.target.value)}
                  placeholder="Email"
                  autoComplete="email"
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(event) => setRegPassword(event.target.value)}
                    placeholder="Пароль (минимум 6 символов)"
                    autoComplete="new-password"
                    disabled={isBusy}
                    className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] py-3 pr-11 pl-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute top-1/2 right-3.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-200"
                  >
                    {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <input
                  type={showRegPassword ? 'text' : 'password'}
                  value={regConfirmPassword}
                  onChange={(event) => setRegConfirmPassword(event.target.value)}
                  placeholder="Повторите пароль"
                  autoComplete="new-password"
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={
                    isBusy ||
                    !regLogin.trim() ||
                    !regEmail.trim() ||
                    !regPassword ||
                    !regConfirmPassword
                  }
                  className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {signUp.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Отправка кода...
                    </>
                  ) : (
                    'Продолжить'
                  )}
                </button>
              </motion.form>
            )}

            {view === 'signup-verify' && (
              <motion.form
                key="auth-view-signup-verify"
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                onSubmit={handleSubmitVerifySignUp}
                className="mt-5 space-y-4"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-xs text-zinc-300">
                  <Mail className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-zinc-400">Код отправлен на почту</div>
                    <div className="truncate font-semibold text-zinc-100">{regEmail.trim()}</div>
                  </div>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={Math.max(8, regCodeLength)}
                  value={regCode}
                  onChange={(event) => setRegCode(event.target.value)}
                  placeholder={`Код подтверждения (${regCodeLength} симв.)`}
                  autoComplete="one-time-code"
                  autoFocus
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-center text-base font-semibold tracking-[0.25em] text-zinc-100 placeholder-zinc-500 placeholder:tracking-normal placeholder:font-normal outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={isBusy || !regCode.trim()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {verifySignUp.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Подтверждение...
                    </>
                  ) : (
                    'Подтвердить и войти'
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy || resendCooldownSec > 0}
                  onClick={handleResendSignUp}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resendSignUpCode.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCw className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {resendCooldownSec > 0
                      ? `Отправить код повторно (${resendCooldownSec} с)`
                      : 'Отправить код повторно'}
                  </span>
                </button>
              </motion.form>
            )}

            {view === 'restore-request' && (
              <motion.form
                key="auth-view-restore-request"
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                onSubmit={handleSubmitRestoreRequest}
                className="mt-5 space-y-3.5"
              >
                <input
                  type="text"
                  value={restoreData}
                  onChange={(event) => setRestoreData(event.target.value)}
                  placeholder="Почта или никнейм"
                  autoComplete="username"
                  autoFocus
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={isBusy || !restoreData.trim()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {restorePasswordMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Отправка кода...
                    </>
                  ) : (
                    'Отправить код'
                  )}
                </button>
              </motion.form>
            )}

            {view === 'restore-verify' && (
              <motion.form
                key="auth-view-restore-verify"
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                onSubmit={handleSubmitVerifyRestore}
                className="mt-5 space-y-3.5"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-xs text-zinc-300">
                  <Mail className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <div className="text-zinc-400">Восстановление аккаунта</div>
                    <div className="truncate font-semibold text-zinc-100">{restoreData.trim()}</div>
                  </div>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={Math.max(8, restoreCodeLength)}
                  value={restoreCode}
                  onChange={(event) => setRestoreCode(event.target.value)}
                  placeholder={`Код из письма (${restoreCodeLength} симв.)`}
                  autoComplete="one-time-code"
                  autoFocus
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-center text-base font-semibold tracking-[0.25em] text-zinc-100 placeholder-zinc-500 placeholder:tracking-normal placeholder:font-normal outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <div className="relative">
                  <input
                    type={showRestorePassword ? 'text' : 'password'}
                    value={restorePassword}
                    onChange={(event) => setRestorePassword(event.target.value)}
                    placeholder="Новый пароль (минимум 6 символов)"
                    autoComplete="new-password"
                    disabled={isBusy}
                    className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] py-3 pr-11 pl-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRestorePassword((prev) => !prev)}
                    aria-label={showRestorePassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute top-1/2 right-3.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-200"
                  >
                    {showRestorePassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <input
                  type={showRestorePassword ? 'text' : 'password'}
                  value={restoreConfirmPassword}
                  onChange={(event) => setRestoreConfirmPassword(event.target.value)}
                  placeholder="Повторите новый пароль"
                  autoComplete="new-password"
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#18181B] px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-[#4A4259] focus:bg-[#1E1E22] disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={
                    isBusy || !restoreCode.trim() || !restorePassword || !restoreConfirmPassword
                  }
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EAEAEA] px-6 py-3 text-sm font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {verifyRestorePassword.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Сохранение...
                    </>
                  ) : (
                    'Сохранить пароль и войти'
                  )}
                </button>

                <button
                  type="button"
                  disabled={isBusy || resendCooldownSec > 0}
                  onClick={handleResendRestore}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resendRestoreCode.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCw className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {resendCooldownSec > 0
                      ? `Отправить код повторно (${resendCooldownSec} с)`
                      : 'Отправить код повторно'}
                  </span>
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="mt-4 w-full cursor-pointer rounded-full py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.04] hover:text-zinc-200 disabled:opacity-40"
          >
            Пропустить
          </button>
        </div>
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
