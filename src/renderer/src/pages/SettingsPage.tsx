import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  CircleEllipsis,
  Database,
  Download,
  ExternalLink,
  Flame,
  FolderOpen,
  HardDrive,
  Info,
  LayoutGrid,
  List,
  Loader2,
  LogIn,
  Megaphone,
  Moon,
  Palette,
  PlayCircle,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload
} from 'lucide-react'
import type { PlayerMode, QualityPriority } from '@shared/types/player'
import type {
  AlternativeConnectionMode,
  AppIconId,
  AppSettings,
  DefaultBookmarksTab,
  DefaultHomeTab,
  DownloadQualityPref,
  KodikQualityPref,
  NotificationPrefKey,
  SeekStepSec,
  ThemeMode,
  WatchTimeFormat
} from '@shared/types/settings'
import { AppLogo } from '../components/AppLogo'
import { HOME_TAB_PRESETS } from '../constants/catalog'
import {
  FALLBACK_APP_SETTINGS,
  useAppMeta,
  useAppSettings,
  useCacheStats,
  useClearCache,
  useClearDownloads,
  useClearWebCache,
  useExportBookmarks,
  useImportBookmarks,
  useNotificationPrefs,
  usePickDownloadDir,
  useStorageStats,
  useToggleNotificationPref,
  useUpdateAppSettings
} from '../hooks/useSettings'
import { useUpdater } from '../hooks/useUpdater'
import {
  ANIME4K_PRESET_OPTIONS,
  ANIME4K_TIER_OPTIONS,
  getAnime4KPresetOption,
  getAnime4KTierOption
} from '../utils/anime4kMeta'
import { formatBytes } from '../utils/format'
import { EASE_OUT_EXPO, PILL_SPRING, TOGGLE_SPRING } from '../utils/motion'

type SettingsCategoryId =
  | 'theme'
  | 'notifications'
  | 'playback'
  | 'downloads'
  | 'appearance'
  | 'data'
  | 'ads'
  | 'advanced'
  | 'updates'

interface SettingsPageProps {
  isAuthenticated: boolean
  onOpenAuth: () => void
}

const BOOKMARK_TAB_LABELS: readonly { id: DefaultBookmarksTab; label: string }[] = [
  { id: 'collections', label: 'Коллекции' },
  { id: 'history', label: 'История' },
  { id: 'favorites', label: 'Избранное' },
  { id: 'watching', label: 'Смотрю' },
  { id: 'planned', label: 'В планах' },
  { id: 'completed', label: 'Просмотрено' },
  { id: 'hold', label: 'Отложено' },
  { id: 'dropped', label: 'Брошено' }
]

const ICON_OPTIONS: readonly { id: AppIconId; label: string }[] = [
  { id: 'default', label: 'Основная' },
  { id: 'classic', label: 'Классика' },
  { id: 'dream', label: 'Мечта' },
  { id: 'frost', label: 'Иней' }
]

const CACHE_LIMIT_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 1024, label: '1 ГБ' },
  { value: 2048, label: '2 ГБ' },
  { value: 5120, label: '5 ГБ' },
  { value: 10240, label: '10 ГБ' }
]

const NOTIFICATION_TOGGLES: readonly {
  key: NotificationPrefKey
  field:
    | 'is_episode_notifications_enabled'
    | 'is_first_episode_notification_enabled'
    | 'is_related_release_notifications_enabled'
    | 'is_comment_notifications_enabled'
    | 'is_article_notifications_enabled'
    | 'is_my_article_comment_notifications_enabled'
    | 'is_my_collection_comment_notifications_enabled'
    | 'is_report_process_notifications_enabled'
  title: string
  description: string
}[] = [
  {
    key: 'episode',
    field: 'is_episode_notifications_enabled',
    title: 'Новые серии',
    description: 'Уведомления о выходе новых серий отслеживаемых релизов'
  },
  {
    key: 'firstEpisode',
    field: 'is_first_episode_notification_enabled',
    title: 'Первая серия релиза',
    description: 'Оповещения о выходе первого эпизода анонсированных тайтлов'
  },
  {
    key: 'relatedRelease',
    field: 'is_related_release_notifications_enabled',
    title: 'Связанные релизы',
    description: 'Новые сезоны, фильмы и OVA по франшизам из списков'
  },
  {
    key: 'comment',
    field: 'is_comment_notifications_enabled',
    title: 'Ответы на комментарии',
    description: 'Ответы других пользователей на ваши комментарии к релизам'
  },
  {
    key: 'article',
    field: 'is_article_notifications_enabled',
    title: 'Новые записи',
    description: 'Публикации в каналах и блогах, на которые вы подписаны'
  },
  {
    key: 'myArticleComment',
    field: 'is_my_article_comment_notifications_enabled',
    title: 'Комментарии к записям',
    description: 'Новые комментарии под вашими записями и ответами'
  },
  {
    key: 'myCollectionComment',
    field: 'is_my_collection_comment_notifications_enabled',
    title: 'Комментарии к коллекциям',
    description: 'Новые комментарии к созданным вами коллекциям'
  },
  {
    key: 'reportProcess',
    field: 'is_report_process_notifications_enabled',
    title: 'Обработка жалоб',
    description: 'Результаты рассмотрения отправленных вами жалоб'
  }
]

interface ToggleSwitchProps {
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}

