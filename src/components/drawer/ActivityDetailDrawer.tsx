import { useEffect, useMemo, useRef } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { X, Flame, Gauge, Heart, Mountain, Route, Timer, Footprints, Calendar } from 'lucide-react'
import type { Activity } from '../../types/activity'
import type { Theme } from '../../hooks/useTheme'
import SingleRouteMap from '../common/SingleRouteMap'
import { TYPE_META, fmtDate, fmtDuration, fmtKm, fmtPace, fmtTime, weekdayCN } from '../../utils/format'

interface Props {
  activity: Activity | null
  theme: Theme
  onClose: () => void
}

interface ProfilePoint {
  km: string
  hr: number | null
  elev: number
}

function ProfileTooltip({ active, payload }: { active?: boolean; payload?: { payload: ProfilePoint }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-[11px] shadow-lg">
      <div className="font-semibold">{p.km}</div>
      <div className="num mt-1 text-accent-text">
        心率 {p.hr ? `${p.hr} bpm` : '--'}
      </div>
      <div className="num mt-0.5 text-muted">爬升 +{p.elev} m</div>
    </div>
  )
}

export default function ActivityDetailDrawer({ activity, theme, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!activity) return
    const previousFocus = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    // 打开后把焦点移到关闭按钮，关闭时归还给触发行
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key === 'Tab' && panel) {
        const nodes = panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        const focusable = Array.from(nodes).filter((el) => el.offsetParent !== null)
        if (focusable.length === 0) {
          e.preventDefault()
          panel.focus()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [activity, onClose])

  const splits = useMemo(() => activity?.splits ?? [], [activity])
  const validPaces = useMemo(() => splits.map((s) => s.paceSec).filter((p) => p > 0), [splits])
  const fastest = useMemo(() => (validPaces.length ? Math.min(...validPaces) : 0), [validPaces])
  const slowest = useMemo(() => (validPaces.length ? Math.max(...validPaces) : 0), [validPaces])
  const profile = useMemo(
    () => splits.map((s) => ({ km: `${s.km}K`, hr: s.hr > 0 ? s.hr : null, elev: s.elevM })),
    [splits],
  )
  const hrDomain = useMemo(() => {
    const vals = splits.map((s) => s.hr).filter((h) => h > 0)
    if (!vals.length) return [0, 200] as [number, number]
    return [Math.min(...vals) - 8, Math.max(...vals) + 8] as [number, number]
  }, [splits])
  const hrZoneTotal = useMemo(
    () => (activity ? (activity.hrZones || []).reduce((a, b) => a + b, 0) : 0),
    [activity],
  )

  if (!activity) return null
  const meta = TYPE_META[activity.type] ?? TYPE_META.easy
  const place =
    activity.location && activity.location !== activity.city && activity.location !== `${activity.city}市`
      ? `${activity.city} · ${activity.location}`
      : activity.city || activity.location

  const stats = [
    { icon: Route, label: '距离', value: fmtKm(activity.distanceKm, 2), unit: 'km' },
    { icon: Timer, label: '用时', value: fmtDuration(activity.durationSec), unit: '' },
    { icon: Gauge, label: '平均配速', value: fmtPace(activity.paceSecPerKm), unit: '/km' },
    {
      icon: Heart,
      label: '心率',
      value: activity.avgHr ? `${activity.avgHr}` : '--',
      unit: activity.maxHr ? `max ${activity.maxHr}` : activity.avgHr ? 'bpm' : '',
    },
    { icon: Footprints, label: '平均步频', value: activity.avgCadence ? `${activity.avgCadence}` : '--', unit: activity.avgCadence ? 'spm' : '' },
    { icon: Mountain, label: '累计爬升', value: `${activity.elevationGainM}`, unit: 'm' },
    { icon: Flame, label: '消耗', value: `${activity.calories}`, unit: 'kcal' },
    { icon: Calendar, label: '出发时间', value: fmtTime(activity.date), unit: weekdayCN(activity.date) },
  ]

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="animate-backdrop-in absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        id="activity-detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-drawer-title"
        tabIndex={-1}
        className="animate-slide-in relative flex h-full w-full flex-col border-l border-line bg-card shadow-2xl focus:outline-none sm:max-w-[580px]"
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2 py-0.5 font-semibold text-fg">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                {meta.label}
              </span>
              <span className="num">
                {fmtDate(activity.date)} · {weekdayCN(activity.date)} {fmtTime(activity.date)}
              </span>
            </div>
            <h2 id="activity-drawer-title" className="mt-2 truncate text-lg font-bold tracking-tight">
              {activity.name}
            </h2>
            <div className="mt-0.5 text-[11px] text-muted">{place}</div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="关闭详情"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-fg"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* key distance */}
          <div className="flex items-baseline gap-2">
            <span className="num text-5xl font-bold leading-none">{fmtKm(activity.distanceKm, 2)}</span>
            <span className="text-base font-semibold text-muted">KM</span>
          </div>

          {/* stats grid */}
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-line py-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] text-muted">
                  <s.icon size={12} /> {s.label}
                </div>
                <div className="num mt-1.5 text-sm font-bold leading-none">
                  {s.value}
                  {s.unit && <span className="ml-1 text-[11px] font-medium text-muted">{s.unit}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* map */}
          <div className="mt-5">
            <h3 className="card-label mb-2">GPS 轨迹</h3>
            <SingleRouteMap key={activity.id} route={activity.route} theme={theme} />
          </div>

          {/* splits */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="card-label">每公里分段配速</h3>
              {splits.length > 0 && (
                <span className="num text-[11px] text-muted">
                  最快 {fmtPace(fastest)} · 最慢 {fmtPace(slowest)}
                </span>
              )}
            </div>
            {splits.length === 0 ? (
              <div className="rounded-xl border border-line bg-subtle px-4 py-6 text-center text-xs text-muted">
                该记录暂无分段数据
              </div>
            ) : (
              <div className="space-y-1.5">
                {splits.map((s, i) => {
                  const isFastest = fastest > 0 && s.paceSec === fastest
                  const width = fastest > 0 && s.paceSec > 0 ? Math.max(35, Math.min(100, (fastest / s.paceSec) * 100)) : 35
                  return (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="num w-9 shrink-0 text-right text-[11px] font-semibold text-muted">{s.km}K</span>
                      <div className="h-5 flex-1 overflow-hidden rounded-md bg-subtle">
                        <div
                          className={`flex h-full items-center justify-end rounded-md pr-1.5 transition-all duration-500 ${
                            isFastest ? 'bg-accent' : 'bg-accent/35'
                          }`}
                          style={{ width: `${width}%` }}
                        >
                          <span className={`num text-[11px] font-bold ${isFastest ? 'text-on-accent' : 'text-fg'}`}>
                            {fmtPace(s.paceSec)}
                          </span>
                        </div>
                      </div>
                      <span className="num w-14 shrink-0 whitespace-nowrap text-right text-[11px] text-muted">
                        {s.hr > 0 ? `${s.hr} bpm` : '--'}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* hr zones */}
          {hrZoneTotal === 0 && (activity.hrZones?.length || 0) > 0 && (
            <div className="mt-5">
              <h3 className="card-label mb-2">心率区间分布</h3>
              <div className="rounded-xl border border-line bg-subtle/60 px-4 py-3 text-[11px] text-muted">
                {activity.avgHr > 0
                  ? '本次心率全程低于 Z1 下界（134 bpm），未计入心率区间。'
                  : '本次未记录到心率数据。'}
              </div>
            </div>
          )}
          {hrZoneTotal > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="card-label">心率区间分布</h3>
                <span className="num text-[11px] text-muted">区间内 {fmtDuration(hrZoneTotal)}</span>
              </div>
              <div className="space-y-1.5">
                {[
                  { name: 'Z1', desc: '恢复', color: 'var(--text-muted)' },
                  { name: 'Z2', desc: '有氧', color: 'var(--heat-2)' },
                  { name: 'Z3', desc: '节奏', color: 'var(--heat-3)' },
                  { name: 'Z4', desc: '阈值', color: 'var(--accent)' },
                  { name: 'Z5', desc: '无氧', color: '#D92D00' },
                ].map((z, i) => {
                  const sec = activity.hrZones?.[i] || 0
                  const pct = (sec / hrZoneTotal) * 100
                  return (
                    <div key={z.name} className="flex items-center gap-2.5">
                      <span className="num w-6 shrink-0 text-[11px] font-semibold">{z.name}</span>
                      <span className="w-7 shrink-0 text-[11px] text-muted">{z.desc}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: z.color }} />
                      </div>
                      <span className="num w-10 shrink-0 text-right text-[11px] text-muted">{pct.toFixed(1)}%</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* hr & elevation */}
          {profile.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="card-label">心率 &amp; 爬升剖面</h3>
                <div className="flex items-center gap-3 text-[11px] text-muted">
                  <span className="flex items-center gap-1">
                    <span className="h-0.5 w-3 rounded bg-accent" /> 心率
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-0.5 w-3 rounded bg-fg/40" /> 爬升
                  </span>
                </div>
              </div>
              <div className="h-[170px] w-full rounded-xl border border-line p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={profile} margin={{ top: 6, right: 0, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="hrFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="km"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      yAxisId="hr"
                      domain={hrDomain}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
                      width={40}
                    />
                    <YAxis yAxisId="elev" orientation="right" hide domain={[0, 'dataMax + 5']} />
                    <Tooltip content={<ProfileTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '3 3' }} />
                    <Area yAxisId="elev" isAnimationActive={false} type="monotone" dataKey="elev" stroke="var(--text-muted)" strokeWidth={1.2} fill="var(--bg-subtle)" fillOpacity={0.6} />
                    <Area yAxisId="hr" isAnimationActive={false} type="monotone" dataKey="hr" stroke="var(--accent)" strokeWidth={2} fill="url(#hrFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activity.note && (
            <div className="mt-5 rounded-xl border border-line bg-subtle/60 px-4 py-3 text-xs leading-relaxed text-muted">
              <span className="mr-1.5 font-semibold text-fg">备注</span>
              {activity.note}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
