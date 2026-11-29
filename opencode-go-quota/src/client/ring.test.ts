import assert from 'node:assert/strict'
import { test } from 'node:test'

import { clampPercent, ringArc } from './ring.ts'

test('clampPercent keeps values inside the arc range', () => {
  assert.equal(clampPercent(-5), 0)
  assert.equal(clampPercent(0), 0)
  assert.equal(clampPercent(42.5), 42.5)
  assert.equal(clampPercent(100), 100)
  assert.equal(clampPercent(120), 100)
  assert.equal(clampPercent(Number.NaN), 0)
  assert.equal(clampPercent(Number.POSITIVE_INFINITY), 0)
})

test('ringArc leaves a zero window completely empty', () => {
  const arc = ringArc(0, 7)
  assert.equal(arc.dashArray, '43.98')
  assert.equal(arc.dashOffset, '43.98')
})

test('ringArc paints the consumed share of the circumference', () => {
  const arc = ringArc(50, 7)
  assert.equal(arc.dashArray, '43.98')
  assert.equal(arc.dashOffset, '21.99')
})

test('ringArc keeps a visible cap for a tiny nonzero window', () => {
  const radius = 7
  const circumference = 2 * Math.PI * radius
  const arc = ringArc(1, radius)
  assert.equal(arc.dashArray, circumference.toFixed(2))
  assert.equal(arc.dashOffset, (circumference - circumference * 0.045).toFixed(2))
})

test('ringArc clamps an exhausted window at a full circle', () => {
  const arc = ringArc(140, 7)
  assert.equal(arc.dashOffset, '0.00')
})
