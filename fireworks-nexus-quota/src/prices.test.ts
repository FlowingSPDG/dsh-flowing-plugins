import { test } from 'node:test'
import assert from 'node:assert/strict'

import { costOf, mergePriceOverrides, MODEL_PRICES, priceFor, priceKey, usablePrice } from './prices.ts'

test('priceKey strips the Fireworks account prefix and normalizes spot routers', () => {
  assert.equal(priceKey('accounts/fireworks/models/deepseek-v4p1-flash-1214'), 'deepseek-v4p1-flash-1214')
  assert.equal(
    priceKey('accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast'),
    'deepseek-v4p1-flash-1214-ultrafast',
  )
  assert.equal(priceKey('accounts/fireworks/routers/spot-deepseek-v4-flash'), 'deepseek-v4-flash-spot')
  assert.equal(priceKey('  DeepSeek-V4P1-Flash-1214  '), 'deepseek-v4p1-flash-1214')
})

test('priceFor reads the standard and mode-specific published rows', () => {
  assert.deepEqual(priceFor('accounts/fireworks/models/deepseek-v4p1-flash-1214', MODEL_PRICES), {
    input: 0.15,
    cached: 0.003,
    output: 0.60,
  })
  assert.deepEqual(priceFor('accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast', MODEL_PRICES), {
    input: 0.375,
    cached: 0.0075,
    output: 1.50,
  })
  assert.deepEqual(priceFor('accounts/fireworks/routers/deepseek-v4p1-flash-1214-spot', MODEL_PRICES), {
    input: 0.075,
    cached: 0.0015,
    output: 0.30,
  })
  assert.deepEqual(priceFor('accounts/fireworks/routers/glm-5p3-flex', MODEL_PRICES), {
    input: 0.70,
    cached: 0.13,
    output: 2.20,
  })
})

test('priceFor reports unpublished models and unusable rows', () => {
  assert.equal(priceFor('auto', MODEL_PRICES), undefined)
  assert.equal(priceFor('accounts/fireworks/routers/deepseek-v4p1-flash-1214-us', MODEL_PRICES), undefined)
  assert.equal(priceFor('   ', MODEL_PRICES), undefined)
  assert.equal(usablePrice({ input: 1, cached: 2 }), false)
  assert.equal(usablePrice({ input: 1, cached: 2, output: 3 }), true)
  assert.equal(usablePrice('nope'), false)
})

test('mergePriceOverrides normalizes keys and keeps the base table', () => {
  const merged = mergePriceOverrides(MODEL_PRICES, {
    'accounts/fireworks/routers/spot-my-model': { input: 1, cached: 0.1, output: 2 },
    '': { input: 9, cached: 9, output: 9 },
  })
  assert.deepEqual(priceFor('my-model-spot', merged), { input: 1, cached: 0.1, output: 2 })
  assert.deepEqual(priceFor('accounts/fireworks/models/deepseek-v4p1-flash-1214', merged), {
    input: 0.15,
    cached: 0.003,
    output: 0.60,
  })
  assert.equal(mergePriceOverrides(MODEL_PRICES, undefined), MODEL_PRICES)
  assert.equal(mergePriceOverrides(MODEL_PRICES, 'nope'), MODEL_PRICES)
  assert.equal(mergePriceOverrides(MODEL_PRICES, [1, 2]), MODEL_PRICES)
})

test('costOf prices input, cache-read, cache-write, and output separately', () => {
  const price = priceFor('deepseek-v4p1-flash', MODEL_PRICES)
  assert.ok(price !== undefined)
  assert.ok(Math.abs(costOf(price, { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 }) - 0.30) < 1e-12)
  assert.ok(Math.abs(costOf(price, { input: 0, output: 0, cacheRead: 0, cacheWrite: 1_000_000 }) - 0.30) < 1e-12)
  assert.ok(Math.abs(costOf(price, { input: 0, output: 0, cacheRead: 1_000_000, cacheWrite: 0 }) - 0.006) < 1e-12)
  assert.ok(Math.abs(costOf(price, { input: 0, output: 1_000_000, cacheRead: 0, cacheWrite: 0 }) - 1.20) < 1e-12)
})
