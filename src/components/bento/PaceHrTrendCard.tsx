import { useMemo } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Activity, TrendPoint, YearFilter } from '../../types/activity'
import { monthlyVolume } from '../../utils/stats'
import { fmtPace } from '../../utils/format'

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
      {(p.paceSec ?? 0) > 0 && (
        <div className="num mt-1">
          均配 <span className="text-accent-text">{fmtPace(p.paceSec)}/km</span>
        </div>
      )}
      {(p.avgHr ?? 0) > 0 && <div className="num mt-0.5 text-muted">均心率 {p.avgHr} bpm</div>}
    </div>
  )
}

export default function PaceHrTrendCard({ activities, year }: Props) {
  const data = useMemo(() => monthlyVolume(activities, year).filter((d) => d.paceSec !== null), [activities, year])

  return (
    <section className="card col-span-12 flex flex-col p-5 md:col-span-6 lg:col-span-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="card-title">配速 &amp; 心率趋势</h2>
          <p className="mt-0.5 text-[11px] text-muted">月度平均 · 配速轴向上为更快</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 rounded bg-accent" /> 配速
          </span>
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 rounded bg-fg/50" /> 心率
          </span>
        </div>
      </div>

      <div className="h-[228px] w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted">暂无数据</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 6, right: 0, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="paceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
                interval="preserveStartEnd"
              />
              <YAxis
                yAxisId="pace"
                reversed
                domain={['dataMin - 8', 'dataMax + 8']}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => fmtPace(Number(v))}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
                width={46}
              />
              <YAxis
                yAxisId="hr"
                orientation="right"
                domain={['dataMin - 6', 'dataMax + 6']}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'DINish' }}
                width={30}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '3 3' }} />
              <Area
                yAxisId="pace"
                type="monotone"
                dataKey="paceSec"
                isAnimationActive={false}
                stroke="var(--accent)"
                strokeWidth={2}
                fill="url(#paceFill)"
                dot={{ r: 2, fill: 'var(--accent)', strokeWidth: 0 }}
                activeDot={{ r: 4 }}
              />
              <Line
                yAxisId="hr"
                type="monotone"
                dataKey="avgHr"
                isAnimationActive={false}
                stroke="var(--text-primary)"
                strokeOpacity={0.45}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}
