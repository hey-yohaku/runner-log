import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import Header from './components/layout/Header'
import HeroMetricsCard from './components/bento/HeroMetricsCard'
import RouteMapCard from './components/bento/RouteMapCard'
import HeatmapCard from './components/bento/HeatmapCard'
import LatestRunCard from './components/bento/LatestRunCard'
import PersonalRecordsCard from './components/bento/PersonalRecordsCard'
import VolumeChartCard from './components/bento/VolumeChartCard'
import PaceHrTrendCard from './components/bento/PaceHrTrendCard'
import HeartRateZonesCard from './components/bento/HeartRateZonesCard'
import ActivityTableCard from './components/bento/ActivityTableCard'
import { useActivities } from './hooks/useActivities'
import { useTheme } from './hooks/useTheme'
import type { Activity, YearFilter } from './types/activity'
import { computePRs, filterByYear, getYears, longestStreak, summarize, weeklyVolume } from './utils/stats'

const ActivityDetailDrawer = lazy(() => import('./components/drawer/ActivityDetailDrawer'))

export default function App() {
  const { activities, loading, error } = useActivities()
  const { theme, toggleTheme } = useTheme()
  const [year, setYear] = useState<YearFilter>('all')
  const [selected, setSelected] = useState<Activity | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])

  const years = useMemo(() => getYears(activities), [activities])
  const filtered = useMemo(() => filterByYear(activities, year), [activities, year])
  const summary = useMemo(() => summarize(filtered), [filtered])

  const prevSummary = useMemo(() => {
    if (year === 'all') return null
    const prev = filterByYear(activities, year - 1)
    return prev.length ? summarize(prev) : null
  }, [activities, year])

  const heatYear = year === 'all' ? (years[0] ?? new Date().getFullYear()) : year
  const latest = filtered.length ? filtered[0] : null
  const prs = useMemo(() => computePRs(activities), [activities])
  const streak = useMemo(() => longestStreak(activities), [activities])
  const recentWeeks = useMemo(() => weeklyVolume(activities, year).slice(-8), [activities, year])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-muted">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          正在加载跑步数据…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6 text-center text-sm text-muted">
        数据加载失败：{error}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <Header years={years} year={year} setYear={setYear} theme={theme} toggleTheme={toggleTheme} />

      <main className="mx-auto max-w-[1440px] px-4 py-5 md:px-6 md:py-6">
        <div className="grid grid-cols-12 gap-4">
          <HeroMetricsCard summary={summary} prevSummary={prevSummary} year={year} weekly={recentWeeks} />
          <RouteMapCard activities={filtered} theme={theme} />

          <HeatmapCard activities={activities} year={heatYear} />
          <LatestRunCard activity={latest} onSelect={setSelected} />
          <PersonalRecordsCard prs={prs} longestStreak={streak} onSelect={setSelected} allActivities={activities} />

          <VolumeChartCard activities={activities} year={year} />
          <PaceHrTrendCard activities={activities} year={year} />
          <HeartRateZonesCard activities={filtered} />

          <ActivityTableCard activities={filtered} onSelect={setSelected} />
        </div>

        <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-line pb-4 pt-5 text-[11px] tracking-wider text-muted sm:flex-row">
          <span>BUILT BY GAVIN</span>
          <span>KEEP RUNNING</span>
        </footer>
      </main>

      {selected && (
        <Suspense fallback={null}>
          <ActivityDetailDrawer activity={selected} theme={theme} onClose={closeDrawer} />
        </Suspense>
      )}
    </div>
  )
}
