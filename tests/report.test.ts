import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateStaffing } from '../src/domain/report.ts'

test('six people cannot cover the required daily workload', () => {
  const result = calculateStaffing(6)
  assert.equal(result.status, 'deficit')
  assert.equal(result.balance, -6)
  assert.equal(result.hoursPerPerson, 8)
})
test('seven people cover 48 useful hours without exceeding seven hours each', () => {
  const result = calculateStaffing(7)
  assert.equal(result.status, 'balance')
  assert.ok(result.hoursPerPerson <= 7)
  assert.equal(result.balance, 1)
})
test('roster rounding covers seven positions every day, including 6/1', () => {
  const result = calculateStaffing(7)
  assert.equal(result.staffFiveDays, 10)
  assert.equal(result.staffSixDays, 9)
  assert.ok(result.staffSixDays * 6 >= result.requiredPerShift * 7)
  assert.ok((result.staffSixDays - 1) * 6 < result.requiredPerShift * 7)
})
test('absence reserve is a separate explicit assumption', () => {
  assert.equal(calculateStaffing(8, 0).staffWithReserve, 10)
  assert.equal(calculateStaffing(8, 20).staffWithReserve, 12)
  assert.equal(calculateStaffing(8, 25).staffWithReserve, 13)
  assert.equal(calculateStaffing(8).status, 'reserve')
})
test('invalid staffing values are rejected', () => {
  for (const value of [0, -1, 1.5, NaN]) assert.throws(() => calculateStaffing(value), RangeError)
})
