import assert from 'node:assert/strict'
import { test } from 'node:test'

import { buildArgs, parseMessage } from './agy.ts'

test('buildArgs covers a bare turn', () => {
  assert.deepEqual(buildArgs({ prompt: 'hello' }), ['-p', 'hello', '--output-format', 'json'])
})

test('buildArgs carries model, effort, conversation, mode and permissions', () => {
  assert.deepEqual(
    buildArgs({
      prompt: 'ship it',
      model: 'gemini-4-neon-xhigh',
      effort: 'xhigh',
      conversationId: 'b119ee0f',
      mode: 'accept-edits',
      skipPermissions: true,
    }),
    [
      '-p', 'ship it',
      '--output-format', 'json',
      '--model', 'gemini-4-neon-xhigh',
      '--effort', 'xhigh',
      '--conversation', 'b119ee0f',
      '--mode', 'accept-edits',
      '--dangerously-skip-permissions',
    ],
  )
})

test('parseMessage reads the documented json document', () => {
  const parsed = parseMessage(
    '{"conversation_id":"b119ee0f","status":"SUCCESS","response":"READY\\n","usage":{"total_tokens":14749}}',
  )
  assert.equal(parsed.conversation_id, 'b119ee0f')
  assert.equal(parsed.status, 'SUCCESS')
  assert.equal(parsed.response, 'READY\n')
  assert.equal(parsed.usage?.['total_tokens'], 14749)
})

test('parseMessage skips noise before the document', () => {
  const parsed = parseMessage('Fetching available models...\n{"status":"SUCCESS","response":"ok"}')
  assert.equal(parsed.response, 'ok')
  assert.equal(parsed.conversation_id, '')
})

test('parseMessage rejects a run without a json document', () => {
  assert.throws(() => parseMessage('error: not signed in'), /no JSON message/)
})
