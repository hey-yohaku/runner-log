import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Search } from 'lucide-react'
import type { Activity } from '../../types/activity'
import MiniRouteSvg from '../common/MiniRouteSvg'
import SelectMenu from '../common/SelectMenu'
import { TYPE_META, fmtDate, fmtDuration, fmtKm, fmtPace, fmtTime, weekdayCN } from '../../utils/format'

interface Props {
  activities: Activity[]
  onSelect: (a: Activity) => void
}

type SortKey = 'date' | 'distanceKm' | 'paceSecPerKm'

const DIST_FILTERS = [
  { key: 'all', label: '全部距离', test: () => true },
  { key: 'lt5', label: '< 5K', test: (km: number) => km < 5 },
  { key: '5-10', label: '5–10K', test: (km: number) => km >= 5 && km < 10 },
  { key: '10-21', label: '10–21K', test: (km: number) => km >= 10 && km < 21 },
  { key: '21+', label: '半马+', test: (km: number) => km >= 21 },
] as const

const SORT_OPTIONS = [
  { value: 'date:desc', label: '日期最新' },
  { value: 'date:asc', label: '日期最早' },
  { value: 'distanceKm:desc', label: '距离最远' },
  { value: 'distanceKm:asc', label: '距离最近' },
  { value: 'paceSecPerKm:asc', label: '配速最快' },
  { value: 'paceSecPerKm:desc', label: '配速最慢' },
]

const PAGE = 15

