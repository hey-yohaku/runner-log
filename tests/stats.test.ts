import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildHeatmap,
  computePRs,
  filterByYear,
  filterByYearThrough,
  longestStreak,
  summarize,
  weeklyVolume,
  weightedMean,
} from '../src/utils/stats'
import type { Activity } from '../src/types/activity'

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'a1',
    date: '2025-12-10T07:00:00',
    name: '测试跑',
    type: 'easy',
    city: '运城',
    location: '运城市',
    distanceKm: 5,
    durationSec: 1500,
    paceSecPerKm: 300,
    avgHr: 150,
    maxHr: 170,
    avgCadence: 180,
    elevationGainM: 20,
    calories: 300,
    route: [],
    splits: [],
    hrZones: [300, 900, 300, 0, 0],
    ...overrides,
  }
}

test('filterByYearThrough 只保留指定年份截至月/日的活动', () => {
  const acts = [
    makeActivity({ id: 'y2025', date: '2025-06-15T23:59:59' }),
    makeActivity({ id: 'cutoff', date: '2026-06-15T23:59:59' }),
    makeActivity({ id: 'after', date: '2026-06-16T00:00:00' }),
    makeActivity({ id: 'other', date: '2025-06-10T10:00:00' }),
  ]
  const res = filterByYearThrough(acts, 2026, 5, 15)
  assert.deepEqual(res.map((a) => a.id), ['cutoff'])
})

test('filterByYearThrough 在平年遇到 2 月 29 日时钳制到 2 月 28 日', () => {
  const acts = [
    makeActivity({ id: 'feb28', date: '2027-02-28T23:59:59' }),
    makeActivity({ id: 'mar01', date: '2027-03-01T00:00:00' }),
  ]
  const res = filterByYearThrough(acts, 2027, 1, 29)
  assert.deepEqual(res.map((a) => a.id), ['feb28'])
})

test('weightedMean 按活动时长加权并忽略无效值', () => {
  const acts = [
    makeActivity({ id: 'a', durationSec: 100, avgHr: 150 }),
    makeActivity({ id: 'b', durationSec: 300, avgHr: 170 }),
    makeActivity({ id: 'zero', durationSec: 500, avgHr: 0 }),
  ]
  assert.equal(weightedMean(acts, (a) => a.avgHr), 165)
})

test('summarize 使用总时长/总距离计算平均配速', () => {
  const acts = [
    makeActivity({ id: 'a', distanceKm: 2, durationSec: 600 }),
    makeActivity({ id: 'b', distanceKm: 6, durationSec: 2400 }),
  ]
  const s = summarize(acts)
  assert.equal(s.totalKm, 8)
  assert.equal(s.avgPaceSec, 375)
  assert.equal(s.count, 2)
})

test('buildHeatmap 同日多次跑步按距离加权合并配速', () => {
  const acts = [
    makeActivity({ id: 'a', date: '2025-03-01T07:00:00', distanceKm: 2, paceSecPerKm: 300 }),
    makeActivity({ id: 'b', date: '2025-03-01T18:00:00', distanceKm: 6, paceSecPerKm: 400 }),
    makeActivity({ id: 'c', date: '2024-03-01T07:00:00', distanceKm: 10, paceSecPerKm: 350 }),
  ]
  const { weeks } = buildHeatmap(acts, 2025)
  const day = weeks.flat().find((d) => d?.date === '2025-03-01')
  assert.ok(day)
  assert.equal(day.km, 8)
  assert.equal(day.count, 2)
  assert.equal(day.paceSec, 375)
})

