import { Moon, Sun } from 'lucide-react'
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
        <a
          href="/"
          aria-label="Runlog 首页"
          className="flex shrink-0 items-center gap-2 text-fg transition-opacity hover:opacity-85"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="16 16 224 232"
            fill="currentColor"
            className="h-[22px] w-[22px] text-accent"
            aria-hidden="true"
          >
            <path d="M120,56a32,32,0,1,1,32,32A32,32,0,0,1,120,56Zm103.28,74.08a8,8,0,0,0-10.6-4c-.25.12-26.71,10.72-72.18-20.19-52.29-35.54-88-7.77-89.51-6.57a8,8,0,1,0,10,12.48c.26-.21,25.12-19.5,64.07,3.27-4.25,13.35-12.76,31.82-25.25,47-18.56,22.48-41.11,32.56-67,30A8,8,0,0,0,31.2,208a92.29,92.29,0,0,0,9.34.47c27.38,0,52-12.38,71.63-36.18.57-.69,1.14-1.4,1.69-2.1C133.31,175.29,168,190.3,168,232a8,8,0,0,0,16,0c0-24.65-10.08-45.35-29.15-59.86a104.29,104.29,0,0,0-31.31-15.81A169.31,169.31,0,0,0,139,124c26.14,16.09,46.84,20,60.69,20,12.18,0,19.06-3,19.67-3.28A8,8,0,0,0,223.28,130.08Z" />
          </svg>
          <span className="num text-[15px] font-bold leading-none tracking-tight">RUNLOG</span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          <SelectMenu
            value={year === 'all' ? 'all' : String(year)}
            options={[{ value: 'all', label: '全部' }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
            onChange={(v) => setYear(v === 'all' ? 'all' : Number(v))}
            ariaLabel="选择年份"
            align="right"
            buttonClassName="num h-8 min-w-[72px] justify-between rounded-full border border-line bg-card px-2.5 text-xs font-semibold text-fg hover:border-line-strong"
            menuClassName="num"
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
