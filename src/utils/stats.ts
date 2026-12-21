import type { Activity, HeatDay, PRItem, TrendPoint, YearFilter, YearSummary } from '../types/activity'
import { dayKey, parseDate } from './format'

export function getYears(activities: Activity[]): number[] {
  const set = new Set<number>()
  for (const a of activities) set.add(parseDate(a.date).getFullYear())
  return [...set].sort((a, b) => b - a)
}

export function filterByYear(activities: Activity[], year: YearFilter): Activity[] {
  if (year === 'all') return activities
  return activities.filter((a) => parseDate(a.date).getFullYear() === year)
}

/** 取某一自然年内截至指定月/日的活动，用于当前年份的 YTD 同期对比 */
export function filterByYearThrough(activities: Activity[], year: number, month: number, day: number): Activity[] {
  const cutoff = new Date(year, month, day, 23, 59, 59, 999)
  return activities.filter((a) => {
    const d = parseDate(a.date)
    return d.getFullYear() === year && d <= cutoff
  })
}

/** 按运动时长加权平均，避免短活动与长跑 1:1 平均导致口径偏差 */
export function weightedMean(activities: Activity[], selector: (a: Activity) => number): number {
  const valid = activities.filter((a) => selector(a) > 0)
  const totalWeight = valid.reduce((s, a) => s + (a.durationSec || 1), 0)
  if (!totalWeight) return 0
  return valid.reduce((s, a) => s + selector(a) * (a.durationSec || 1), 0) / totalWeight
}

export function summarize(activities: Activity[]): YearSummary {
  const totalKm = activities.reduce((s, a) => s + a.distanceKm, 0)
  const durationSec = activities.reduce((s, a) => s + a.durationSec, 0)
  const elevationGainM = activities.reduce((s, a) => s + a.elevationGainM, 0)
  return {
    totalKm,
    count: activities.length,
    durationSec,
    avgPaceSec: totalKm > 0 ? Math.round(durationSec / totalKm) : 0,
    elevationGainM,
    avgHr: Math.round(weightedMean(activities, (a) => a.avgHr)),
  }
}

