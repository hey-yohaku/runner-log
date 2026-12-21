import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import Header from './components/layout/Header'
import HeroMetricsCard from './components/bento/HeroMetricsCard'
import HeatmapCard from './components/bento/HeatmapCard'
import LatestRunCard from './components/bento/LatestRunCard'
import PersonalRecordsCard from './components/bento/PersonalRecordsCard'
import HeartRateZonesCard from './components/bento/HeartRateZonesCard'
import ActivityTableCard from './components/bento/ActivityTableCard'
import { ChartSkeleton, DashboardSkeleton, RouteMapSkeleton } from './components/common/Skeletons'
import { useActivities } from './hooks/useActivities'
import { useTheme } from './hooks/useTheme'
import type { Activity, YearFilter } from './types/activity'
import { computePRs, filterByYear, filterByYearThrough, getYears, longestStreak, summarize, weeklyVolume } from './utils/stats'
import { fmtKm } from './utils/format'

// 地图与图表体积较大，按需拆包，避免阻塞首屏
const ActivityDetailDrawer = lazy(() => import('./components/drawer/ActivityDetailDrawer'))
const RouteMapCard = lazy(() => import('./components/bento/RouteMapCard'))
const VolumeChartCard = lazy(() => import('./components/bento/VolumeChartCard'))
const PaceHrTrendCard = lazy(() => import('./components/bento/PaceHrTrendCard'))

export default function App() {
  const { activities, loading, error } = useActivities()
  const { theme, toggleTheme } = useTheme()
  const [year, setYear] = useState<YearFilter>('all')
  const [selected, setSelected] = useState<Activity | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])

  const years = useMemo(() => getYears(activities), [activities])
  const filtered = useMemo(() => filterByYear(activities, year), [activities, year])
  const summary = useMemo(() => summarize(filtered), [filtered])
  const allSummary = useMemo(() => summarize(activities), [activities])
  const allCities = useMemo(() => new Set(activities.map((a) => a.city).filter(Boolean)).size, [activities])

  const prevSummary = useMemo(() => {
    if (year === 'all') return null
    const now = new Date()
    // 当前年份用 YTD 同期对比，避免用不完整年份对比去年全年
    const prev =
      year === now.getFullYear()
        ? filterByYearThrough(activities, year - 1, now.getMonth(), now.getDate())
        : filterByYear(activities, year - 1)
    return prev.length ? summarize(prev) : null
  }, [activities, year])

  const heatYear = year === 'all' ? (years[0] ?? new Date().getFullYear()) : year
  const latest = filtered.length ? filtered[0] : null
  const prs = useMemo(() => computePRs(filtered), [filtered])
  const streak = useMemo(() => longestStreak(filtered), [filtered])
  const recentWeeks = useMemo(() => weeklyVolume(activities, year).slice(-8), [activities, year])

  if (loading) return <DashboardSkeleton />

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center text-sm text-muted">
        <p>数据加载失败：{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg border border-line bg-card px-4 py-1.5 text-xs font-semibold text-fg transition-colors hover:border-accent hover:text-accent-text"
        >
          重新加载
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <Header years={years} year={year} setYear={setYear} theme={theme} toggleTheme={toggleTheme} />

      <main className="mx-auto max-w-[1440px] px-4 py-5 md:px-6 md:py-6">
        <h1 className="sr-only">Runlog · Gavin 的跑步日志</h1>
        <div className="grid grid-cols-12 gap-4">
          <HeroMetricsCard summary={summary} prevSummary={prevSummary} year={year} weekly={recentWeeks} />
          <Suspense fallback={<RouteMapSkeleton />}>
            <RouteMapCard activities={filtered} theme={theme} />
          </Suspense>

          <HeatmapCard activities={activities} year={heatYear} />
          <LatestRunCard activity={latest} onSelect={setSelected} />
          <PersonalRecordsCard prs={prs} longestStreak={streak} onSelect={setSelected} allActivities={filtered} year={year} />

          <Suspense fallback={<ChartSkeleton className="lg:col-span-5" />}>
            <VolumeChartCard activities={activities} year={year} />
          </Suspense>
          <Suspense fallback={<ChartSkeleton className="md:col-span-6 lg:col-span-4" />}>
            <PaceHrTrendCard activities={activities} year={year} />
          </Suspense>
          <HeartRateZonesCard activities={filtered} />

          <ActivityTableCard activities={filtered} onSelect={setSelected} />
        </div>

        <section className="mt-4 border-t border-line pt-4" aria-labelledby="about-runlog">
          <h2 id="about-runlog" className="card-title">关于 Runlog</h2>
          <p className="mt-1.5 max-w-4xl text-xs leading-relaxed text-muted">
            Runlog 是 Gavin 的个人跑步日志，基于 Garmin 真实跑步数据自动同步，完整记录每一次跑步的距离、配速、心率区间与 GPS 轨迹。
            目前已累计 {allSummary.count} 次跑步、{fmtKm(allSummary.totalKm, 0)} km，覆盖 {allCities} 座城市，包含年度跑量热力图、城市路线地图、个人纪录（5K / 10K / 半马 / 全马）、心率区间统计与完整跑步日志。
          </p>
        </section>

        <footer className="mt-8 flex items-center justify-between gap-2 border-t border-line pb-4 pt-5 text-[11px] tracking-wider text-muted">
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
