import { useEffect, useMemo, useState } from 'react'
import type { Activity, HeatDay } from '../../types/activity'
import { buildHeatmap } from '../../utils/stats'
import { fmtKm, fmtPace, parseDate } from '../../utils/format'

interface Props {
  activities: Activity[]
  year: number
}

function levelOf(km: number, maxKm: number): number {
  if (km <= 0) return 0
  const r = km / maxKm
  if (r < 0.25) return 1
  if (r < 0.5) return 2
  if (r < 0.78) return 3
  return 4
}

const LEVEL_COLORS = ['var(--heat-0)', 'var(--heat-1)', 'var(--heat-2)', 'var(--heat-3)', 'var(--heat-4)']

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const onChange = () => setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isMobile
}

export default function HeatmapCard({ activities, year }: Props) {
  const { weeks, monthLabels, maxKm } = useMemo(() => buildHeatmap(activities, year), [activities, year])
  const [tip, setTip] = useState<{ x: number; y: number; day: HeatDay } | null>(null)
  const isMobile = useIsMobile()
  const blocks = useMemo(() => {
    if (!isMobile) return [{ weeks, offset: 0 }]
    const mid = Math.ceil(weeks.length / 2)
    return [
      { weeks: weeks.slice(0, mid), offset: 0 },
      { weeks: weeks.slice(mid), offset: mid },
    ]
  }, [weeks, isMobile])

  const totalDays = weeks.flat().filter((d): d is HeatDay => !!d && d.km > 0).length

  const showTipAt = (el: HTMLElement, day: HeatDay) => {
    const rect = el.getBoundingClientRect()
    const half = 84
    const x = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half)
    const y = Math.max(rect.top - 8, 48)
    setTip({ x, y, day })
  }

  useEffect(() => {
    if (!tip) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-heat-cell]')) setTip(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [tip])

  const stats = useMemo(() => {
    const now = new Date()
    const isCurrentYear = year === now.getFullYear()
    let lastActiveMonth = -1
    const yearActs = activities.filter((a) => parseDate(a.date).getFullYear() === year)
    for (const a of yearActs) {
      const m = parseDate(a.date).getMonth()
      if (m > lastActiveMonth) lastActiveMonth = m
    }
    const focusMonth = isCurrentYear ? now.getMonth() : lastActiveMonth >= 0 ? lastActiveMonth : 11
    let monthKm = 0
    let monthCount = 0
    for (const a of yearActs) {
      const d = parseDate(a.date)
      if (d.getMonth() === focusMonth) {
        monthKm += a.distanceKm
        monthCount++
      }
    }
    // 单日最长与热力图格子口径一致：按当天累计跑量计算
    let maxDay = 0
    for (const d of weeks.flat()) {
      if (d && d.km > maxDay) maxDay = d.km
    }
    const activeWeeks = Math.max(1, new Set(weeks.flat().filter((d): d is HeatDay => !!d && d.km > 0).map((d) => d.date.slice(0, 7))).size)
    const totalKm = weeks.flat().reduce((s, d) => s + (d?.km || 0), 0)
    return { monthKm, monthCount, maxDay, avgPerMonth: totalKm / activeWeeks, focusMonth, isCurrentYear }
  }, [activities, year, weeks])
  const monthPrefix = stats.isCurrentYear ? '本月' : `${stats.focusMonth + 1}月`

  return (
    <section className="card relative col-span-12 flex flex-col p-5 lg:col-span-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="card-title">年度跑步热力图</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            {year} · 累计出勤 <span className="num font-semibold text-fg">{totalDays}</span> 天
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-muted">
          <span>少</span>
          {LEVEL_COLORS.map((c, i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />
          ))}
          <span>多</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-3 pb-1">
        {blocks.map((block, bi) => {
          const len = block.weeks.length
          const blockLabels = monthLabels.filter((m) => m.index >= block.offset && m.index < block.offset + len)
          return (
            <div key={bi} className="w-full">
              {/* month labels */}
              <div className="relative mb-1.5 ml-6 h-3 sm:ml-7">
                {blockLabels.map((m) => {
                  const pct = ((m.index - block.offset) / len) * 100
                  return (
                    <span
                      key={`${bi}-${m.index}-${m.label}`}
                      className="absolute whitespace-nowrap text-[9px] font-medium text-muted sm:text-[10px]"
                      style={pct > 85 ? { right: 0 } : { left: `${pct}%` }}
                    >
                      {m.label}
                    </span>
                  )
                })}
              </div>
              <div className="flex gap-1 sm:gap-1.5">
                <div className="flex w-4 flex-col justify-between py-0.5 text-[8px] leading-none text-faint sm:w-5 sm:text-[9px]">
                  <span>一</span>
                  <span>三</span>
                  <span>五</span>
                  <span>日</span>
                </div>
                <div
                  className="grid flex-1 gap-[2px] sm:gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${len}, minmax(0, 1fr))`, gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
                >
                  {block.weeks.map((week, wi) =>
                    week.map((day, di) => {
                      if (!day) return <span key={`${wi}-${di}`} className="aspect-square" />
                      const lvl = levelOf(day.km, maxKm)
                      return (
                        <button
                          key={day.date}
                          type="button"
                          tabIndex={-1}
                          data-heat-cell
                          className="aspect-square w-full rounded-[2px] transition-transform hover:scale-125 hover:ring-1 hover:ring-accent sm:rounded-[3px]"
                          style={{ background: LEVEL_COLORS[lvl], gridColumn: wi + 1, gridRow: di + 1 }}
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') showTipAt(e.currentTarget, day)
                          }}
                          onPointerLeave={(e) => {
                            if (e.pointerType === 'mouse') setTip(null)
                          }}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (tip?.day.date === day.date) setTip(null)
                            else showTipAt(e.currentTarget, day)
                          }}
                          aria-label={`${day.date} ${day.km.toFixed(1)} km`}
                        />
                      )
                    }),
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
        {[
          { label: `${monthPrefix}跑量`, value: fmtKm(stats.monthKm, 1), unit: 'km' },
          { label: `${monthPrefix}出勤`, value: String(stats.monthCount), unit: '次' },
          { label: '单日最长', value: fmtKm(stats.maxDay, 1), unit: 'km' },
          { label: '月均跑量', value: fmtKm(stats.avgPerMonth, 0), unit: 'km' },
        ].map((st) => (
          <div key={st.label} className="bg-card px-3 py-2.5">
            <div className="text-[10px] text-muted">{st.label}</div>
            <div className="num mt-1 text-sm font-bold leading-none">
              {st.value}
              <span className="ml-1 text-[10px] font-medium text-muted">{st.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {tip && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-fg px-2.5 py-1.5 text-[11px] leading-tight text-canvas shadow-lg"
          style={{ left: tip.x, top: tip.y - 8 }}
        >
          <div className="num font-semibold">{tip.day.date}</div>
          {tip.day.km > 0 ? (
            <div className="mt-0.5 opacity-80">
              {fmtKm(tip.day.km, 1)} km · {fmtPace(tip.day.paceSec)}/km
            </div>
          ) : (
            <div className="mt-0.5 opacity-60">休息日</div>
          )}
        </div>
      )}
    </section>
  )
}
