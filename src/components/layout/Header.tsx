import { Activity, Moon, Sun } from 'lucide-react'
import SelectMenu from '../common/SelectMenu'
import type { YearFilter } from '../../types/activity'
import type { Theme } from '../../hooks/useTheme'

interface Props {
  years: number[]
  year: YearFilter
  setYear: (y: YearFilter) => void
  theme: Theme
  toggleTheme: () => void
}

export default function Header({ years, year, setYear, theme, toggleTheme }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/65 shadow-[0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-2xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-4 md:gap-3 md:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fg text-canvas">
            <Activity size={17} strokeWidth={2.4} />
          </span>
          <div className="num text-sm font-bold leading-none tracking-tight">RUNNER</div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SelectMenu
            value={year === 'all' ? 'all' : String(year)}
            options={[{ value: 'all', label: '全部' }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
            onChange={(v) => setYear(v === 'all' ? 'all' : Number(v))}
            ariaLabel="选择年份"
            align="right"
            buttonClassName="num h-8 min-w-[72px] justify-between rounded-full border border-line bg-card px-2.5 text-xs font-semibold text-fg hover:border-line-strong"
            menuClassName="font-mono"
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
            title={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-card text-muted transition-colors hover:text-fg"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  )
}
