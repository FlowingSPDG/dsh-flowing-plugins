import { test } from 'node:test'
import assert from 'node:assert/strict'

import { DEFAULTS, MIN_REFRESH_SECONDS, resolveConfig } from './config.ts'
import { priceFor } from './prices.ts'

test('resolveConfig falls back to the documented defaults', () => {
  const resolved = resolveConfig(undefined)
  assert.equal(resolved.apiKeyEnv, DEFAULTS.apiKeyEnv)
  assert.equal(resolved.apiBase, DEFAULTS.apiBase)
  assert.equal(resolved.refreshSeconds, DEFAULTS.refreshSeconds)
  assert.equal(resolved.ttlMs, 60_000)
  assert.equal(resolved.provider, DEFAULTS.provider)
  assert.equal(resolved.accountId, '')
  assert.equal(resolved.userId, '')
  assert.equal(resolveConfig(null).apiKeyEnv, DEFAULTS.apiKeyEnv)
  assert.equal(resolveConfig('nope').apiKeyEnv, DEFAULTS.apiKeyEnv)
})

test('resolveConfig floors the cache window at the endpoint budget', () => {
  assert.equal(resolveConfig({ refreshSeconds: 5 }).refreshSeconds, MIN_REFRESH_SECONDS)
  assert.equal(resolveConfig({ refreshSeconds: 0 }).refreshSeconds, MIN_REFRESH_SECONDS)
  assert.equal(resolveConfig({ refreshSeconds: 90 }).refreshSeconds, 90)
  assert.equal(resolveConfig({ refreshSeconds: '90' }).refreshSeconds, 90)
  assert.equal(resolveConfig({ refreshSeconds: Number.NaN }).refreshSeconds, DEFAULTS.refreshSeconds)
  assert.equal(resolveConfig({ refreshSeconds: 'nope' }).refreshSeconds, DEFAULTS.refreshSeconds)
})

test('resolveConfig trims strings and lower-cases the provider id', () => {
  const resolved = resolveConfig({
    apiKeyEnv: '  MY_KEY  ',
    apiBase: 'https://example.test///',
    provider: 'Fireworks-Nexus',
    accountId: ' acct ',
    userId: ' user ',
    prices: { ' My-Model ': { input: 1, cached: 0.1, output: 2 } },
  })
  assert.equal(resolved.apiKeyEnv, 'MY_KEY')
  assert.equal(resolved.apiBase, 'https://example.test')
  assert.equal(resolved.provider, 'fireworks-nexus')
  assert.equal(resolved.accountId, 'acct')
  assert.equal(resolved.userId, 'user')
  assert.deepEqual(priceFor('my-model', resolved.prices), {
    input: 1,
    cached: 0.1,
    output: 2,
  })
})

test('resolveConfig ignores empty strings rather than accepting them', () => {
  const resolved = resolveConfig({ apiKeyEnv: '   ', apiBase: '', provider: '', accountId: '  ', userId: '' })
  assert.equal(resolved.apiKeyEnv, DEFAULTS.apiKeyEnv)
  assert.equal(resolved.apiBase, DEFAULTS.apiBase)
  assert.equal(resolved.provider, DEFAULTS.provider)
  assert.equal(resolved.accountId, '')
  assert.equal(resolved.userId, '')
})
