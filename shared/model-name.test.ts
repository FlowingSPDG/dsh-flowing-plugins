import { test } from 'node:test'
import assert from 'node:assert/strict'

import { displayModelName } from './model-name.ts'

test('displayModelName strips the Fireworks account and collection', () => {
  assert.equal(
    displayModelName('accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast'),
    'deepseek-v4p1-flash-1214-ultrafast',
  )
  assert.equal(
    displayModelName('accounts/fireworks/models/deepseek-v4p1-flash-1214'),
    'deepseek-v4p1-flash-1214',
  )
  assert.equal(
    displayModelName('accounts/fireworks/deployments/my-deployment'),
    'my-deployment',
  )
})

test('displayModelName strips an unknown Fireworks collection but keeps its name', () => {
  assert.equal(displayModelName('accounts/fireworks/datasets/my-dataset'), 'datasets/my-dataset')
})

test('displayModelName leaves other names unchanged', () => {
  assert.equal(displayModelName('Nexus Auto'), 'Nexus Auto')
  assert.equal(displayModelName('auto'), 'auto')
  assert.equal(displayModelName('glm-latest'), 'glm-latest')
  assert.equal(displayModelName('accounts/fireworks/'), 'accounts/fireworks/')
  assert.equal(displayModelName('accounts/fireworks/models/'), 'accounts/fireworks/models/')
})