/* ---------------- heatmap ---------------- */
export function buildHeatmap(activities: Activity[], year: number): { weeks: (HeatDay | null)[][]; monthLabels: { index: number; label: string }[]; maxKm: number } {
  const byDay = new Map<string, HeatDay>()
  for (const a of activities) {
    const d = parseDate(a.date)
    if (d.getFullYear() !== year) continue
    const key = dayKey(d)
    const cur = byDay.get(key)
    if (cur) {
      const prevKm = cur.km
      const newKm = prevKm + a.distanceKm
      // 同一天多次跑步按距离加权合并配速，与总用时/总距离口径一致
      cur.paceSec = newKm > 0 ? Math.round((cur.paceSec * prevKm + a.paceSecPerKm * a.distanceKm) / newKm) : 0
      cur.km = newKm
      cur.count += 1
    } else {
      byDay.set(key, { date: key, km: a.distanceKm, paceSec: a.paceSecPerKm, count: 1 })
    }
  }

  const start = new Date(year, 0, 1)
  // align to Monday
  const startDow = (start.getDay() + 6) % 7 // Mon=0
  const gridStart = new Date(start)
  gridStart.setDate(gridStart.getDate() - startDow)
  const end = new Date(year, 11, 31)
  const endDow = (end.getDay() + 6) % 7
  const gridEnd = new Date(end)
  gridEnd.setDate(gridEnd.getDate() + (6 - endDow))

  const weeks: (HeatDay | null)[][] = []
  const monthLabels: { index: number; label: string }[] = []
  let lastMonth = -1
  let cursor = new Date(gridStart)
  let weekIndex = 0
  while (cursor <= gridEnd) {
    const week: (HeatDay | null)[] = []
    for (let i = 0; i < 7; i++) {
      if (cursor.getFullYear() === year) {
        const key = dayKey(cursor)
        const found = byDay.get(key)
        week.push(found ?? { date: key, km: 0, paceSec: 0, count: 0 })
        if (i === 0 || cursor.getDate() === 1) {
          if (cursor.getMonth() !== lastMonth) {
            lastMonth = cursor.getMonth()
            monthLabels.push({ index: weekIndex, label: `${cursor.getMonth() + 1}月` })
          }
        }
      } else {
        week.push(null)
      }
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
    weekIndex++
  }
  const maxKm = Math.max(10, ...Array.from(byDay.values()).map((d) => d.km))
  return { weeks, monthLabels, maxKm }
}

/* ---------------- volume / trends ---------------- */
const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

export function monthlyVolume(activities: Activity[], year: YearFilter): TrendPoint[] {
  const now = new Date()
  if (year === 'all') {
    // last 12 months
    const out: TrendPoint[] = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const y = d.getFullYear()
      const m = d.getMonth()
      const acts = activities.filter((a) => {
        const ad = parseDate(a.date)
        return ad.getFullYear() === y && ad.getMonth() === m
      })
      const s = summarize(acts)
      out.push({ label: `${String(y).slice(2)}/${m + 1}`, km: Math.round(s.totalKm * 10) / 10, count: s.count, paceSec: s.avgPaceSec || null, avgHr: s.avgHr || null })
    }
    return out
  }
  const out: TrendPoint[] = []
  // 当前年份只展示到本月，避免年初出现整排未来空月份
  const monthCount = year === now.getFullYear() ? now.getMonth() + 1 : 12
  for (let m = 0; m < monthCount; m++) {
    const acts = activities.filter((a) => {
      const ad = parseDate(a.date)
      return ad.getFullYear() === year && ad.getMonth() === m
    })
    const s = summarize(acts)
    out.push({ label: MONTH_LABELS[m], km: Math.round(s.totalKm * 10) / 10, count: s.count, paceSec: s.avgPaceSec || null, avgHr: s.avgHr || null })
  }
  return out
}

export function weeklyVolume(activities: Activity[], year: YearFilter): TrendPoint[] {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  // 选定当前年份时以今天为终点，避免 1 月出现未来 10 周的空柱
  const refEnd = year === 'all' || year === now.getFullYear() ? today : new Date(year, 11, 31)
  // Monday 00:00 of the reference week（归零时分秒，避免周一白天的活动被归入上一周）
  const endMonday = new Date(refEnd)
  const dow = (endMonday.getDay() + 6) % 7
  endMonday.setDate(endMonday.getDate() - dow)
  endMonday.setHours(0, 0, 0, 0)
  const pool = year === 'all' ? activities : activities.filter((a) => parseDate(a.date).getFullYear() === year)
  const out: TrendPoint[] = []
  for (let i = 11; i >= 0; i--) {
    const ws = new Date(endMonday)
    ws.setDate(ws.getDate() - i * 7)
    const we = new Date(ws)
    we.setDate(we.getDate() + 7)
    const acts = pool.filter((a) => {
      const d = parseDate(a.date)
      return d >= ws && d < we
    })
    const s = summarize(acts)
    out.push({
      label: `${ws.getMonth() + 1}/${ws.getDate()}`,
      km: Math.round(s.totalKm * 10) / 10,
      count: s.count,
      paceSec: s.avgPaceSec || null,
      avgHr: s.avgHr || null,
    })
  }
  return out
}

/* ---------------- PRs ---------------- */
/** 把 splits 归一化为按公里序号升序的完整公里段 */
function fullKmSplits(activity: Activity) {
  return activity.splits
    .filter((s) => Math.abs(s.km - Math.round(s.km)) < 0.02 && Math.round(s.km) >= 1 && s.paceSec > 0)
    .slice()
    .sort((a, b) => a.km - b.km)
}

