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

  const showTipAtPoint = (day: HeatDay, clientX: number, clientY: number) => {
    const half = 84
    const x = Math.min(Math.max(clientX, half), window.innerWidth - half)
    const y = Math.max(clientY - 8, 48)
    setTip({ x, y, day })
  }

  const showTipAtEl = (day: HeatDay, el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    showTipAtPoint(day, rect.left + rect.width / 2, rect.top + 4)
  }

  const dayFromPointer = (e: React.PointerEvent<HTMLDivElement>, blockWeeks: (HeatDay | null)[][]) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const len = blockWeeks.length
    const col = Math.min(len - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * len)))
    const row = Math.min(6, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 7)))
    return blockWeeks[col]?.[row] ?? null
  }

  useEffect(() => {
    setTip(null)
  }, [year])

  useEffect(() => {
    if (!tip) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-heat-surface]')) setTip(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null)
    }
    const onScroll = () => setTip(null)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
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
    const activeMonths = Math.max(1, new Set(weeks.flat().filter((d): d is HeatDay => !!d && d.km > 0).map((d) => d.date.slice(0, 7))).size)
    const totalKm = weeks.flat().reduce((s, d) => s + (d?.km || 0), 0)
    return { monthKm, monthCount, maxDay, avgPerMonth: totalKm / activeMonths, focusMonth, isCurrentYear }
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
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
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
              <div className="relative mb-1.5 ml-6 h-4 sm:ml-7">
                {blockLabels.map((m) => {
                  const pct = ((m.index - block.offset) / len) * 100
                  return (
                    <span
                      key={`${bi}-${m.index}-${m.label}`}
                      className="absolute whitespace-nowrap text-[11px] font-medium text-muted"
                      style={pct > 85 ? { right: 0 } : { left: `${pct}%` }}
                    >
                      {m.label}
                    </span>
                  )
                })}
              </div>
              <div className="flex gap-1 sm:gap-1.5">
                <div className="flex w-4 flex-col justify-between py-0.5 text-[11px] leading-none text-faint sm:w-5" aria-hidden="true">
                  <span>一</span>
                  <span>三</span>
                  <span>五</span>
                  <span>日</span>
                </div>
                <div
                  role="group"
                  tabIndex={0}
                  data-heat-surface
                  aria-label={`${year} 年跑步热力图${blocks.length > 1 ? `（${bi + 1}/${blocks.length}）` : ''}，共 ${totalDays} 天有跑步，方向键查看单日`}
                  className="grid flex-1 touch-pan-y gap-[2px] rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:gap-[3px]"
                  style={{ gridTemplateColumns: `repeat(${len}, minmax(0, 1fr))`, gridTemplateRows: 'repeat(7, minmax(0, 1fr))' }}
                  onPointerMove={(e) => {
                    if (e.pointerType !== 'mouse') return
                    const day = dayFromPointer(e, block.weeks)
                    if (day) showTipAtPoint(day, e.clientX, e.clientY)
                    else setTip(null)
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') setTip(null)
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'mouse') return
                    const day = dayFromPointer(e, block.weeks)
                    if (!day) return
                    e.stopPropagation()
                    if (tip?.day.date === day.date) setTip(null)
                    else showTipAtPoint(day, e.clientX, e.clientY)
                  }}
                  onKeyDown={(e) => {
                    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape']
                    if (!keys.includes(e.key)) return
                    if (e.key === 'Escape') {
                      setTip(null)
                      return
                    }
                    e.preventDefault()
                    if (!tip) {
                      const flat = block.weeks.flat().filter((d): d is HeatDay => !!d)
                      const day = e.key === 'End' ? flat[flat.length - 1] : flat[0]
                      if (!day) return
                      const el = e.currentTarget.querySelector<HTMLElement>(`[data-heat-date="${day.date}"]`)
                      if (el) showTipAtEl(day, el)
                      else showTipAtPoint(day, window.innerWidth / 2, 120)
                      return
                    }
                    let col = -1
                    let row = -1
                    for (let c = 0; c < len; c++) {
                      const r = block.weeks[c]?.findIndex((d) => d?.date === tip.day.date) ?? -1
                      if (r >= 0) {
                        col = c
                        row = r
                        break
                      }
                    }
                    if (col < 0) {
                      // 当前 tip 不在本块（如移动端跨半年块切换焦点），落到本块首/尾有效日
                      const flat = block.weeks.flat().filter((d): d is HeatDay => !!d)
                      const day = e.key === 'End' ? flat[flat.length - 1] : flat[0]
                      if (!day) return
                      const el = e.currentTarget.querySelector<HTMLElement>(`[data-heat-date="${day.date}"]`)
                      if (el) showTipAtEl(day, el)
                      else showTipAtPoint(day, window.innerWidth / 2, 120)
                      return
                    }
                    let nextCol = col
                    let nextRow = row
                    if (e.key === 'ArrowLeft') nextCol = Math.max(0, col - 1)
                    else if (e.key === 'ArrowRight') nextCol = Math.min(len - 1, col + 1)
                    else if (e.key === 'ArrowUp') nextRow = Math.max(0, row - 1)
                    else if (e.key === 'ArrowDown') nextRow = Math.min(6, row + 1)
                    else if (e.key === 'Home') {
                      nextCol = 0
                      nextRow = 0
                    } else if (e.key === 'End') {
                      nextCol = len - 1
                      nextRow = 6
                    }
                    let day: HeatDay | null | undefined = block.weeks[nextCol]?.[nextRow]
                    if (!day) {
                      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                        const step = e.key === 'ArrowLeft' ? -1 : 1
                        for (let c = nextCol + step; c >= 0 && c < len; c += step) {
                          const d = block.weeks[c]?.[nextRow]
                          if (d) {
                            day = d
                            break
                          }
                        }
                      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        const step = e.key === 'ArrowUp' ? -1 : 1
                        for (let r = nextRow + step; r >= 0 && r < 7; r += step) {
                          const d = block.weeks[nextCol]?.[r]
                          if (d) {
                            day = d
                            break
                          }
                        }
                      } else {
                        const flat = block.weeks.flat().filter((d): d is HeatDay => !!d)
                        day = e.key === 'Home' ? flat[0] : flat[flat.length - 1]
                      }
                    }
                    if (!day) return
                    const el = e.currentTarget.querySelector<HTMLElement>(`[data-heat-date="${day.date}"]`)
                    if (el) showTipAtEl(day, el)
                    else showTipAtPoint(day, window.innerWidth / 2, 120)
                  }}
                >
                  {block.weeks.map((week, wi) =>
                    week.map((day, di) => {
                      if (!day) return <span key={`${wi}-${di}`} className="aspect-square" aria-hidden="true" />
                      const lvl = levelOf(day.km, maxKm)
                      return (
                        <div
                          key={day.date}
                          data-heat-date={day.date}
                          aria-hidden="true"
                          className="aspect-square w-full rounded-[2px] transition-transform hover:scale-125 hover:ring-1 hover:ring-accent sm:rounded-[3px]"
                          style={{ background: LEVEL_COLORS[lvl], gridColumn: wi + 1, gridRow: di + 1 }}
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

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line pt-3 sm:grid-cols-4">
        {[
          { label: `${monthPrefix}跑量`, value: fmtKm(stats.monthKm, 1), unit: 'km' },
          { label: `${monthPrefix}出勤`, value: String(stats.monthCount), unit: '次' },
          { label: '单日最长', value: fmtKm(stats.maxDay, 1), unit: 'km' },
          { label: '月均跑量', value: fmtKm(stats.avgPerMonth, 0), unit: 'km' },
        ].map((st) => (
          <div key={st.label} className="min-w-0">
            <div className="text-[11px] text-muted">{st.label}</div>
            <div className="num mt-1 text-sm font-bold leading-none">
              {st.value}
              <span className="ml-1 text-[11px] font-medium text-muted">{st.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {tip && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-fg px-2.5 py-1.5 text-[11px] leading-tight text-canvas shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          <div className="num font-semibold">{tip.day.date}</div>
          {tip.day.km > 0 ? (
            <div className="mt-0.5 opacity-80">
              {fmtKm(tip.day.km, 1)} km{tip.day.paceSec > 0 ? ` · ${fmtPace(tip.day.paceSec)}/km` : ''}
            </div>
          ) : (
            <div className="mt-0.5 opacity-60">休息日</div>
          )}
        </div>
      )}
    </section>
  )
}
