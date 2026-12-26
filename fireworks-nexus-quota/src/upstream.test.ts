import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  moneyValue,
  normalizeAccounts,
  normalizePlan,
  normalizePlanUsage,
  normalizeSavings,
  normalizeUsers,
  parseRetryAfter,
  savingsRange,
  statusCode,
  tokenCount,
} from './upstream.ts'

test('normalizeAccounts and normalizeUsers read the resource names', () => {
  assert.deepEqual(
    normalizeAccounts({ accounts: [{ name: 'accounts/flowingspdg' }, { accountId: 'other' }, { name: '' }] }),
    ['flowingspdg', 'other'],
  )
  assert.deepEqual(
    normalizeUsers({ users: [{ name: 'accounts/flowingspdg/users/flowingspdg' }, { userId: 'second' }] }),
    ['flowingspdg', 'second'],
  )
})

test('normalizePlan picks the active plan and keeps its period', () => {
  const plan = normalizePlan({
    nexusPlans: [
      { tier: 'PRO', state: 'ENDED', currentPeriodStartTime: '2026-11-01T00:00:00Z' },
      { tier: 'PRO', state: 'ACTIVE', currentPeriodStartTime: '2026-12-20T00:00:00Z', currentPeriodEndTime: '2026-12-28T00:00:00Z' },
    ],
  })
  assert.deepEqual(plan, {
    tier: 'PRO',
    state: 'ACTIVE',
    periodStart: '2026-12-20T00:00:00Z',
    periodEnd: '2026-12-28T00:00:00Z',
  })
  assert.equal(normalizePlan({ nexusPlans: [{ tier: 'PRO', state: 'ENDED' }] }), null)
  assert.equal(normalizePlan({}), null)
})

test('normalizePlanUsage reads the monthly and rolling windows', () => {
  const usage = normalizePlanUsage({
    monthly: { usedPercent: 1.165860975, startTime: '2026-12-20T00:00:00Z', endTime: '2026-12-28T00:00:00Z' },
    rollingWindow: { usedPercent: 1.402171875, startTime: '2026-12-26T08:58:53Z', endTime: '2026-12-26T13:58:53Z' },
    overageStatus: 'OVERAGE_STATUS_DISABLED',
  })
  assert.equal(usage?.monthly.usedPercent, 1.165860975)
  assert.equal(usage?.session.usedPercent, 1.402171875)
  assert.equal(usage?.session.endTime, '2026-12-26T13:58:53Z')
  assert.equal(usage?.overageStatus, 'OVERAGE_STATUS_DISABLED')
  assert.equal(normalizePlanUsage({ monthly: { usedPercent: 1 } }), null)
  assert.equal(normalizePlanUsage(null), null)
})

test('moneyValue reads units and nanos, and tokenCount reads decimal strings', () => {
  assert.equal(moneyValue({ units: '12', nanos: 500_000_000 }), 12.5)
  assert.equal(moneyValue({ units: 0, nanos: 354_170_640 }), 0.35417064)
  assert.equal(moneyValue('nope'), 0)
  assert.equal(tokenCount('22021398'), 22_021_398)
  assert.equal(tokenCount(42), 42)
  assert.equal(tokenCount('nope'), 0)
  assert.equal(tokenCount(null), 0)
})

test('normalizeSavings folds the total row and echoes the query range', () => {
  const range = savingsRange(null, Date.UTC(2026, 11, 26, 12, 0))
  const spend = normalizeSavings({
    total: {
      actualTotalCost: { currencyCode: 'USD', units: '0', nanos: 354170640 },
      baselineCost: { currencyCode: 'USD', units: '12', nanos: 607779600 },
      estimatedSavings: { currencyCode: 'USD', units: '12', nanos: 253608960 },
      estimatedSavingsFraction: 0.9719085635031247,
      cacheHitRateFraction: 0.9511376495166243,
      inputTokens: '1131295',
      outputTokens: '183916',
      cacheReadInputTokens: '22021398',
      cacheWriteInputTokens: '0',
    },
  }, range)
  assert.ok(spend !== null)
  assert.ok(Math.abs(spend.actualUsd - 0.35417064) < 1e-12)
  assert.ok(Math.abs(spend.savingsUsd - 12.25360896) < 1e-12)
  assert.equal(spend.inputTokens, 1_131_295)
  assert.equal(spend.cacheReadTokens, 22_021_398)
  assert.equal(spend.startDate, range.startIso)
  assert.equal(spend.endDate, range.endIso)
  assert.equal(normalizeSavings({}, range), null)
})

test('savingsRange prefers the plan period and falls back to the UTC month', () => {
  const monthly = {
    usedPercent: 1,
    startTime: '2026-12-20T00:00:00Z',
    endTime: '2026-12-28T00:00:00Z',
  }
  const range = savingsRange(monthly, Date.UTC(2026, 11, 26, 12, 0))
  assert.deepEqual(range.start, { year: 2026, month: 12, day: 20 })
  assert.deepEqual(range.end, { year: 2026, month: 12, day: 28 })
  const fallback = savingsRange(null, Date.UTC(2026, 11, 26, 12, 0))
  assert.deepEqual(fallback.start, { year: 2026, month: 12, day: 1 })
  assert.deepEqual(fallback.end, { year: 2026, month: 12, day: 27 })
})

test('parseRetryAfter accepts seconds and statusCode maps the documented statuses', () => {
  assert.equal(parseRetryAfter('120'), 120)
  assert.equal(parseRetryAfter(' 1.5 '), 1.5)
  assert.equal(parseRetryAfter('Wed, 21 Oct 2015 07:28:00 GMT'), undefined)
  assert.equal(parseRetryAfter('0'), undefined)
  assert.equal(parseRetryAfter(null), undefined)
  assert.equal(statusCode(401), 'unauthorized')
  assert.equal(statusCode(403), 'forbidden')
  assert.equal(statusCode(404), 'not-found')
  assert.equal(statusCode(429), 'rate-limited')
  assert.equal(statusCode(503), 'unavailable')
  assert.equal(statusCode(500), 'http-500')
})
