/**
 * Host half of Antigravity for DeepSeek Harness.
 *
 * Registers `antigravity_chat`, one `agy` conversation the model can keep
 * talking to by passing the returned conversation id back. The companion
 * `antigravity` subagent tool and the ACP provider row come from the bundle
 * patch, which mounts `@deepseek-ai/dsh-subagent-acp`; this host half owns only
 * the tool DSH cannot express as a subagent backend, because the ACP child is
 * one-shot by contract.
 *
 * @module @local/antigravity
 */

import { spawn } from 'node:child_process'
import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'

import { buildArgs, parseMessage } from './agy.ts'

/** Deployment-owned defaults for every chat turn. */
export interface Config {
  /** `agy` executable; defaults to `DSH_ANTIGRAVITY_BIN` then `agy`. */
  command?: string
  /** Model used when a call names none. */
  model?: string
  /** Execution mode used when a call names none. */
  mode?: string
  /** Approve tool requests for every call of this instance. */
  skipPermissions?: boolean
  /** Per-turn wall clock ceiling in milliseconds. */
  timeoutMs?: number
}

/** Stable Cordis plugin name. */
export const name = '@local/antigravity'

/** The chat tool needs the tool registry only. */
export const inject = ['tools']

/** Captured streams and exit status of one `agy` process. */
interface SpawnOutcome {
  stdout: string
  stderr: string
  code: number | null
}

/**
 * Run one `agy` process to completion.
 *
 * @param command - executable to spawn.
 * @param args - argv for that executable.
 * @param cwd - working directory, when the caller pinned one.
 * @param timeoutMs - wall clock ceiling; the process is killed when it expires.
 * @param signal - caller cancellation.
 * @returns streams and exit status.
 */
function runAgy(
  command: string,
  args: string[],
  cwd: string | undefined,
  timeoutMs: number,
  signal: AbortSignal,
): Promise<SpawnOutcome> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      ...(cwd === undefined ? {} : { cwd }),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = (settle: () => void): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      settle()
    }
    const onAbort = (): void => {
      child.kill()
      finish(() => reject(new Error('antigravity_chat was cancelled')))
    }
    const timer = setTimeout(() => {
      child.kill()
      finish(() => reject(new Error(`agy did not finish within ${timeoutMs} ms`)))
    }, timeoutMs)
    if (signal.aborted) {
      onAbort()
      return
    }
    signal.addEventListener('abort', onAbort, { once: true })
    child.stdout?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      stdout += chunk
    })
    child.stderr?.setEncoding('utf8')
    child.stderr?.on('data', (chunk: string) => {
      stderr += chunk
    })
    child.on('error', (error: Error) => {
      finish(() => reject(error))
    })
    child.on('close', (code: number | null) => {
      finish(() => resolve({ stdout, stderr, code }))
    })
  })
}

/**
 * Mount the chat tool.
 *
 * @param ctx - the plugin context.
 * @param config - deployment defaults.
 */
export function apply(ctx: Context, config: Config = {}): void {
  const command = config.command ?? process.env['DSH_ANTIGRAVITY_BIN'] ?? 'agy'
  const timeoutMs = config.timeoutMs ?? 20 * 60 * 1000

  ctx.tools.register(defineTool({
    name: 'antigravity_chat',
    description:
      'Talk to Google Antigravity (agy) and keep the dialogue going. Each call runs one turn of a real Antigravity CLI conversation; pass the returned conversation_id to continue that same conversation, so follow-up questions keep the earlier context. Use it when the work needs Antigravity\'s own agent, its Gemini 4/Claude models, or its Google AI plan quota. It is not a chat route for this session: your own model, tools, and workspace stay unchanged.',
    parameters: {
      prompt: { type: 'string', required: true, description: 'The turn to send.' },
      conversation_id: {
        type: 'string',
        description: 'Conversation to continue, from an earlier call. Omit to start a new one.',
      },
      model: {
        type: 'string',
        description: 'Model id from `agy models`, for example gemini-4-neon-xhigh.',
      },
      effort: {
        type: 'string',
        enum: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
        description: 'Thinking level for this turn, when the model supports it.',
      },
      mode: {
        type: 'string',
        enum: ['accept-edits', 'auto', 'plan'],
        description: 'Execution mode for this turn: edit, act, or plan only.',
      },
      cwd: { type: 'string', description: 'Absolute directory Antigravity works in.' },
      skip_permissions: {
        type: 'boolean',
        description: 'Approve every Antigravity tool request without prompting. Use sparingly.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          response: { type: 'string', required: true, description: 'The assistant turn.' },
          conversation_id: {
            type: 'string',
            required: true,
            description: 'Conversation to pass back on the next call.',
          },
          status: { type: 'string', required: true, description: 'Terminal status reported by agy.' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: value.response }],
    },
    async execute(args, exec) {
      const model = args.model ?? config.model
      const mode = args.mode ?? config.mode
      const skipPermissions = args.skip_permissions === true || config.skipPermissions === true
      const argv = buildArgs({
        prompt: args.prompt,
        ...(model === undefined ? {} : { model }),
        ...(mode === undefined ? {} : { mode }),
        ...(args.effort === undefined ? {} : { effort: args.effort }),
        ...(args.conversation_id === undefined ? {} : { conversationId: args.conversation_id }),
        ...(skipPermissions ? { skipPermissions } : {}),
      })
      const outcome = await runAgy(command, argv, args.cwd, timeoutMs, exec.signal)
      if (outcome.code !== 0) {
        const detail = outcome.stderr.trim().slice(0, 2000) || outcome.stdout.trim().slice(0, 2000)
        throw new Error(`agy exited with code ${String(outcome.code)}: ${detail}`)
      }
      return parseMessage(outcome.stdout)
    },
  }))
}
