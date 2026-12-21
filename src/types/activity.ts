export type ActivityType = 'easy' | 'tempo' | 'interval' | 'long' | 'trail' | 'race'

export interface Split {
  km: number
  paceSec: number
  hr: number
  elevM: number
}

export interface Activity {
  id: string
  date: string // ISO local datetime
  name: string
  type: ActivityType
  city: string
  location: string
  distanceKm: number
  durationSec: number
  paceSecPerKm: number
  avgHr: number
  maxHr: number
  avgCadence: number
  elevationGainM: number
  calories: number
  route: [number, number][] // [lat, lng]
  splits: Split[]
  hrZones: number[] // 5 zones in seconds
  note?: string
}

export interface YearSummary {
  totalKm: number
  count: number
  durationSec: number
  avgPaceSec: number
  elevationGainM: number
  avgHr: number
}

export interface HeatDay {
  date: string // YYYY-MM-DD
  km: number
  paceSec: number
  count: number
}

export interface TrendPoint {
  label: string
  km: number
  count: number
  paceSec: number | null
  avgHr: number | null
}

export interface PRItem {
  key: string
  label: string
  timeSec: number
  paceSec: number
  date: string
  activityId: string
  activityName: string
}

export type YearFilter = number | 'all'
