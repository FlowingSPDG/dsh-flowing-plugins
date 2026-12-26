import assert from 'node:assert/strict'
import { test } from 'node:test'

import { describeBalance, type QuotaTranslate } from './describe.ts'

const en: Record<string, string> = {
  'balance.loading': 'loading',
  'balance.unconfigured': 'not set up',
  'balance.error': 'unavailable',
  'balance.title': 'Fireworks Nexus usage',
  'balance.titleUnconfigured': 'unconfigured',
  'balance.titleError': 'error',
  'balance.envNote': 'set {env}',
  'balance.chip': 'month {monthly}% / 5h {session}%',
  'balance.plan': 'Plan',
  'balance.monthly': 'This month',
  'balance.session': '5-hour',
  'balance.usedRemaining': '{used}% used / {remaining}% left',
  'balance.resets': 'Resets {time}',
  'balance.period': 'Period',
  'balance.spend': 'Actual spend',
  'balance.savings': 'Estimated savings',
  'balance.savingsValue': '{amount} ({percent}%)',
  'balance.cache': 'Cache hit',
  'balance.tokens': 'Tokens',
  'balance.tokenSplit': 'in {input} / cached {cached} / out {output}',
  'balance.savingsUnavailable': 'Savings unavailable',
}

const t = ((key: string, params?: Record<string, unknown>) => {
  const template = en[key] ?? key
  return Object.entries(params ?? {}).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  )
}) as unknown as QuotaTranslate

test('the chip shows remaining monthly and 5-hour percentages and the card keeps the detail', () => {
  const view = describeBalance({
    state: 'ok',
    fetchedAt: 1_700_000_000_000,
    stale: false,
    balance: {
      kind: 'nexus',
      plan: { tier: 'PRO', state: 'ACTIVE', periodStart: '2026-12-20T00:00:00Z', periodEnd: '2026-12-28T00:00:00Z' },
      monthly: { usedPercent: 1.165860975, startTime: '2026-12-20T00:00:00Z', endTime: '2026-12-28T00:00:00Z' },
      session: { usedPercent: 1.402171875, startTime: '2026-12-26T08:58:53Z', endTime: '2026-12-26T13:58:53Z' },
      overageStatus: 'OVERAGE_STATUS_DISABLED',
      spend: {
        actualUsd: 0.35417064,
        baselineUsd: 12.6077796,
        savingsUsd: 12.25360896,
        savingsFraction: 0.9719085635031247,
        cacheHitFraction: 0.9511376495166243,
        inputTokens: 1_131_295,
        outputTokens: 183_916,
        cacheReadTokens: 22_021_398,
        cacheWriteTokens: 0,
        currency: 'USD',
        startDate: '2026-12-20T00:00:00.000Z',
        endDate: '2026-12-28T00:00:00.000Z',
      },
      spendError: null,
    },
    error: null,
  }, t)

  assert.equal(view.label, 'month 99% / 5h 99%')
  assert.equal(view.fullLabel, view.label)
  assert.equal(view.tone, 'ok')
  assert.ok(view.bar !== null && Math.abs(view.bar - 0.9883414) < 0.001)
  assert.notEqual(view.updatedAt, null)
  assert.equal(view.rows.find((row) => row[0] === 'Plan')?.[1], 'Pro')
  assert.match(view.rows.find((row) => row[0] === 'This month')?.[1] ?? '', /1\.2% used \/ 98\.8% left/)
  assert.match(view.rows.find((row) => row[0] === 'This month')?.[1] ?? '', /Resets/)
  assert.match(view.rows.find((row) => row[0] === 'Actual spend')?.[1] ?? '', /0\.35/)
  assert.match(view.rows.find((row) => row[0] === 'Estimated savings')?.[1] ?? '', /97%/)
  assert.equal(view.rows.find((row) => row[0] === 'Cache hit')?.[1], '95%')
})

test('the chip warns when either remaining percentage reaches ten percent', () => {
  const view = describeBalance({
    state: 'ok',
    fetchedAt: 1_700_000_000_000,
    stale: false,
    balance: {
      kind: 'nexus',
      plan: { tier: 'PRO', state: 'ACTIVE', periodStart: null, periodEnd: null },
      monthly: { usedPercent: 95, startTime: null, endTime: null },
      session: { usedPercent: 50, startTime: null, endTime: null },
      overageStatus: null,
      spend: null,
      spendError: null,
    },
    error: null,
  }, t)

  assert.equal(view.label, 'month 5% / 5h 50%')
  assert.equal(view.tone, 'warn')
  assert.ok(view.bar !== null && Math.abs(view.bar - 0.05) < 0.001)
})

test('an unconfigured key explains the environment variable', () => {
  const view = describeBalance({ state: 'unconfigured', apiKeyEnv: 'FIREWORKS_API_KEY' }, t)
  assert.equal(view.label, 'not set up')
  assert.equal(view.note, 'set FIREWORKS_API_KEY')
  assert.equal(view.updatedAt, null)
})

test('a failed reading keeps its message on the card', () => {
  const view = describeBalance({
    state: 'error',
    fetchedAt: null,
    balance: null,
    error: { message: 'gateway timed out' },
  }, t)
  assert.equal(view.label, 'unavailable')
  assert.equal(view.tone, 'error')
  assert.equal(view.note, 'gateway timed out')
  assert.equal(view.updatedAt, null)
})
