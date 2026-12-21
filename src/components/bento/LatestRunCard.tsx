import { ArrowUpRight, Heart, Timer, Footprints } from 'lucide-react'
import type { Activity } from '../../types/activity'
import MiniRouteSvg from '../common/MiniRouteSvg'
import { fmtDate, fmtKm, fmtPace, fmtTime, weekdayCN } from '../../utils/format'

interface Props {
  activity: Activity | null
  onSelect: (a: Activity) => void
}

export default function LatestRunCard({ activity, onSelect }: Props) {
  if (!activity) {
    return (
      <section className="card col-span-12 flex items-center justify-center p-5 md:col-span-6 lg:col-span-3">
        <span className="text-xs text-muted">暂无跑步记录</span>
      </section>
    )
  }
  return (
    <section className="card group col-span-12 flex flex-col p-5 transition-colors hover:border-accent focus-within:border-accent md:col-span-6 lg:col-span-3">
      <button
        type="button"
        onClick={() => onSelect(activity)}
        aria-label={`查看最近一次跑步：${activity.name}`}
        className="flex w-full flex-1 flex-col rounded-lg text-left"
      >
        <div className="flex items-center justify-between">
          <h2 className="card-title">最近一次跑步</h2>
          <ArrowUpRight size={15} className="text-muted transition-colors group-hover:text-accent" />
        </div>

        <div className="relative mt-3 min-h-[112px] flex-1 rounded-xl bg-subtle/60">
          <MiniRouteSvg
            route={activity.route}
            className="absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)]"
            strokeWidth={2.4}
            showEndpoints
          />
        </div>

        <div className="mt-3">
          <div className="truncate text-sm font-semibold">{activity.name}</div>
          <div className="num mt-0.5 text-[11px] text-muted">
            {fmtDate(activity.date)} · {weekdayCN(activity.date)} {fmtTime(activity.date)}
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="num text-3xl font-bold leading-none">{fmtKm(activity.distanceKm, 2)}</span>
          <span className="text-xs font-semibold text-muted">KM</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
          <div>
            <div className="flex items-center gap-1 text-[11px] text-muted">
              <Timer size={11} /> 配速
            </div>
            <div className="num mt-1 text-xs font-bold">{fmtPace(activity.paceSecPerKm)}</div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[11px] text-muted">
              <Heart size={11} /> 心率
            </div>
            <div className="num mt-1 text-xs font-bold">{activity.avgHr || '--'}</div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-[11px] text-muted">
              <Footprints size={11} /> 步频
            </div>
            <div className="num mt-1 text-xs font-bold">{activity.avgCadence || '--'}</div>
          </div>
        </div>
      </button>
    </section>
  )
}
