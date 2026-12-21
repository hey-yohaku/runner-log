import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Activity, TrendPoint, YearFilter } from '../../types/activity'
import { monthlyVolume, weeklyVolume } from '../../utils/stats'
import { fmtKm, fmtPace } from '../../utils/format'

interface Props {
  activities: Activity[]
  year: YearFilter
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: TrendPoint }[] }) {
  if (!active || !payload?.length) return null
  const p: TrendPoint = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-[11px] shadow-lg">
      <div className="font-semibold">{p.label}</div>
      <div className="num mt-1 text-fg">
        {fmtKm(p.km)} km · {p.count} 次
      </div>
      {(p.paceSec ?? 0) > 0 && <div className="num mt-0.5 text-muted">均配 {fmtPace(p.paceSec)}/km</div>}
    </div>
  )
}

export default function VolumeChartCard({ activities, year }: Props) {
  const [mode, setMode] = useState<'month' | 'week'>('month')
  const data = useMemo(
    () => (mode === 'month' ? monthlyVolume(activities, year) : weeklyVolume(activities, year)),
    [activities, year, mode],
  )
  const maxKm = useMemo(() => Math.max(...data.map((d) => d.km), 0), [data])
  const total = data.reduce((s, d) => s + d.km, 0)

  return (
    <section className="card col-span-12 flex flex-col p-5 lg:col-span-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="card-title">跑量趋势</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            区间累计 <span className="num font-semibold text-fg">{fmtKm(total)}</span> km
          </p>
        </div>
        <div className="flex rounded-lg border border-line bg-subtle p-0.5">
          {(['month', 'week'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                mode === m ? 'bg-card text-fg shadow-sm' : 'text-muted hover:text-fg'
              }`}
            >
              {m === 'month' ? '按月' : '按周'}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[228px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 4, left: -18, bottom: 0 }} barCategoryGap="24%">
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
              interval="preserveStartEnd"
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
              width={44}
            />
            <Tooltip cursor={{ fill: 'var(--accent-soft)' }} content={<ChartTooltip />} />
            <Bar dataKey="km" radius={[4, 4, 0, 0]} maxBarSize={26} isAnimationActive={false}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.km === maxKm && maxKm > 0 ? 'var(--accent)' : 'var(--heat-3)'} opacity={d.km === 0 ? 0 : 1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
