export function fmtPace(sec: number | null | undefined): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '--'
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  if (s === 60) return `${m + 1}'00"`
  return `${m}'${String(s).padStart(2, '0')}"`
}

export function fmtDuration(sec: number): string {
  if (!sec || sec <= 0) return '--'
  const total = Math.round(sec)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function fmtDurationCN(sec: number): string {
  if (!sec || sec <= 0) return '--'
  const totalMin = Math.round(sec / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h > 0) return `${h}h ${m}m`
  return `${totalMin} min`
}

export function fmtKm(km: number, digits = 1): string {
  return km.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

export function parseDate(s: string): Date {
  // "YYYY-MM-DDTHH:mm:ss" parsed as local time
  const [d, t = '00:00:00'] = s.split('T')
  const [y, m, day] = d.split('-').map(Number)
  const [hh, mm, ss] = t.split(':').map(Number)
  return new Date(y, m - 1, day, hh || 0, mm || 0, ss || 0)
}

export function fmtDate(s: string): string {
  const d = parseDate(s)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export function fmtDateShort(s: string): string {
  const d = parseDate(s)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export function fmtTime(s: string): string {
  const d = parseDate(s)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function weekdayCN(s: string): string {
  const d = parseDate(s)
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const TYPE_META: Record<string, { label: string; color: string }> = {
  easy: { label: '轻松跑', color: '#71717A' },
  tempo: { label: '节奏跑', color: '#F59E0B' },
  interval: { label: '间歇跑', color: '#EF4444' },
  long: { label: '长距离', color: '#3B82F6' },
  trail: { label: '越野', color: '#10B981' },
  race: { label: '比赛', color: '#FF5500' },
}
