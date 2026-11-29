import assert from 'node:assert/strict'
import { test } from 'node:test'

import { describeUsage, toneOf, WARN_PERCENT } from './describe.ts'
import type { TranslateFn } from './describe.ts'
import type { UsageSnapshot, UsageWindow } from '../wire.ts'

const en: Record<string, string> = {
  'usage.loading': 'loading',
  'usage.unconfigured': 'not set up',
  'usage.error': 'unavailable',
  'usage.label': '5h {rolling}% / wk {weekly}% / mo {monthly}%',
  'usage.labelCompact': '5h {rolling}% / wk {weekly}%',
  'usage.stale': '{label} (stale)',
  'usage.title': 'usage',
  'usage.titleUnconfigured': 'unconfigured',
  'usage.titleError': 'error',
  'usage.envNote': 'set {env}',
  'usage.rolling': '5h window',
  'usage.weekly': 'weekly',
  'usage.monthly': 'monthly',
  'usage.resetAt': 'resets {time}',
}

const t: TranslateFn = (key, params) => {
  const template = en[key] ?? key
  return Object.entries(params ?? {}).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template,
  )
}

function window(key: string, percent: number, status: string | null = null): UsageWindow {
  return { key, label: key, percent, resetsAt: null, status }
}

function snapshot(
  overrides: Partial<UsageSnapshot> = {},
  windows: UsageWindow[] = [window('rolling', 12), window('weekly', 50), window('monthly', 42)],
): UsageSnapshot {
  return {
    state: 'ok',
    apiKeyEnv: 'OPENCODE_GO_API_KEY',
    fetchedAt: 1_700_000_000_000,
    stale: false,
    usage: { windows },
    error: null,
    ...overrides,
  }
}

test('toneOf switches at the warning and limit thresholds', () => {
  assert.equal(toneOf(0), 'ok')
  assert.equal(toneOf(WARN_PERCENT - 1), 'ok')
  assert.equal(toneOf(WARN_PERCENT), 'warn')
  assert.equal(toneOf(99), 'warn')
  assert.equal(toneOf(100), 'error')
  assert.equal(toneOf(Number.NaN), 'muted')
})

test('describeUsage keeps the compact label to the two live windows', () => {
  const view = describeUsage(snapshot(), t)
  assert.equal(view.state, 'ok')
  assert.equal(view.compactLabel, '5h 12% / wk 50%')
  assert.equal(view.label, '5h 12% / wk 50% / mo 42%')
  assert.equal(view.monthlyAlert, false)
  assert.deepEqual(view.windows.map((item) => item.tone), ['ok', 'ok', 'ok'])
  assert.notEqual(view.updatedAt, null)
})

test('describeUsage calls out the monthly window only near its limit', () => {
  const view = describeUsage(
    snapshot({}, [window('rolling', 10), window('weekly', 20), window('monthly', WARN_PERCENT)]),
    t,
  )
  assert.equal(view.monthlyAlert, true)
  assert.equal(view.windows[2]?.tone, 'warn')
})

test('describeUsage treats a rate-limited window as a hard alert', () => {
  const view = describeUsage(
    snapshot({}, [
      window('rolling', 10),
      window('weekly', 20),
      window('monthly', 40, 'rate-limited'),
    ]),
    t,
  )
  assert.equal(view.monthlyAlert, true)
  assert.equal(view.windows[2]?.tone, 'error')
})

test('describeUsage keeps the last reading and exposes a stale warning', () => {
  const view = describeUsage(
    snapshot({
      state: 'error',
      stale: true,
      error: { code: 'network', message: 'gateway timed out' },
    }),
    t,
  )
  assert.equal(view.state, 'ok')
  assert.equal(view.stale, true)
  assert.equal(view.tone, 'warn')
  assert.equal(view.warning, 'gateway timed out')
  assert.match(view.label, /\(stale\)$/)
})

test('describeUsage reports an unconfigured key with setup guidance', () => {
  const view = describeUsage(
    snapshot({ state: 'unconfigured', usage: null, fetchedAt: null }),
    t,
  )
  assert.equal(view.state, 'unconfigured')
  assert.equal(view.headline, 'unconfigured')
  assert.deepEqual(view.notes, [['set OPENCODE_GO_API_KEY', null]])
})

test('describeUsage reports a failed first read as an error with its message', () => {
  const view = describeUsage(
    snapshot({
      state: 'error',
      usage: null,
      fetchedAt: null,
      error: { code: 'unauthorized', message: 'invalid key' },
    }),
    t,
  )
  assert.equal(view.state, 'error')
  assert.equal(view.tone, 'error')
  assert.equal(view.warning, 'invalid key')
  assert.equal(view.updatedAt, null)
})
