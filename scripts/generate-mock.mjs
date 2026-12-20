import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(__dirname, '../public/data/activities.json')

/* ---------- deterministic RNG ---------- */
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261220)
const rr = (min, max) => min + rand() * (max - min)
const ri = (min, max) => Math.floor(rr(min, max + 1))
const pick = (arr) => arr[Math.floor(rand() * arr.length)]

/* ---------- geo helpers ---------- */
const M_PER_DEG_LAT = 111320
const mPerDegLng = (lat) => 111320 * Math.cos((lat * Math.PI) / 180)

const CITIES = {
  上海: {
    center: [31.2304, 121.4737],
    spots: [
      { name: '世纪公园', lat: 31.2155, lng: 121.5515 },
      { name: '徐汇滨江', lat: 31.1825, lng: 121.4635 },
      { name: '滨江大道', lat: 31.2355, lng: 121.4905 },
      { name: '苏州河步道', lat: 31.2415, lng: 121.4525 },
      { name: '中山公园', lat: 31.2215, lng: 121.4205 },
      { name: '张江科学城', lat: 31.2055, lng: 121.5985 },
      { name: '大宁公园', lat: 31.2795, lng: 121.4565 },
    ],
  },
  杭州: {
    center: [30.2741, 120.1551],
    spots: [
      { name: '西湖环湖', lat: 30.2489, lng: 120.1435 },
      { name: '钱塘江滨', lat: 30.2085, lng: 120.2105 },
      { name: '西溪湿地', lat: 30.2705, lng: 120.0705 },
    ],
  },
  北京: {
    center: [39.9042, 116.4074],
    spots: [
      { name: '奥森公园', lat: 40.0055, lng: 116.3925 },
      { name: '什刹海', lat: 39.9395, lng: 116.3855 },
      { name: '朝阳公园', lat: 39.9445, lng: 116.4795 },
    ],
  },
  成都: {
    center: [30.5728, 104.0668],
    spots: [
      { name: '锦城湖', lat: 30.5595, lng: 104.0505 },
      { name: '天府绿道', lat: 30.5985, lng: 104.0805 },
    ],
  },
}

/**
 * Generate a plausible loop GPS track around a center whose perimeter ≈ distKm.
 * Returns [[lat, lng], ...] rounded to 5 decimals.
 */
function makeRoute(lat, lng, distKm, seed) {
  const r = mulberry32(seed)
  const baseR = (distKm * 1000) / (2 * Math.PI)
  const n = Math.max(36, Math.min(96, Math.round(36 + distKm * 2.2)))
  const p1 = r() * Math.PI * 2
  const p2 = r() * Math.PI * 2
  const p3 = r() * Math.PI * 2
  const ratio = 0.68 + r() * 0.64
  const rot = r() * Math.PI * 2
  const amp1 = 0.12 + r() * 0.1
  const amp2 = 0.05 + r() * 0.07
  const amp3 = 0.03 + r() * 0.04
  const latDeg = mPerDegLng(lat)
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2
    const radius =
      baseR * (1 + amp1 * Math.sin(2 * t + p1) + amp2 * Math.sin(3 * t + p2) + amp3 * Math.sin(5 * t + p3))
    // slight spiral so start/finish are a few meters apart
    const rr2 = radius * (1 + 0.02 * Math.sin(t / 2))
    let x = Math.cos(t) * rr2
    let y = Math.sin(t) * rr2 * ratio
    const xr = x * Math.cos(rot) - y * Math.sin(rot)
    const yr = x * Math.sin(rot) + y * Math.cos(rot)
    // random small jitter to look like real GPS
    const jx = (r() - 0.5) * baseR * 0.02
    const jy = (r() - 0.5) * baseR * 0.02
    const la = lat + (yr + jy) / M_PER_DEG_LAT
    const lo = lng + (xr + jx) / latDeg
    pts.push([Number(la.toFixed(5)), Number(lo.toFixed(5))])
  }
  return pts
}

/* ---------- run templates ---------- */
const RUN_TYPES = {
  easy: { label: '轻松跑', pace: [330, 380], hr: [138, 152], cadence: [172, 178], dist: [5, 10], elev: [4, 12] },
  tempo: { label: '节奏跑', pace: [285, 318], hr: [158, 172], cadence: [176, 182], dist: [8, 15], elev: [3, 10] },
  interval: { label: '间歇跑', pace: [270, 310], hr: [162, 178], cadence: [178, 186], dist: [6, 11], elev: [2, 6] },
  long: { label: 'LSD 长距离', pace: [335, 390], hr: [142, 158], cadence: [170, 176], dist: [16, 28], elev: [6, 18] },
  trail: { label: '越野跑', pace: [360, 430], hr: [145, 165], cadence: [166, 174], dist: [10, 20], elev: [14, 30] },
}

