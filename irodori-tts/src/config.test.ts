import { test } from 'node:test'
import assert from 'node:assert/strict'

import { DEFAULTS, resolveConfig } from './config.ts'

test('resolveConfig falls back to the documented defaults', () => {
  const resolved = resolveConfig(undefined)
  assert.equal(resolved.endpoint, DEFAULTS.endpoint)
  assert.equal(resolved.workingDirectory, '')
  assert.equal(resolved.python, '')
  assert.equal(resolved.serverScript, '')
  assert.equal(resolved.sampleRate, 48_000)
  assert.equal(resolved.maxCharacters, 900)
  assert.equal(resolved.startupSeconds, 180)
  assert.equal(resolveConfig(null).endpoint, DEFAULTS.endpoint)
  assert.equal(resolveConfig('nope').endpoint, DEFAULTS.endpoint)
})

test('resolveConfig trims strings and removes trailing slashes from the endpoint', () => {
  const resolved = resolveConfig({
    endpoint: '  http://127.0.0.1:8117///  ',
    workingDirectory: '  E:\\AI\\Irodori-TTS  ',
    python: '  C:\\Python\\python.exe  ',
    serverScript: '  E:\\AI\\Irodori-TTS\\tts_server.py  ',
  })
  assert.equal(resolved.endpoint, 'http://127.0.0.1:8117')
  assert.equal(resolved.workingDirectory, 'E:\\AI\\Irodori-TTS')
  assert.equal(resolved.python, 'C:\\Python\\python.exe')
  assert.equal(resolved.serverScript, 'E:\\AI\\Irodori-TTS\\tts_server.py')
})

test('resolveConfig coerces and floors numeric fields', () => {
  const resolved = resolveConfig({
    sampleRate: '24000',
    maxCharacters: '1200.4',
    startupSeconds: 30.6,
  })
  assert.equal(resolved.sampleRate, 24_000)
  assert.equal(resolved.maxCharacters, 1200)
  assert.equal(resolved.startupSeconds, 31)
  const zero = resolveConfig({ sampleRate: 0, maxCharacters: -5, startupSeconds: 0 })
  assert.equal(zero.sampleRate, 1)
  assert.equal(zero.maxCharacters, 1)
  assert.equal(zero.startupSeconds, 1)
  const invalid = resolveConfig({ sampleRate: 'nope', maxCharacters: Number.NaN, startupSeconds: 'nope' })
  assert.equal(invalid.sampleRate, DEFAULTS.sampleRate)
  assert.equal(invalid.maxCharacters, DEFAULTS.maxCharacters)
  assert.equal(invalid.startupSeconds, DEFAULTS.startupSeconds)
})

test('resolveConfig ignores empty strings rather than accepting them', () => {
  const resolved = resolveConfig({ endpoint: '   ', workingDirectory: '', python: '  ', serverScript: '' })
  assert.equal(resolved.endpoint, DEFAULTS.endpoint)
  assert.equal(resolved.workingDirectory, '')
  assert.equal(resolved.python, '')
  assert.equal(resolved.serverScript, '')
})