test('computePRs 计算 1K/5K/10K 最佳连续窗口及半马/全马等效时间', () => {
  const splits5 = [1, 2, 3, 4, 5].map((km) => ({ km, paceSec: 300, hr: 150, elevM: 4 }))
  const splits10 = Array.from({ length: 10 }, (_, i) => ({ km: i + 1, paceSec: 320, hr: 150, elevM: 4 }))
  const acts = [
    makeActivity({ id: 'fast5', date: '2025-01-01T07:00:00', distanceKm: 5, paceSecPerKm: 300, splits: splits5 }),
    makeActivity({ id: 'ten', date: '2025-02-01T07:00:00', distanceKm: 10, paceSecPerKm: 320, splits: splits10 }),
    makeActivity({ id: 'half', date: '2025-03-01T07:00:00', distanceKm: 21.5, paceSecPerKm: 300 }),
    makeActivity({ id: 'full', date: '2025-04-01T07:00:00', distanceKm: 42.3, paceSecPerKm: 310 }),
  ]
  const prs = computePRs(acts)
  const byKey = Object.fromEntries(prs.map((p) => [p.key, p]))
  assert.equal(byKey['1k'].timeSec, 300)
  assert.equal(byKey['5k'].timeSec, 1500)
  assert.equal(byKey['10k'].timeSec, 3200)
  assert.equal(byKey['half'].timeSec, Math.round(300 * 21.0975))
  assert.equal(byKey['full'].timeSec, Math.round(310 * 42.195))
  assert.equal(byKey['longest'].activityId, 'full')
})

test('computePRs 不会把中间缺公里的分段拼成 5K', () => {
  const splits = [
    { km: 1, paceSec: 250, hr: 150, elevM: 0 },
    { km: 2, paceSec: 250, hr: 150, elevM: 0 },
    { km: 4, paceSec: 250, hr: 150, elevM: 0 },
    { km: 5, paceSec: 250, hr: 150, elevM: 0 },
    { km: 6, paceSec: 250, hr: 150, elevM: 0 },
  ]
  const prs = computePRs([makeActivity({ id: 'gap', distanceKm: 6, splits })])
  assert.equal(prs.find((p) => p.key === '5k'), undefined)
})

test('computePRs 半马/全马忽略缺少配速（paceSecPerKm=0）的记录', () => {
  const acts = [
    makeActivity({ id: 'broken', date: '2025-03-01T07:00:00', distanceKm: 21.5, paceSecPerKm: 0, durationSec: 0 }),
    makeActivity({ id: 'valid', date: '2025-04-01T07:00:00', distanceKm: 21.5, paceSecPerKm: 300 }),
  ]
  const prs = computePRs(acts)
  assert.equal(prs.find((p) => p.key === 'half')?.activityId, 'valid')
  const onlyBroken = computePRs([acts[0]])
  assert.equal(onlyBroken.find((p) => p.key === 'half'), undefined)
})

test('longestStreak 统计连续跑步天数', () => {
  const acts = [
    makeActivity({ id: '1', date: '2025-01-01T07:00:00' }),
    makeActivity({ id: '2', date: '2025-01-02T07:00:00' }),
    makeActivity({ id: '3', date: '2025-01-03T18:00:00' }),
    makeActivity({ id: '4', date: '2025-01-05T07:00:00' }),
    makeActivity({ id: '5', date: '2025-01-06T07:00:00' }),
  ]
  assert.equal(longestStreak(acts), 3)
})

test('filterByYear 按年份过滤', () => {
  const acts = [
    makeActivity({ id: 'a', date: '2025-01-01T07:00:00' }),
    makeActivity({ id: 'b', date: '2026-01-01T07:00:00' }),
  ]
  assert.deepEqual(filterByYear(acts, 2025).map((a) => a.id), ['a'])
  assert.equal(filterByYear(acts, 'all').length, 2)
})

test('weeklyVolume 过去年份固定 12 周且按周一到周日归桶', () => {
  const acts = [
    makeActivity({ id: 'mon', date: '2025-12-08T07:00:00', distanceKm: 5 }),
    makeActivity({ id: 'sun', date: '2025-12-14T23:00:00', distanceKm: 10 }),
    makeActivity({ id: 'next', date: '2025-12-15T00:00:00', distanceKm: 7 }),
  ]
  const weeks = weeklyVolume(acts, 2025)
  assert.equal(weeks.length, 12)
  const week = weeks.find((w) => w.label === '12/8')
  assert.ok(week)
  assert.equal(week.km, 15)
  assert.equal(week.count, 2)
  assert.equal(weeks.find((w) => w.label === '12/15')?.km, 7)
})