const NOTES = {
  easy: ['状态不错，呼吸很顺', '恢复跑，腿有点沉', '天气凉爽，跑感很轻', '下班后放松一下', ''],
  tempo: ['后程顶住了节奏', '前 2K 热身，后面稳住', '心率偏高但能说话', '配速均匀，满意'],
  interval: ['8×400m 完成，最后两组掉了点', '操场绕圈，组间走 200m', '冲刺激活', '感觉速度回来了'],
  long: ['周末 LSD，补给顺利', '30K 拉练前哨', '沿江一路跑到底', '最后一公里还能提速', ''],
  trail: ['爬升很酸，风景值了', '山路湿滑，放慢节奏', '越野拉练'],
}

const ACTIVITY_NAMES = {
  easy: ['晨跑', '夜跑', '午后慢跑', '恢复跑', '有氧跑'],
  tempo: ['节奏跑', '乳酸阈值跑', '定速巡航'],
  interval: ['间歇训练', '操场间歇', '速度课'],
  long: ['周末长距离', 'LSD 拉练', '长距离慢跑'],
  trail: ['山野越野', '越野拉练'],
}

const pad = (n) => String(n).padStart(2, '0')

function buildActivity(date, type, city, spot, distanceKm, opts = {}) {
  const tpl = RUN_TYPES[type]
  const isRace = opts.race
  const distKm = opts.raceDistance ?? Number(distanceKm.toFixed(2))
  const startHour = opts.hour ?? (type === 'long' || type === 'trail' ? ri(7, 9) : pick([6, 7, 19, 20]))
  const startMin = ri(0, 59)
  const startedAt = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(startHour)}:${pad(startMin)}:00`

  const basePace = isRace ? rr(268, 305) : rr(tpl.pace[0], tpl.pace[1])
  const avgHrBase = isRace ? rr(160, 172) : rr(tpl.hr[0], tpl.hr[1])
  const avgCadence = Math.round(rr(tpl.cadence[0], tpl.cadence[1]))
  const elevPerKm = rr(tpl.elev[0], tpl.elev[1])

  // splits
  const fullKm = Math.floor(distKm)
  const rem = Number((distKm - fullKm).toFixed(2))
  const splits = []
  let totalSec = 0
  let totalElev = 0
  let hrCursor = avgHrBase - rr(10, 16)
  const drift = isRace ? rr(-6, 4) : rr(-4, 12) // positive = fade
  const hrMax = Math.min(196, Math.round(avgHrBase + rr(12, 24)))

  for (let k = 1; k <= fullKm; k++) {
    let p = basePace + drift * (k / Math.max(fullKm, 1) - 0.5) + rr(-9, 9)
    if (type === 'interval') {
      // alternating fast/slow-ish kilometers
      p += k % 2 === 0 ? rr(-14, -4) : rr(6, 18)
    }
    if (type === 'trail') p += rr(-15, 25)
    if (isRace && k === fullKm) p -= rr(0, 10) // kick
    p = Math.max(240, Math.round(p))
    hrCursor += (avgHrBase - hrCursor) * 0.45 + rr(-2, 3)
    const hr = Math.round(Math.min(hrMax, hrCursor))
    const elevM = Math.round(elevPerKm * rr(0.5, 1.6))
    splits.push({ km: k, paceSec: p, hr, elevM })
    totalSec += p
    totalElev += elevM
  }
  if (rem >= 0.05) {
    const p = Math.max(235, Math.round(basePace + rr(-10, 10)))
    splits.push({ km: Number(rem.toFixed(2)), paceSec: p, hr: Math.round(Math.min(hrMax, hrCursor + rr(0, 4))), elevM: Math.round(elevPerKm * rem * rr(0.6, 1.4)) })
    totalSec += Math.round(p * rem)
    totalElev += splits[splits.length - 1].elevM
  }

  const durationSec = totalSec
  const paceSecPerKm = Math.round(durationSec / distKm)
  const avgHr = Math.round(splits.reduce((s, x) => s + x.hr, 0) / splits.length)
  const maxHr = Math.max(hrMax, Math.round(avgHr + rr(10, 22)))

  // HR zones (seconds)
  const intensity = (avgHr - 120) / 60 // ~0.2 easy .. 0.9 hard
  const zWeights = [
    Math.max(0.02, 0.42 - intensity * 0.42),
    Math.max(0.08, 0.5 - intensity * 0.3),
    Math.max(0.1, 0.3 + intensity * 0.18),
    Math.max(0.03, intensity * 0.42),
    Math.max(0.005, intensity * 0.22 - 0.03),
  ]
  const wSum = zWeights.reduce((a, b) => a + b, 0)
  const hrZones = zWeights.map((w) => Math.round((w / wSum) * durationSec))

  // route
  const jitterLat = rr(-0.012, 0.012)
  const jitterLng = rr(-0.012, 0.012)
  const route = makeRoute(spot.lat + jitterLat, spot.lng + jitterLng, distKm, Math.floor(rand() * 1e9))

  const namePrefix = isRace ? (distKm >= 42 ? '全程马拉松' : distKm >= 21 ? '半程马拉松' : '10K 路跑赛') : pick(ACTIVITY_NAMES[type])
  const name = isRace ? `${namePrefix} · ${spot.name}` : `${namePrefix} · ${spot.name}`

  return {
    id: `act-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(startHour)}${pad(startMin)}`,
    date: startedAt,
    name,
    type: isRace ? 'race' : type,
    city,
    location: spot.name,
    distanceKm: Number(distKm.toFixed(2)),
    durationSec,
    paceSecPerKm,
    avgHr,
    maxHr,
    avgCadence,
    elevationGainM: Math.round(totalElev),
    calories: Math.round(distKm * 65),
    route,
    splits,
    hrZones,
    note: isRace ? pick(['顺利完赛，达成目标', '赛道氛围太燃了', 'PB 达成！']) : pick(NOTES[type]),
  }
}

/* ---------- generate ~2 years of history ---------- */
const today = new Date()
today.setHours(0, 0, 0, 0)
const activities = []
let idCounter = 0

// Iterate day by day from 730 days ago to today
for (let d = 730; d >= 0; d--) {
  const date = new Date(today)
  date.setDate(date.getDate() - d)
  const dow = date.getDay() // 0 Sun
  const month = date.getMonth() + 1
  // seasonal factor: fewer runs in hot summer (Jul/Aug) and cold winter
  const season = month === 7 || month === 8 ? 0.55 : month === 12 || month === 1 ? 0.7 : 1
  const dayProb = (dow === 0 || dow === 6 ? 0.72 : 0.5) * season
  const roll = rand()
  if (roll > dayProb) continue

  // Decide city: mostly Shanghai, occasional trips
  let city = '上海'
  const tripRoll = rand()
  if (tripRoll < 0.09) city = '杭州'
  else if (tripRoll < 0.15) city = '北京'
  else if (tripRoll < 0.19) city = '成都'
  const cityInfo = CITIES[city]
  const spot = pick(cityInfo.spots)

  let type
  if (dow === 0 || dow === 6) {
    type = pick(['long', 'long', 'easy', 'tempo', 'trail'])
  } else {
    type = pick(['easy', 'easy', 'easy', 'tempo', 'interval'])
  }
  const tpl = RUN_TYPES[type]
  let dist = rr(tpl.dist[0], tpl.dist[1])
  if (type === 'long') dist = Math.round(dist * 2) / 2

  // Race days: a few per year
  const isRaceDay =
    (date.getMonth() === 2 && date.getDate() === 15) ||
    (date.getMonth() === 3 && date.getDate() === 21) ||
    (date.getMonth() === 9 && date.getDate() === 18) ||
    (date.getMonth() === 10 && date.getDate() === 8)

  if (isRaceDay) {
    const raceDist = date.getMonth() === 3 || date.getMonth() === 10 ? 42.195 : 21.0975
    const raceSpot = cityInfo.spots[0]
    activities.push(
      buildActivity(date, 'easy', city, raceSpot, raceDist, { race: true, raceDistance: raceDist, hour: 7 }),
    )
    continue
  }

  activities.push(buildActivity(date, type, city, spot, dist))
  idCounter++
}

// Ensure unique ids
const seen = new Set()
for (const a of activities) {
  if (seen.has(a.id)) a.id = `${a.id}-${++idCounter}`
  seen.add(a.id)
}

activities.sort((a, b) => b.date.localeCompare(a.date))

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(activities))
const sizeKb = (fs.statSync(OUT).size / 1024).toFixed(0)
console.log(`Generated ${activities.length} activities (${sizeKb} KB) -> ${OUT}`)
const totalKm = activities.reduce((s, a) => s + a.distanceKm, 0)
console.log(`Total distance: ${totalKm.toFixed(1)} km`)
