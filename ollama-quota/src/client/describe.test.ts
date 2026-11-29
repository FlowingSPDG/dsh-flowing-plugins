import assert from 'node:assert/strict'
import { test } from 'node:test'

import { describeBalance, type QuotaTranslate } from './describe.ts'

const en: Record<string, string> = {
  'balance.loading': 'loading',
  'balance.unconfigured': 'not set up',
  'balance.error': 'unavailable',
  'balance.label': '{remaining}/{allowance}',
  'balance.percent': 'session {session}% / week {weekly}%',
  'balance.title': 'Ollama Cloud balance',
  'balance.titleUnconfigured': 'unconfigured',
  'balance.titleError': 'error',
  'balance.envNote': 'set {env}',
  'balance.included': 'Included credit',
  'balance.purchased': 'Purchased credit',
  'balance.total': 'Total',
  'balance.period': 'Period',
  'balance.session': 'Session left',
  'balance.weekly': 'Week left',
}

const t = ((key: string, params?: Record<string, unknown>) => {
  const template = en[key] ?? key
  return Object.entries(params ?? {}).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  )
}) as unknown as QuotaTranslate

test('the USD chip shows the remaining credit while the card keeps the allowance', () => {
  const view = describeBalance({
    state: 'ok',
    fetchedAt: 1_700_000_000_000,
    stale: false,
    balance: {
      kind: 'usd',
      includedRemainingUsd: 12.5,
      includedAllowanceUsd: 60,
      purchasedUsd: 0,
      periodFrom: '2026-11-01',
      periodUntil: '2026-12-01',
    },
    error: null,
  }, t)

  assert.match(view.label, /12\.50/)
  assert.match(view.fullLabel, /12\.50.*60\.00/)
  assert.ok(view.bar !== null && Math.abs(view.bar - 12.5 / 60) < 0.001)
  assert.notEqual(view.updatedAt, null)
  assert.equal(view.rows.some((row) => row[0] === 'balance.updated'), false)
})

test('the percent chip keeps the session/week pair and warns near the limit', () => {
  const view = describeBalance({
    state: 'ok',
    fetchedAt: 1_700_000_000_000,
    stale: false,
    balance: {
      kind: 'percent',
      sessionRemainingPercent: 5,
      weeklyRemainingPercent: 20,
      purchasedUsd: 0,
    },
    error: null,
  }, t)

  assert.equal(view.label, 'session 5% / week 20%')
  assert.equal(view.tone, 'warn')
  assert.ok(view.bar !== null && Math.abs(view.bar - 0.05) < 0.001)
  assert.equal(view.rows.some((row) => row[0] === 'balance.updated'), false)
})

test('an unconfigured key explains the environment variable', () => {
  const view = describeBalance({ state: 'unconfigured', apiKeyEnv: 'OLLAMA_CLOUD_API_KEY' }, t)
  assert.equal(view.label, 'not set up')
  assert.equal(view.note, 'set OLLAMA_CLOUD_API_KEY')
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
