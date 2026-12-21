import test from 'node:test'
import assert from 'node:assert/strict'
import { fmtDuration, fmtDurationCN, fmtPace } from '../src/utils/format'

test('fmtDuration 秒数四舍五入后正确进位', () => {
  assert.equal(fmtDuration(59.6), '1:00')
  assert.equal(fmtDuration(3599.6), '1:00:00')
  assert.equal(fmtDuration(3661.2), '1:01:01')
})

test('fmtDurationCN 分钟四舍五入后正确进位', () => {
  assert.equal(fmtDurationCN(3590), '1h 0m')
  assert.equal(fmtDurationCN(7190), '2h 0m')
  assert.equal(fmtDurationCN(59.6), '1 min')
})

test('fmtPace 秒数进位正确', () => {
  assert.equal(fmtPace(299.6), '5\'00"')
  assert.equal(fmtPace(0), '--')
})