function ToggleSwitch({
  checked,
  disabled = false,
  onChange
}: ToggleSwitchProps): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-[#7C6BA8]' : 'bg-zinc-600/60'
      }`}
    >
      <motion.span
        initial={false}
        animate={{ x: checked ? 20 : 0 }}
        transition={TOGGLE_SPRING}
        className="h-5 w-5 rounded-full bg-white shadow-sm"
      />
    </button>
  )
}

interface ToggleRowProps {
  title: string
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}

function ToggleRow({
  title,
  description,
  checked,
  disabled = false,
  onChange
}: ToggleRowProps): React.JSX.Element {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <div className="text-sm font-medium text-zinc-100">{title}</div>
        {description && <div className="mt-0.5 text-xs text-zinc-400">{description}</div>}
      </div>
      <ToggleSwitch checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  )
}

interface RadioOptionRowProps<T extends string | number> {
  value: T
  selected: T
  title: string
  description?: string
  onSelect: (value: T) => void
}

function RadioOptionRow<T extends string | number>({
  value,
  selected,
  title,
  description,
  onSelect
}: RadioOptionRowProps<T>): React.JSX.Element {
  const isActive = value === selected
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
        isActive
          ? 'border-[#7C6BA8] bg-[#4A4259]/25'
          : 'border-white/[0.08] bg-[#222226]/65 hover:bg-[#222226]'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-zinc-100">{title}</div>
        {description && <div className="mt-0.5 text-xs text-zinc-400">{description}</div>}
      </div>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          isActive ? 'border-[#7C6BA8] bg-[#4A4259] text-white' : 'border-zinc-500/50'
        }`}
      >
        {isActive && <Check className="h-3 w-3" />}
      </span>
    </button>
  )
}

function getThemeSummary(settings: AppSettings): string {
  if (settings.themeMode === 'light') {
    return 'Выключена'
  }
  const base = settings.themeMode === 'system' ? 'Как в системе' : 'Включена'
  return settings.amoledBlack ? `${base} • Глубокий чёрный` : base
}

function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0.0'
  }
  return (bytes / (1024 * 1024)).toFixed(1)
}

