import { Trophy } from 'lucide-react'
import type { Activity, PRItem, YearFilter } from '../../types/activity'
import { fmtDuration, fmtKm, fmtPace, fmtDate } from '../../utils/format'

interface Props {
  prs: PRItem[]
  longestStreak: number
  onSelect: (a: Activity) => void
  allActivities: Activity[]
  year: YearFilter
}

export default function PersonalRecordsCard({ prs, longestStreak, onSelect, allActivities, year }: Props) {
  return (
    <section className="card col-span-12 flex flex-col p-5 md:col-span-6 lg:col-span-3">
      <div className="flex items-center justify-between">
        <h2 className="card-title">个人纪录 PR</h2>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-muted">{year === 'all' ? '生涯' : `${year} 年度`}</span>
          <Trophy size={15} className="text-accent" />
        </div>
      </div>

      <div className="mt-3 flex flex-1 flex-col divide-y divide-line">
        {prs.length === 0 && <div className="py-6 text-center text-[11px] text-muted">该时间段暂无纪录</div>}
        {prs.map((pr) => (
          <button
            key={pr.key}
            type="button"
            onClick={() => {
              const a = allActivities.find((x) => x.id === pr.activityId)
              if (a) onSelect(a)
            }}
            className="group flex items-center justify-between gap-2 py-2.5 text-left first:pt-1"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-fg group-hover:text-accent-text">{pr.label}</div>
              <div className="num mt-0.5 text-[11px] text-muted">
                {fmtDate(pr.date)} · {pr.paceSec > 0 ? `${fmtPace(pr.paceSec)}/km` : '--'}
              </div>
            </div>
            <div className="num shrink-0 text-sm font-bold">
              {pr.key === 'longest'
                ? (() => {
                    const a = allActivities.find((x) => x.id === pr.activityId)
                    return a ? `${fmtKm(a.distanceKm, 1)} km` : fmtDuration(pr.timeSec)
                  })()
                : fmtDuration(pr.timeSec)}
            </div>
          </button>
        ))}
        <div className="flex items-center justify-between py-2.5">
          <div className="text-xs font-semibold">最长连续打卡</div>
          <div className="num text-sm font-bold text-accent-text">{longestStreak} 天</div>
        </div>
      </div>
    </section>
  )
}