export default function ActivityTableCard({ activities, onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [distKey, setDistKey] = useState<string>('all')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [limit, setLimit] = useState(PAGE)

  useEffect(() => {
    setLimit(PAGE)
  }, [activities])

  const filtered = useMemo(() => {
    const distFilter = DIST_FILTERS.find((d) => d.key === distKey) ?? DIST_FILTERS[0]
    const q = query.trim().toLowerCase()
    const list = activities.filter((a) => {
      if (!distFilter.test(a.distanceKm)) return false
      if (!q) return true
      return (
        a.name.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.date.includes(q)
      )
    })
    const dir = sortDir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      if (sortKey === 'date') return a.date.localeCompare(b.date) * dir
      const av = a[sortKey]
      const bv = b[sortKey]
      if (sortKey === 'paceSecPerKm') {
        if (av <= 0 && bv <= 0) return 0
        if (av <= 0) return 1
        if (bv <= 0) return -1
      }
      return (av - bv) * dir
    })
  }, [activities, query, distKey, sortKey, sortDir])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    else {
      setSortKey(key)
      setSortDir(key === 'paceSecPerKm' ? 'asc' : 'desc')
    }
    setLimit(PAGE)
  }

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? sortDir === 'desc' ? <ArrowDown size={11} /> : <ArrowUp size={11} /> : null

  const th = 'flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted select-none'
  const ariaSort = (k: SortKey): 'ascending' | 'descending' | 'none' =>
    sortKey === k ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'

  return (
    <section className="card col-span-12 flex flex-col p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="card-title">跑步日志</h2>
          <p className="mt-0.5 text-[11px] text-muted">
            共 <span className="num font-semibold text-fg">{filtered.length}</span> 条记录
          </p>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 lg:w-52 lg:flex-none">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setLimit(PAGE)
                }}
                placeholder="搜索名称 / 地点 / 日期…"
                aria-label="搜索跑步记录"
                className="h-8 w-full rounded-lg border border-line bg-subtle pl-8 pr-3 text-xs text-fg outline-none placeholder:text-muted focus:border-accent"
              />
            </div>
            <div className="shrink-0 lg:hidden">
              <SelectMenu
                value={`${sortKey}:${sortDir}`}
                options={SORT_OPTIONS}
                onChange={(v) => {
                  const [k, d] = v.split(':') as [SortKey, 'asc' | 'desc']
                  setSortKey(k)
                  setSortDir(d)
                  setLimit(PAGE)
                }}
                ariaLabel="排序方式"
                buttonClassName="h-8 min-w-[96px] justify-between rounded-lg border border-line bg-subtle px-2.5 text-[11px] font-semibold text-fg hover:border-line-strong"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {DIST_FILTERS.map((d) => (
              <button
                key={d.key}
                type="button"
                aria-pressed={distKey === d.key}
                onClick={() => {
                  setDistKey(d.key)
                  setLimit(PAGE)
                }}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  distKey === d.key ? 'bg-accent text-on-accent' : 'bg-subtle text-muted hover:text-fg'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 手机端紧凑列表 */}
      <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2 lg:hidden">
        {filtered.slice(0, limit).map((a) => {
          const meta = TYPE_META[a.type] ?? TYPE_META.easy
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onSelect(a)}
              className="flex w-full items-center gap-3 rounded-xl border border-line bg-card p-3 text-left transition-colors hover:border-accent focus-visible:border-accent"
            >
              <div className="h-11 w-14 shrink-0 rounded-lg border border-line bg-subtle/60 p-1">
                <MiniRouteSvg route={a.route} className="h-full w-full" strokeWidth={3.5} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="truncate text-xs font-semibold">{a.name}</div>
                  <div className="num shrink-0 text-sm font-bold">{fmtKm(a.distanceKm, 2)} km</div>
                </div>
                <div className="num mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
                  <span>{fmtDate(a.date)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{a.paceSecPerKm > 0 ? `${fmtPace(a.paceSecPerKm)}/km` : '--'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{a.avgHr ? `${a.avgHr} bpm` : '--'}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                  <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: meta.color }} />
                  <span className="truncate">
                    {meta.label} · {a.city}
                  </span>
                </div>
              </div>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-xl border border-line px-4 py-10 text-center text-xs text-muted">没有匹配的跑步记录</div>
        )}
      </div>

      <div className="mt-4 hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
          <caption className="sr-only">跑步日志，按日期、距离、配速排序，点击行查看详情</caption>
          <thead>
            <tr>
              <th className="border-b border-line pb-2.5 pl-3 pr-3" aria-sort={ariaSort('date')}>
                <button type="button" className={th} onClick={() => toggleSort('date')}>
                  日期 / 时间 <SortIcon k="date" />
                </button>
              </th>
              <th className="border-b border-line pb-2.5 pr-3">
                <span className={th}>活动</span>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right" aria-sort={ariaSort('distanceKm')}>
                <button type="button" className={`${th} ml-auto`} onClick={() => toggleSort('distanceKm')}>
                  距离 <SortIcon k="distanceKm" />
                </button>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right" aria-sort={ariaSort('paceSecPerKm')}>
                <button type="button" className={`${th} ml-auto`} onClick={() => toggleSort('paceSecPerKm')}>
                  配速 <SortIcon k="paceSecPerKm" />
                </button>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right">
                <span className={`${th} ml-auto justify-end`}>用时</span>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right">
                <span className={`${th} ml-auto justify-end`}>心率</span>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right">
                <span className={`${th} ml-auto justify-end`}>步频</span>
              </th>
              <th className="border-b border-line pb-2.5 pr-3 text-right">
                <span className={`${th} ml-auto justify-end`}>爬升</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((a) => {
              const meta = TYPE_META[a.type] ?? TYPE_META.easy
              return (
                <tr
                  key={a.id}
                  tabIndex={0}
                  onClick={(e) => {
                    e.currentTarget.focus()
                    onSelect(a)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelect(a)
                    }
                  }}
                  aria-label={`查看 ${a.name} 详情`}
                  className="group cursor-pointer [&:last-child>td]:border-b-0 focus-visible:outline-none focus-visible:[&>td]:bg-subtle"
                >
                  <td className="rounded-l-lg border-b border-line/70 py-2.5 pl-3 pr-3 transition-colors group-hover:bg-subtle/80">
                    <div className="num text-xs font-semibold">{fmtDate(a.date)}</div>
                    <div className="num mt-0.5 text-[11px] text-muted">
                      {weekdayCN(a.date)} {fmtTime(a.date)}
                    </div>
                  </td>
                  <td className="border-b border-line/70 py-2.5 pr-3 transition-colors group-hover:bg-subtle/80">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-11 shrink-0 rounded-md border border-line bg-subtle/60 p-0.5">
                        <MiniRouteSvg route={a.route} className="h-full w-full" strokeWidth={3.5} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold group-hover:text-accent-text">{a.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                          {meta.label} · {a.city}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="num border-b border-line/70 py-2.5 pr-3 text-right text-xs font-bold transition-colors group-hover:bg-subtle/80">{fmtKm(a.distanceKm, 2)} km</td>
                  <td className="num border-b border-line/70 py-2.5 pr-3 text-right text-xs transition-colors group-hover:bg-subtle/80">{fmtPace(a.paceSecPerKm)}</td>
                  <td className="num border-b border-line/70 py-2.5 pr-3 text-right text-xs text-muted transition-colors group-hover:bg-subtle/80">{fmtDuration(a.durationSec)}</td>
                  <td className="num border-b border-line/70 py-2.5 pr-3 text-right text-xs transition-colors group-hover:bg-subtle/80">{a.avgHr || '--'}</td>
                  <td className="num border-b border-line/70 py-2.5 pr-3 text-right text-xs transition-colors group-hover:bg-subtle/80">{a.avgCadence || '--'}</td>
                  <td className="num rounded-r-lg border-b border-line/70 py-2.5 pr-3 text-right text-xs text-muted transition-colors group-hover:bg-subtle/80">{a.elevationGainM}m</td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-xs text-muted">
                  没有匹配的跑步记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {limit < filtered.length && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE)}
          className="mx-auto mt-4 inline-flex items-center gap-1 rounded-lg border border-line px-4 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-accent-text"
        >
          加载更多 <ChevronDown size={13} />
        </button>
      )}
    </section>
  )
}