function bestWindow(activities: Activity[], kmCount: number): { timeSec: number; activity: Activity } | null {
  let best: { timeSec: number; activity: Activity } | null = null
  for (const a of activities) {
    const splits = fullKmSplits(a)
    if (splits.length < kmCount) continue
    for (let i = 0; i + kmCount <= splits.length; i++) {
      let contiguous = true
      let sum = 0
      for (let j = 0; j < kmCount; j++) {
        if (Math.round(splits[i + j].km) !== Math.round(splits[i].km) + j) {
          contiguous = false
          break
        }
        sum += splits[i + j].paceSec
      }
      if (!contiguous) continue
      if (!best || sum < best.timeSec) best = { timeSec: sum, activity: a }
    }
  }
  return best
}

export function computePRs(activities: Activity[]): PRItem[] {
  const items: PRItem[] = []
  // 1K：取所有完整公里段中最快的一公里
  let best1k: { timeSec: number; activity: Activity } | null = null
  for (const a of activities) {
    for (const s of fullKmSplits(a)) {
      if (!best1k || s.paceSec < best1k.timeSec) {
        best1k = { timeSec: s.paceSec, activity: a }
      }
    }
  }
  if (best1k) {
    items.push({ key: '1k', label: '最快 1K', timeSec: best1k.timeSec, paceSec: best1k.timeSec, date: best1k.activity.date, activityId: best1k.activity.id, activityName: best1k.activity.name })
  }
  for (const [key, label, kmCount] of [
    ['5k', '最快 5K', 5],
    ['10k', '最快 10K', 10],
  ] as const) {
    const b = bestWindow(activities, kmCount)
    if (b) items.push({ key, label, timeSec: b.timeSec, paceSec: Math.round(b.timeSec / kmCount), date: b.activity.date, activityId: b.activity.id, activityName: b.activity.name })
  }
  // Half & full: best pace among long runs, time scaled to race distance
  for (const [key, label, dist] of [
    ['half', '半程马拉松', 21.0975],
    ['full', '全程马拉松', 42.195],
  ] as const) {
    const eligible = activities.filter((a) => a.distanceKm >= dist * 0.97)
    if (!eligible.length) continue
    const best = eligible.reduce((m, a) => (a.paceSecPerKm < m.paceSecPerKm ? a : m))
    const timeSec = Math.round(best.paceSecPerKm * dist)
    items.push({ key, label, timeSec, paceSec: best.paceSecPerKm, date: best.date, activityId: best.id, activityName: best.name })
  }
  // Longest run
  if (activities.length) {
    const longest = activities.reduce((m, a) => (a.distanceKm > m.distanceKm ? a : m))
    items.push({
      key: 'longest',
      label: '最长单次',
      timeSec: longest.durationSec,
      paceSec: longest.paceSecPerKm,
      date: longest.date,
      activityId: longest.id,
      activityName: longest.name,
    })
  }
  return items
}

export function longestStreak(activities: Activity[]): number {
  const days = new Set<string>()
  for (const a of activities) days.add(dayKey(parseDate(a.date)))
  const sorted = [...days].sort()
  let best = 0
  let cur = 0
  let prev: Date | null = null
  for (const s of sorted) {
    const [y, m, d] = s.split('-').map(Number)
    const date = new Date(y, m - 1, d)
    if (prev) {
      const diff = Math.round((date.getTime() - prev.getTime()) / 86400000)
      cur = diff === 1 ? cur + 1 : 1
    } else cur = 1
    best = Math.max(best, cur)
    prev = date
  }
  return best
}

export function hrZonesTotal(activities: Activity[]): number[] {
  const totals = [0, 0, 0, 0, 0]
  for (const a of activities) {
    for (let i = 0; i < 5; i++) totals[i] += a.hrZones[i] || 0
  }
  return totals
}

export function paceHrMonthly(activities: Activity[], year: YearFilter): TrendPoint[] {
  return monthlyVolume(activities, year)
}
