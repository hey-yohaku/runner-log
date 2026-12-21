import { useEffect, useState } from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import type { TrendPoint, YearFilter, YearSummary } from '../../types/activity'
import { fmtDurationCN, fmtInt, fmtKm, fmtPace } from '../../utils/format'

interface Props {
  summary: YearSummary
  prevSummary: YearSummary | null
  year: YearFilter
  weekly: TrendPoint[]
}

export default function HeroMetricsCard({ summary, prevSummary, year, weekly }: Props) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const maxWeekly = Math.max(...weekly.map((x) => x.km), 1)

  useEffect(() => {
    if (hoverIdx === null) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-week-bar]')) setHoverIdx(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHoverIdx(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [hoverIdx])
  const nowYear = new Date().getFullYear()
  const isPastYear = typeof year === 'number' && year !== nowYear
  const yoyLabel = typeof year === 'number' && year === nowYear ? '较去年同期' : '较去年全年'
  const delta = prevSummary && prevSummary.count >= 20 && prevSummary.totalKm > 0 ? ((summary.totalKm - prevSummary.totalKm) / prevSummary.totalKm) * 100 : null

  const subs = [
    { label: '总次数', value: fmtInt(summary.count), unit: '次' },
    { label: '平均配速', value: fmtPace(summary.avgPaceSec), unit: summary.avgPaceSec > 0 ? '/km' : '' },
    { label: '总时长', value: fmtDurationCN(summary.durationSec), unit: '' },
    { label: '累计爬升', value: fmtInt(summary.elevationGainM), unit: 'm' },
  ]

  return (
    <section className="card col-span-12 flex flex-col justify-between p-5 lg:col-span-5 lg:p-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="card-label">{year === 'all' ? '生涯累计跑量' : `${year} 年度跑量`}</div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="num text-[52px] font-bold leading-none tracking-tight md:text-[64px]">{fmtKm(summary.totalKm)}</span>
            <span className="text-lg font-semibold text-muted">KM</span>
          </div>
        </div>
        {delta !== null && (
          <span
            title={yoyLabel}
            aria-label={`${yoyLabel} ${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`}
            className={`num inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              delta >= 0 ? 'bg-accent-soft text-accent-text' : 'bg-subtle text-muted'
            }`}
          >
            {delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="font-medium text-muted">{isPastYear ? '年末 8 周跑量' : '近 8 周周跑量'}</span>
          <span className="num text-muted">{fmtKm(weekly.reduce((s, w) => s + w.km, 0))} km</span>
        </div>
        <div className="flex h-12 items-end gap-1.5">
          {weekly.map((w, i) => {
            const h = w.km > 0 ? Math.max(6, (w.km / maxWeekly) * 100) : 0
            const active = hoverIdx === i || (hoverIdx === null && i === weekly.length - 1)
            return (
              <button
                key={i}
                type="button"
                data-week-bar
                aria-label={`${w.label} ${w.km} km`}
                className="relative flex h-full flex-1 items-end"
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') setHoverIdx(i)
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') setHoverIdx(null)
                }}
                onFocus={() => setHoverIdx(i)}
                onBlur={() => setHoverIdx(null)}
                onClick={(e) => {
                  e.stopPropagation()
                  setHoverIdx((cur) => (cur === i ? null : i))
                }}
              >
                <div
                  className={`w-full rounded-[3px] transition-colors ${active ? 'bg-accent' : 'bg-[var(--heat-3)]'}`}
                  style={{ height: `${h}%` }}
                />
                {hoverIdx === i && (
                  <div
                    className={`pointer-events-none absolute bottom-full z-30 mb-1.5 whitespace-nowrap rounded-lg border border-line bg-card px-2 py-1 text-[11px] leading-tight shadow-lg ${
                      i === 0 ? 'left-0' : i === weekly.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                    }`}
                  >
                    <div className="text-muted">{w.label}</div>
                    <div className="num mt-0.5 font-semibold text-fg">{w.km} km</div>
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
        {subs.map((s) => (
          <div key={s.label} className="min-w-0">
            <div className="text-[11px] font-medium tracking-wider text-muted">{s.label}</div>
            <div className="num mt-1.5 text-[15px] font-bold leading-none">
              {s.value}
              {s.unit && <span className="ml-0.5 text-[11px] font-medium text-muted">{s.unit}</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
