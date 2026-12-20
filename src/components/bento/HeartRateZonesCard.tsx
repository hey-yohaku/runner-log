import { useMemo } from 'react'
import { HeartPulse } from 'lucide-react'
import type { Activity } from '../../types/activity'
import { hrZonesTotal } from '../../utils/stats'
import { fmtDurationCN } from '../../utils/format'

interface Props {
  activities: Activity[]
}

const ZONES = [
  { name: 'Z1', desc: '恢复', color: 'var(--text-muted)' },
  { name: 'Z2', desc: '有氧', color: 'var(--heat-2)' },
  { name: 'Z3', desc: '节奏', color: 'var(--heat-3)' },
  { name: 'Z4', desc: '阈值', color: 'var(--accent)' },
  { name: 'Z5', desc: '无氧', color: '#D92D00' },
]

export default function HeartRateZonesCard({ activities }: Props) {
  const { totals, total, avgCadence, avgHr } = useMemo(() => {
    const t = hrZonesTotal(activities)
    const sum = t.reduce((a, b) => a + b, 0)
    const cadActs = activities.filter((a) => a.avgCadence > 0)
    const hrActs = activities.filter((a) => a.avgHr > 0)
    return {
      totals: t,
      total: sum,
      avgCadence: cadActs.length ? Math.round(cadActs.reduce((s, a) => s + a.avgCadence, 0) / cadActs.length) : 0,
      avgHr: hrActs.length ? Math.round(hrActs.reduce((s, a) => s + a.avgHr, 0) / hrActs.length) : 0,
    }
  }, [activities])

  return (
    <section className="card col-span-12 flex flex-col p-5 md:col-span-6 lg:col-span-3">
      <div className="flex items-center justify-between">
        <h2 className="card-title">心率区间分布</h2>
        <HeartPulse size={15} className="text-accent" />
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-center gap-3">
        {ZONES.map((z, i) => {
          const pct = total > 0 ? (totals[i] / total) * 100 : 0
          return (
            <div key={z.name}>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="num font-semibold">{z.name}</span>
                  <span className="text-muted">{z.desc}</span>
                </span>
                <span className="num text-muted">{pct.toFixed(1)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: z.color }} />
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3">
        <div>
          <div className="text-[10px] text-muted">平均步频</div>
          <div className="num mt-1 text-lg font-bold leading-none">
            {avgCadence}
            <span className="ml-1 text-[10px] font-medium text-muted">spm</span>
          </div>
        </div>
        <div>
          <div className="text-[10px] text-muted">平均心率</div>
          <div className="num mt-1 text-lg font-bold leading-none">
            {avgHr}
            <span className="ml-1 text-[10px] font-medium text-muted">bpm</span>
          </div>
        </div>
        <div className="col-span-2 text-[10px] text-muted">
          区间累计时长 <span className="num text-fg">{fmtDurationCN(total)}</span>
        </div>
      </div>
    </section>
  )
}