function formatSpeed(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
    return '0.0 МБ/с'
  }
  if (bytesPerSecond >= 1024 * 1024) {
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} МБ/с`
  }
  return `${Math.round(bytesPerSecond / 1024)} КБ/с`
}

function formatCheckedAt(timestampMs: number | null): string {
  if (!timestampMs) {
    return ''
  }
  const date = new Date(timestampMs)
  const now = new Date()
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  if (isSameDay) {
    return `сегодня в ${timeStr}`
  }
  const dateStr = date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
  return `${dateStr}, ${timeStr}`
}

export function SettingsPage({
  isAuthenticated,
  onOpenAuth
}: SettingsPageProps): React.JSX.Element {
  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId>('theme')
  const [toast, setToast] = useState<string | null>(null)

  const settingsQuery = useAppSettings()
  const updateSettings = useUpdateAppSettings()
  const metaQuery = useAppMeta()
  const notifQuery = useNotificationPrefs(isAuthenticated && activeCategory === 'notifications')
  const toggleNotif = useToggleNotificationPref()
  const cacheStatsQuery = useCacheStats(activeCategory === 'data')
  const clearCache = useClearCache()
  const clearWebCache = useClearWebCache()
  const storageStatsQuery = useStorageStats(activeCategory === 'downloads')
  const pickDownloadDir = usePickDownloadDir()
  const clearDownloads = useClearDownloads()
  const exportBookmarks = useExportBookmarks()
  const importBookmarks = useImportBookmarks()
  const updater = useUpdater()

  const settings = settingsQuery.data ?? FALLBACK_APP_SETTINGS
  const appVersion = updater.state.currentVersion || metaQuery.data?.version || '1.0.0'
  const updaterState = updater.state

  const updateSidebarSubtitle =
    updaterState.status === 'downloaded' && updaterState.latestVersion
      ? `Готово обновление v${updaterState.latestVersion}`
      : updaterState.status === 'downloading'
        ? `Загрузка ${Math.round(updaterState.progress?.percent ?? 0)}%...`
        : updaterState.status === 'checking'
          ? 'Проверка обновлений...'
          : 'Поиск и установка новой версии'

  useEffect(() => {
    if (!toast) {
      return
    }
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const patchSettings = (partial: Partial<AppSettings>, message?: string): void => {
    updateSettings.mutate(partial, {
      onSuccess: () => {
        if (message) {
          setToast(message)
        }
      },
      onError: (err) => setToast(err.message)
    })
  }

  const mainCategories: readonly {
    id: Exclude<SettingsCategoryId, 'updates'>
    title: string
    subtitle: string
    icon: typeof Moon
  }[] = [
    {
      id: 'theme',
      title: 'Тёмная тема',
      subtitle: getThemeSummary(settings),
      icon: Moon
    },
    {
      id: 'notifications',
      title: 'Уведомления',
      subtitle: 'Новые серии и релизы, записи, комментарии',
      icon: Bell
    },
    {
      id: 'playback',
      title: 'Воспроизведение',
      subtitle: 'Видеоплеер, качество',
      icon: PlayCircle
    },
    {
      id: 'downloads',
      title: 'Загрузки',
      subtitle: 'Способ загрузки, качество, хранилище',
      icon: Download
    },
    {
      id: 'appearance',
      title: 'Внешний вид',
      subtitle: 'Иконка приложения, вид списков, вкладки по умолчанию',
      icon: Palette
    },
    {
      id: 'data',
      title: 'Данные и память',
      subtitle: 'Импорт и экспорт закладок, кэш',
      icon: Database
    },
    {
      id: 'ads',
      title: 'Реклама',
      subtitle: 'AdBlock в Веб-плеере и качество видео',
      icon: Megaphone
    },
    {
      id: 'advanced',
      title: 'Дополнительно',
      subtitle: 'Экономия ресурсов, альтернативное соединение, веб-кэш',
      icon: CircleEllipsis
    }
  ]

  const storageStats = storageStatsQuery.data
  const usedDiskPercent =
    storageStats && storageStats.totalBytes > 0
      ? Math.min(
          100,
          Math.round(
            ((storageStats.totalBytes - storageStats.freeBytes) / storageStats.totalBytes) * 100
          )
        )
      : 0

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4 backdrop-blur-md">
        <h1 className="text-lg font-semibold text-white">Настройки</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <aside className="shrink-0 overflow-y-auto border-b border-white/[0.08] px-4 py-4 lg:w-88 lg:border-r lg:border-b-0">
          <div className="space-y-1.5">
            {mainCategories.map((cat) => {
              const Icon = cat.icon
              const isSelected = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`relative flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left transition-colors active:scale-[0.985] ${
                    isSelected
                      ? 'border-transparent'
                      : 'border-transparent bg-transparent hover:bg-[#18181B]'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="settings-active-category"
                      transition={PILL_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-2xl border border-[#4A4259] bg-[#4A4259]/25"
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isSelected ? 'bg-[#4A4259] text-white' : 'bg-[#222226] text-zinc-300'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="relative z-10 min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-zinc-100">{cat.title}</div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-zinc-400">{cat.subtitle}</div>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="mt-4 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('updates')
                if (
                  updaterState.status !== 'checking' &&
                  updaterState.status !== 'available' &&
                  updaterState.status !== 'downloading' &&
                  updaterState.status !== 'downloaded'
                ) {
                  updater.checkForUpdates()
                }
              }}
              className={`relative flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left transition-colors active:scale-[0.985] ${
                activeCategory === 'updates'
                  ? 'border-transparent'
                  : 'border-white/[0.08] bg-[#18181B] hover:bg-[#222226]'
              }`}
            >
              {activeCategory === 'updates' && (
                <motion.div
                  layoutId="settings-active-category"
                  transition={PILL_SPRING}
                  className="pointer-events-none absolute inset-0 rounded-2xl border border-[#4A4259] bg-[#4A4259]/25"
                />
              )}
              <span
                className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                  activeCategory === 'updates'
                    ? 'bg-[#4A4259] text-white'
                    : 'bg-[#222226] text-zinc-300'
                }`}
              >
                <RefreshCw
                  className={`h-[18px] w-[18px] ${updater.isCheckingOrDownloading ? 'animate-spin' : ''}`}
                />
                {(updaterState.status === 'downloaded' ||
                  updaterState.status === 'downloading') && (
                  <span
                    className={`absolute top-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#18181B] ${
                      updaterState.status === 'downloaded'
                        ? 'bg-[#4CAF50]'
                        : 'animate-pulse bg-sky-400'
                    }`}
                  />
                )}
              </span>
              <div className="relative z-10 min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-zinc-100">
                  Проверить обновления
                </div>
                <div className="mt-0.5 line-clamp-1 text-xs text-zinc-400">
                  {updateSidebarSubtitle}
                </div>
              </div>
            </button>

            <div className="mt-4 px-2 text-center text-[11px] text-zinc-500">
              Версия {appVersion} • Anixart Desktop
            </div>
          </div>
        </aside>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="mx-auto max-w-2xl space-y-5 pb-8"
            >
              {activeCategory === 'theme' && (
                <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                  <div>
                    <h2 className="text-base font-semibold text-white">Тёмная тема</h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Выберите оформление интерфейса приложения
                    </p>
                  </div>

                  <div className="space-y-2">
                    {(
                      [
                        {
                          value: 'dark' as ThemeMode,
                          title: 'Включена',
                          description: 'Фирменное тёмное оформление Anixart v11.3'
                        },
                        {
                          value: 'light' as ThemeMode,
                          title: 'Выключена',
                          description: 'Светлая палитра с высокой читаемостью'
                        },
                        {
                          value: 'system' as ThemeMode,
                          title: 'Как в системе',
                          description: 'Автоматически подстраивается под тему Windows'
                        }
                      ] as const
                    ).map((opt) => (
                      <RadioOptionRow
                        key={opt.value}
                        value={opt.value}
                        selected={settings.themeMode}
                        title={opt.title}
                        description={opt.description}
                        onSelect={(themeMode) => patchSettings({ themeMode })}
                      />
                    ))}
                  </div>

                  <div className="border-t border-white/[0.08] pt-2">
                    <ToggleRow
                      title="Глубокий чёрный"
                      description="Чистый чёрный фон #000000 (AMOLED) для тёмной темы"
                      checked={settings.amoledBlack}
                      disabled={settings.themeMode === 'light'}
                      onChange={(amoledBlack) => patchSettings({ amoledBlack })}
                    />
                  </div>
                </section>
              )}

              {activeCategory === 'notifications' && (
                <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                  <div>
                    <h2 className="text-base font-semibold text-white">Уведомления</h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Настройки синхронизируются с вашим аккаунтом Anixart
                    </p>
                  </div>

                  {!isAuthenticated ? (
                    <div className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#222226]/55 px-6 py-8 text-center">
                      <Bell className="h-7 w-7 text-zinc-400" />
                      <p className="mt-3 text-sm font-medium text-zinc-200">
                        Войдите в аккаунт для управления уведомлениями
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Переключатели уведомлений привязаны к профилю Anixart.
                      </p>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2 text-xs font-semibold text-[#111113] hover:bg-white"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Войти в аккаунт
                      </button>
                    </div>
                  ) : notifQuery.isPending ? (
                    <div className="space-y-2.5">
                      {Array.from({ length: 6 }, (_, idx) => (
                        <div key={idx} className="h-14 animate-pulse rounded-2xl bg-[#222226]" />
                      ))}
                    </div>
                  ) : notifQuery.isError || !notifQuery.data ? (
                    <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-xs text-red-200">
                      {notifQuery.error?.message || 'Не удалось загрузить настройки уведомлений.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {NOTIFICATION_TOGGLES.map((item) => (
                        <ToggleRow
                          key={item.key}
                          title={item.title}
                          description={item.description}
                          checked={Boolean(notifQuery.data[item.field])}
                          disabled={toggleNotif.isPending}
                          onChange={() => {
                            toggleNotif.mutate(item.key, {
                              onError: (err) => setToast(err.message)
                            })
                          }}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeCategory === 'playback' && (
                <div className="space-y-5">
                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Видеоплеер</h2>
                    <div className="space-y-2">
                      {(
                        [
                          {
                            value: 'builtin' as PlayerMode,
                            title: 'Встроенный',
                            description:
                              'Нативный HLS-плеер Anixart с полным выбором качества 360p–1080p'
                          },
                          {
                            value: 'web' as PlayerMode,
                            title: 'Веб-плеер',
                            description: 'Открывать плеер балансера с активной блокировкой рекламы'
                          },
                          {
                            value: 'ask' as PlayerMode,
                            title: 'Всегда спрашивать',
                            description:
                              'Выбирать между встроенным и веб-плеером при открытии серии'
                          }
                        ] as const
                      ).map((opt) => (
                        <RadioOptionRow
                          key={opt.value}
                          value={opt.value}
                          selected={settings.playerMode}
                          title={opt.title}
                          description={opt.description}
                          onSelect={(playerMode) => patchSettings({ playerMode })}
                        />
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Качество видео</h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Приоритет качества
                        </label>
                        <select
                          value={settings.qualityPriority}
                          onChange={(event) =>
                            patchSettings({
                              qualityPriority: event.target.value as QualityPriority
                            })
                          }
                          className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                        >
                          <option value="max" className="bg-[#18181B]">
                            Максимальное
                          </option>
                          <option value="1080" className="bg-[#18181B]">
                            1080p
                          </option>
                          <option value="720" className="bg-[#18181B]">
                            720p
                          </option>
                          <option value="480" className="bg-[#18181B]">
                            480p
                          </option>
                          <option value="360" className="bg-[#18181B]">
                            360p
                          </option>
                          <option value="min" className="bg-[#18181B]">
                            Минимальное
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Качество Kodik
                        </label>
                        <select
                          value={settings.kodikQuality}
                          onChange={(event) =>
                            patchSettings({
                              kodikQuality: event.target.value as KodikQualityPref
                            })
                          }
                          className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                        >
                          <option value="high" className="bg-[#18181B]">
                            Высокое (до 1080p)
                          </option>
                          <option value="medium" className="bg-[#18181B]">
                            Среднее (720p)
                          </option>
                          <option value="low" className="bg-[#18181B]">
                            Низкое (360p–480p)
                          </option>
                        </select>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                          <Sparkles className="h-4 w-4 text-[#4CAF50]" />
                          <span>Улучшение изображения (Anime4K)</span>
                        </h2>
                        <p className="mt-1 text-xs text-zinc-400">
                          Параметры по умолчанию для встроенного плеера (клавиша U для быстрого
                          переключения)
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <div className="text-xs font-medium text-zinc-300">Тип улучшения</div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          {getAnime4KPresetOption(settings.anime4kPreset).description}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ANIME4K_PRESET_OPTIONS.map((option) => {
                          const isSelected = settings.anime4kPreset === option.value
                          const activeClass =
                            option.accent === 'green'
                              ? 'border-[#4CAF50]/50 bg-[#4CAF50]/20 text-[#DCFCE7]'
                              : option.accent === 'warm'
                                ? 'border-[#EF4444]/45 bg-[#7F1D1D]/50 text-[#FEE2E2]'
                                : 'border-[#4A4259] bg-[#4A4259] text-white'
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => patchSettings({ anime4kPreset: option.value })}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                                isSelected
                                  ? activeClass
                                  : 'border-white/[0.08] bg-[#222226] text-zinc-300 hover:bg-[#2A2A30] hover:text-white'
                              }`}
                            >
                              {option.badgeIcon === 'thumbs_up' && (
                                <ThumbsUp className="h-3.5 w-3.5 text-[#4CAF50]" />
                              )}
                              {option.badgeIcon === 'flame' && (
                                <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                              )}
                              <span>{option.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-white/[0.06] pt-3.5">
                      <div>
                        <div className="text-xs font-medium text-zinc-300">Режим обработки</div>
                        <div className="mt-0.5 text-xs text-zinc-400">
                          {getAnime4KTierOption(settings.anime4kTier).description}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ANIME4K_TIER_OPTIONS.map((option) => {
                          const isSelected = settings.anime4kTier === option.value
                          const activeClass =
                            option.accent === 'green'
                              ? 'border-[#4CAF50]/50 bg-[#4CAF50]/20 text-[#DCFCE7]'
                              : option.accent === 'warm'
                                ? 'border-[#EF4444]/45 bg-[#7F1D1D]/50 text-[#FEE2E2]'
                                : 'border-[#4A4259] bg-[#4A4259] text-white'
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => patchSettings({ anime4kTier: option.value })}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                                isSelected
                                  ? activeClass
                                  : 'border-white/[0.08] bg-[#222226] text-zinc-300 hover:bg-[#2A2A30] hover:text-white'
                              }`}
                            >
                              {option.badgeIcon === 'thumbs_up' && (
                                <ThumbsUp className="h-3.5 w-3.5 text-[#4CAF50]" />
                              )}
                              {option.badgeIcon === 'flame' && (
                                <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                              )}
                              <span>{option.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">
                      Перемотка опенинга и эндинга
                    </h2>

                    <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] p-1">
                      {(
                        [
                          { value: 'auto', label: 'Авто' },
                          { value: 'custom', label: 'Своё время' }
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => patchSettings({ skipMode: opt.value })}
                          className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                            settings.skipMode === opt.value
                              ? 'bg-[#4A4259] text-white'
                              : 'text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {settings.skipMode === 'custom' && (
                      <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#222226]/65 px-4 py-3">
                        <span className="text-xs font-medium text-zinc-200">
                          Длительность пропуска (сек)
                        </span>
                        <input
                          type="number"
                          min={5}
                          max={300}
                          value={settings.customSkipSec}
                          onChange={(event) => {
                            const parsed = Number.parseInt(event.target.value, 10)
                            if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 300) {
                              patchSettings({ customSkipSec: parsed })
                            }
                          }}
                          className="w-24 rounded-xl border border-white/[0.1] bg-[#18181B] px-3 py-1.5 text-right text-sm text-white outline-none focus:border-[#4A4259]"
                        />
                      </div>
                    )}

                    <div className="divide-y divide-white/[0.06]">
                      <ToggleRow
                        title="Пропускать без нажатия"
                        description="Автоматически перескакивать размеченный опенинг и эндинг"
                        checked={settings.autoSkipSegments}
                        onChange={(autoSkipSegments) => patchSettings({ autoSkipSegments })}
                      />

                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div>
                          <div className="text-sm font-medium text-zinc-100">
                            Шаг перемотки стрелками
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-400">
                            Клавиши ← и → во встроенном плеере
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#222226] p-1">
                          {([5, 10, 15, 30] as readonly SeekStepSec[]).map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => patchSettings({ seekStepSec: sec })}
                              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                settings.seekStepSec === sec
                                  ? 'bg-[#4A4259] text-white'
                                  : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              {sec}с
                            </button>
                          ))}
                        </div>
                      </div>

                      <ToggleRow
                        title="Автопереход к следующей серии"
                        description="Запускать следующий эпизод через 3 секунды после окончания"
                        checked={settings.autoPlayNext}
                        onChange={(autoPlayNext) => patchSettings({ autoPlayNext })}
                      />
                      <ToggleRow
                        title="Продолжать с последней серии"
                        description="Показывать быструю кнопку продолжения на странице релиза"
                        checked={settings.continueFromLast}
                        onChange={(continueFromLast) => patchSettings({ continueFromLast })}
                      />
                      <ToggleRow
                        title="Непроверенные источники"
                        description="Отображать все доступные балансеры и альтернативные озвучки"
                        checked={settings.unverifiedSources}
                        onChange={(unverifiedSources) => patchSettings({ unverifiedSources })}
                      />
                    </div>
                  </section>
                </div>
              )}

              {activeCategory === 'downloads' && (
                <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                  <h2 className="text-base font-semibold text-white">Загрузки и хранилище</h2>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      Качество загрузки
                    </label>
                    <select
                      value={settings.downloadQuality}
                      onChange={(event) =>
                        patchSettings({
                          downloadQuality: event.target.value as DownloadQualityPref
                        })
                      }
                      className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                    >
                      <option value="ask" className="bg-[#18181B]">
                        Всегда спрашивать
                      </option>
                      <option value="max" className="bg-[#18181B]">
                        Максимальное
                      </option>
                      <option value="720" className="bg-[#18181B]">
                        720p
                      </option>
                      <option value="480" className="bg-[#18181B]">
                        480p
                      </option>
                      <option value="360" className="bg-[#18181B]">
                        360p
                      </option>
                    </select>
                  </div>

                  <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#222226]/65 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-zinc-400">Папка загрузок</div>
                        <div className="mt-0.5 truncate text-sm font-medium text-zinc-100">
                          {settings.downloadDir || 'Не указана'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={pickDownloadDir.isPending}
                        onClick={() => {
                          pickDownloadDir.mutate(undefined, {
                            onSuccess: (res) => {
                              if (res) {
                                setToast('Папка загрузок обновлена')
                              }
                            },
                            onError: (err) => setToast(err.message)
                          })
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31]"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        Изменить
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#222226]/65 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                        <HardDrive className="h-4 w-4 text-zinc-400" />
                        Хранилище
                      </div>
                      {storageStats && storageStats.totalBytes > 0 && (
                        <span className="text-xs text-zinc-400">
                          Свободно {formatBytes(storageStats.freeBytes)} из{' '}
                          {formatBytes(storageStats.totalBytes)}
                        </span>
                      )}
                    </div>

                    {storageStats && storageStats.totalBytes > 0 && (
                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          style={{ width: `${usedDiskPercent}%` }}
                          className="h-full rounded-full bg-[#7C6BA8]"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-zinc-400">
                        Загрузки Anixart: {formatBytes(storageStats?.downloadsBytes ?? 0)}
                      </span>
                      <button
                        type="button"
                        disabled={clearDownloads.isPending}
                        onClick={() => {
                          clearDownloads.mutate(undefined, {
                            onSuccess: (res) =>
                              setToast(`Очищено загрузок: ${formatBytes(res.clearedBytes)}`),
                            onError: (err) => setToast(err.message)
                          })
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-3.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Очистить загрузки
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {activeCategory === 'appearance' && (
                <div className="space-y-5">
                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Иконка приложения</h2>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {ICON_OPTIONS.map((item) => {
                        const isSelected = settings.appIcon === item.id
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => patchSettings({ appIcon: item.id })}
                            className={`flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border p-4 transition-colors ${
                              isSelected
                                ? 'border-[#7C6BA8] bg-[#4A4259]/25'
                                : 'border-white/[0.08] bg-[#222226]/65 hover:bg-[#222226]'
                            }`}
                          >
                            <AppLogo iconId={item.id} size={52} />
                            <span className="text-xs font-medium text-zinc-100">{item.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Вид отображения релизов</h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => patchSettings({ releaseViewMode: 'list' })}
                        className={`flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors ${
                          settings.releaseViewMode === 'list'
                            ? 'border-[#7C6BA8] bg-[#4A4259]/25'
                            : 'border-white/[0.08] bg-[#222226]/65 hover:bg-[#222226]'
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-zinc-200">
                          <List className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-zinc-100">Списком</div>
                          <div className="text-xs text-zinc-400">
                            Постер, теги и краткое описание
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => patchSettings({ releaseViewMode: 'grid' })}
                        className={`flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors ${
                          settings.releaseViewMode === 'grid'
                            ? 'border-[#7C6BA8] bg-[#4A4259]/25'
                            : 'border-white/[0.08] bg-[#222226]/65 hover:bg-[#222226]'
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#18181B] text-zinc-200">
                          <LayoutGrid className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-zinc-100">Карточками</div>
                          <div className="text-xs text-zinc-400">Компактная сетка постеров</div>
                        </div>
                      </button>
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Вкладки и интерфейс</h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Вкладка Главной по умолчанию
                        </label>
                        <select
                          value={settings.defaultHomeTab}
                          onChange={(event) =>
                            patchSettings({ defaultHomeTab: event.target.value as DefaultHomeTab })
                          }
                          className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                        >
                          {HOME_TAB_PRESETS.map((tab) => (
                            <option key={tab.id} value={tab.id} className="bg-[#18181B]">
                              {tab.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                          Вкладка Закладок по умолчанию
                        </label>
                        <select
                          value={settings.defaultBookmarksTab}
                          onChange={(event) =>
                            patchSettings({
                              defaultBookmarksTab: event.target.value as DefaultBookmarksTab
                            })
                          }
                          className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                        >
                          {BOOKMARK_TAB_LABELS.map((tab) => (
                            <option key={tab.id} value={tab.id} className="bg-[#18181B]">
                              {tab.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                        Формат времени просмотра в профиле
                      </label>
                      <select
                        value={settings.profileWatchTimeFormat}
                        onChange={(event) =>
                          patchSettings({
                            profileWatchTimeFormat: event.target.value as WatchTimeFormat
                          })
                        }
                        className="w-full cursor-pointer rounded-2xl border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#4A4259]"
                      >
                        <option value="days_hours" className="bg-[#18181B]">
                          Дни и часы (~ 5 дней 2 часа)
                        </option>
                        <option value="hours" className="bg-[#18181B]">
                          Только часы (~ 122 часа)
                        </option>
                        <option value="minutes" className="bg-[#18181B]">
                          Только минуты (~ 7 320 мин)
                        </option>
                      </select>
                    </div>

                    <div className="divide-y divide-white/[0.06]">
                      <ToggleRow
                        title="Баннер «Продолжить просмотр»"
                        description="Показывать последний просмотренный релиз на Главной и в Закладках"
                        checked={settings.showContinueBanner}
                        onChange={(showContinueBanner) => patchSettings({ showContinueBanner })}
                      />
                      <ToggleRow
                        title="Компактная боковая панель"
                        description="Свернуть левую навигацию в узкую полосу с иконками"
                        checked={settings.compactSidebar}
                        onChange={(compactSidebar) => patchSettings({ compactSidebar })}
                      />
                    </div>
                  </section>
                </div>
              )}

              {activeCategory === 'data' && (
                <div className="space-y-5">
                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        Импорт и экспорт закладок
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        Резервная копия списков закладок и локального прогресса просмотра в JSON
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={exportBookmarks.isPending}
                        onClick={() => {
                          exportBookmarks.mutate(undefined, {
                            onSuccess: (res) => {
                              if (res) {
                                setToast(
                                  `Экспортировано: ${res.exportedReleases} закладок, ${res.exportedLocalStates} релизов прогресса`
                                )
                              }
                            },
                            onError: (err) => setToast(err.message)
                          })
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-5 py-2.5 text-xs font-semibold text-[#111113] hover:bg-white disabled:opacity-60"
                      >
                        {exportBookmarks.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        Экспорт в JSON
                      </button>

                      <button
                        type="button"
                        disabled={importBookmarks.isPending}
                        onClick={() => {
                          importBookmarks.mutate(undefined, {
                            onSuccess: (res) => {
                              if (res) {
                                setToast(
                                  `Импортировано: ${res.importedLocalStates} записей прогресса, ${res.syncedBookmarks} закладок`
                                )
                              }
                            },
                            onError: (err) => setToast(err.message)
                          })
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.1] bg-[#222226] px-5 py-2.5 text-xs font-medium text-zinc-100 hover:bg-[#2B2B31] disabled:opacity-60"
                      >
                        {importBookmarks.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        Импорт из JSON
                      </button>
                    </div>
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-white">Кэш изображений</h2>
                        <p className="mt-1 text-xs text-zinc-400">
                          Занято кэшем:{' '}
                          <strong className="text-zinc-200">
                            {formatBytes(cacheStatsQuery.data?.cacheBytes ?? 0)}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={clearCache.isPending}
                        onClick={() => {
                          clearCache.mutate(undefined, {
                            onSuccess: () => setToast('Кэш успешно очищен'),
                            onError: (err) => setToast(err.message)
                          })
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Очистить кэш
                      </button>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                        Лимит кэша изображений
                      </label>
                      <div className="inline-flex flex-wrap gap-1.5">
                        {CACHE_LIMIT_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => patchSettings({ imageCacheLimitMb: opt.value })}
                            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                              settings.imageCacheLimitMb === opt.value
                                ? 'bg-[#4A4259] text-white'
                                : 'border border-white/[0.08] bg-[#222226] text-zinc-300 hover:bg-[#2B2B31]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {activeCategory === 'ads' && (
                <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                  <h2 className="text-base font-semibold text-white">Реклама и качество видео</h2>

                  <ToggleRow
                    title="Блокировка рекламы в Веб-плеере (AdBlock)"
                    description="Фильтрует VAST, pre-roll, баннерные трекеры и всплывающие окна внутри iframe-плееров"
                    checked={settings.webPlayerAdBlock}
                    onChange={(webPlayerAdBlock) =>
                      patchSettings(
                        { webPlayerAdBlock },
                        webPlayerAdBlock ? 'AdBlock включён' : 'AdBlock выключен'
                      )
                    }
                  />

                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-200">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      Полное качество видео <strong>360p–1080p</strong> в Kodik и других балансерах
                      всегда доступно без ограничений — как во встроенном плеере, так и в веб-плеере
                      с активным AdBlock.
                    </div>
                  </div>
                </section>
              )}

              {activeCategory === 'advanced' && (
                <div className="space-y-5">
                  <section className="space-y-3 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <h2 className="text-base font-semibold text-white">Производительность</h2>
                    <ToggleRow
                      title="Режим экономии ресурсов"
                      description="Отключает анимации, эффекты размытия и автовоспроизведение видеобаннеров в Обзоре"
                      checked={settings.resourceSaverMode}
                      onChange={(resourceSaverMode) => patchSettings({ resourceSaverMode })}
                    />
                  </section>

                  <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        Альтернативное соединение
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        Использование зеркал API и CDN изображений Anixart (применяется сразу)
                      </p>
                    </div>

                    <div className="space-y-2">
                      {(
                        [
                          {
                            value: 'always' as AlternativeConnectionMode,
                            title: 'Всегда',
                            description: 'Зеркало API (api-s.anixsekai.com) и зеркала медиа'
                          },
                          {
                            value: 'auto' as AlternativeConnectionMode,
                            title: 'Автоматически',
                            description: 'Определять по конфигурации сервера /config/urls'
                          },
                          {
                            value: 'never' as AlternativeConnectionMode,
                            title: 'Никогда',
                            description: 'Основной сервер api.anixsekai.com и прямые URL медиа'
                          }
                        ] as const
                      ).map((opt) => (
                        <RadioOptionRow
                          key={opt.value}
                          value={opt.value}
                          selected={settings.alternativeConnection}
                          title={opt.title}
                          description={opt.description}
                          onSelect={(alternativeConnection) =>
                            patchSettings({ alternativeConnection }, 'Режим соединения применён')
                          }
                        />
                      ))}
                    </div>
                  </section>

                  <section className="flex items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                    <div>
                      <div className="text-sm font-semibold text-white">Веб-кэш и cookies</div>
                      <div className="mt-0.5 text-xs text-zinc-400">
                        Сбросить cookies, cache storage и данные встроенных веб-плееров
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={clearWebCache.isPending}
                      onClick={() => {
                        clearWebCache.mutate(undefined, {
                          onSuccess: () => setToast('Веб-кэш и cookies очищены'),
                          onError: (err) => setToast(err.message)
                        })
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#222226] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-[#2B2B31] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Очистить
                    </button>
                  </section>
                </div>
              )}

              {activeCategory === 'updates' && (
                <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#18181B] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <AppLogo iconId={settings.appIcon} size={44} />
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          Обновления приложения
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          Anixart Desktop • текущая версия:{' '}
                          <strong className="text-zinc-200">v{appVersion}</strong>
                        </p>
                      </div>
                    </div>

                    {updaterState.status !== 'downloaded' && (
                      <button
                        type="button"
                        disabled={updater.isCheckingOrDownloading}
                        onClick={() => updater.checkForUpdates()}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${updater.isCheckingOrDownloading ? 'animate-spin' : ''}`}
                        />
                        Проверить обновления
                      </button>
                    )}
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    {updaterState.status === 'checking' && (
                      <motion.div
                        key="updater-checking"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#222226]/65 px-4 py-4 text-xs text-zinc-200"
                      >
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-300" />
                        <span>Проверка обновлений...</span>
                      </motion.div>
                    )}

                    {(updaterState.status === 'available' ||
                      updaterState.status === 'downloading') && (
                      <motion.div
                        key="updater-downloading"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="space-y-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" />
                            <span>
                              Загрузка обновления{' '}
                              {updaterState.latestVersion ? `v${updaterState.latestVersion}` : ''}
                              ...
                            </span>
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-sky-300">
                            {Math.round(updaterState.progress?.percent ?? 0)}%
                          </span>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.1]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: `${Math.max(2, Math.min(100, updaterState.progress?.percent ?? 0))}%`
                            }}
                            transition={{ duration: 0.25, ease: 'easeOut' }}
                            className="h-full rounded-full bg-sky-400"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-zinc-300">
                          <span>
                            {updaterState.progress && updaterState.progress.total > 0
                              ? `${formatMegabytes(updaterState.progress.transferred)} / ${formatMegabytes(updaterState.progress.total)} МБ`
                              : 'Подготовка загрузки...'}
                          </span>
                          {updaterState.progress && updaterState.progress.bytesPerSecond > 0 && (
                            <span className="text-zinc-400">
                              {formatSpeed(updaterState.progress.bytesPerSecond)}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {updaterState.status === 'downloaded' && (
                      <motion.div
                        key="updater-downloaded"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="space-y-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5"
                      >
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-emerald-200">
                              Обновление{' '}
                              {updaterState.latestVersion ? `v${updaterState.latestVersion}` : ''}{' '}
                              загружено
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                              Новая версия установится автоматически после перезапуска приложения
                            </p>
                          </div>
                        </div>

                        {updaterState.releaseNotes && (
                          <div className="rounded-xl border border-white/[0.08] bg-[#18181B]/75 p-3.5">
                            <div className="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                              Что нового
                            </div>
                            <p className="mt-1.5 max-h-48 overflow-y-auto text-xs leading-relaxed whitespace-pre-line text-zinc-200">
                              {updaterState.releaseNotes}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={updater.isInstalling}
                            onClick={() => updater.installAndRestart()}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-[#0B1710] transition-all hover:bg-emerald-300 active:scale-[0.98] disabled:opacity-60"
                          >
                            {updater.isInstalling ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCw className="h-3.5 w-3.5" />
                            )}
                            Перезапустить и обновить
                          </button>

                          {updaterState.releaseUrl && (
                            <a
                              href={updaterState.releaseUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#18181B]/80 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#222226]"
                            >
                              Релиз на GitHub
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {updaterState.status === 'up-to-date' && (
                      <motion.div
                        key="updater-up-to-date"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-[#222226]/65 p-4"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <div>
                          <div className="text-sm font-medium text-zinc-100">
                            Установлена актуальная версия
                          </div>
                          {updaterState.checkedAt && (
                            <div className="mt-0.5 text-xs text-zinc-400">
                              Последняя проверка: {formatCheckedAt(updaterState.checkedAt)}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {updaterState.status === 'dev-mode' && (
                      <motion.div
                        key="updater-dev-mode"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4"
                      >
                        <div className="flex items-start gap-2.5">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-amber-200">
                              Доступна новая версия{' '}
                              {updaterState.latestVersion ? `v${updaterState.latestVersion}` : ''}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
                              Автоматическая загрузка и установка доступны в установленной
                              Windows-версии приложения.
                            </p>
                          </div>
                        </div>

                        {updaterState.releaseNotes && (
                          <div className="rounded-xl border border-white/[0.08] bg-[#18181B]/75 p-3">
                            <p className="max-h-40 overflow-y-auto text-xs leading-relaxed whitespace-pre-line text-zinc-200">
                              {updaterState.releaseNotes}
                            </p>
                          </div>
                        )}

                        {updaterState.releaseUrl && (
                          <a
                            href={updaterState.releaseUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#EAEAEA] px-4 py-2 text-xs font-semibold text-[#111113] transition-all hover:bg-white active:scale-[0.98]"
                          >
                            Открыть релиз на GitHub
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </motion.div>
                    )}

                    {updaterState.status === 'error' && (
                      <motion.div
                        key="updater-error"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="space-y-3 rounded-2xl border border-red-500/25 bg-red-500/10 p-4"
                      >
                        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-red-200">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                          <span>
                            {updaterState.error || 'Не удалось проверить наличие обновлений.'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => updater.checkForUpdates()}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/[0.12] bg-[#18181B] px-4 py-2 text-xs font-medium text-zinc-100 transition-all hover:bg-[#222226] active:scale-[0.98]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Повторить проверку
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="border-t border-white/[0.08] pt-2">
                    <ToggleRow
                      title="Автоматически проверять обновления при запуске"
                      description="Фоновая проверка новых релизов через 5 секунд после запуска приложения"
                      checked={settings.autoCheckUpdates}
                      onChange={(autoCheckUpdates) => patchSettings({ autoCheckUpdates })}
                    />
                  </div>
                </section>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="pointer-events-none fixed right-6 bottom-6 z-50 rounded-full border border-white/[0.12] bg-[#222226] px-4 py-2.5 text-xs font-medium text-white shadow-2xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
