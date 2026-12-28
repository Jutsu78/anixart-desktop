import { Construction } from 'lucide-react'
import { BOOKMARK_STATUS_STYLES } from '../styles/theme'

interface PlaceholderPageProps {
  title: string
  description: string
  showBookmarkStatuses?: boolean
}

export function PlaceholderPage({
  title,
  description,
  showBookmarkStatuses = false
}: PlaceholderPageProps): React.JSX.Element {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-white/[0.08] bg-[#0E0E10]/95 px-6 py-4">
        <h1 className="text-lg font-semibold text-white">{title}</h1>
      </header>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="flex max-w-md flex-col items-center rounded-2xl border border-white/[0.08] bg-[#18181B] px-8 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#222226] text-zinc-300">
            <Construction className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-100">Раздел в разработке</h2>
          <p className="mt-2 text-sm text-zinc-400">{description}</p>

          {showBookmarkStatuses && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {Object.values(BOOKMARK_STATUS_STYLES).map((status) => (
                <span
                  key={status.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#222226] px-3 py-1 text-xs font-medium text-zinc-200"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  {status.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
