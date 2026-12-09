/**
 * Host half of Antigravity for DeepSeek Harness.
 *
 * Registers one model-facing tool, `antigravity`, that runs a real Google
 * Antigravity (agy) conversation over the Agent Client Protocol and returns its
 * answer. Unlike the stock Harness ACP subagent backend — one-shot, and
 * `agentOptions: false`, so it cannot name a model — this tool drives the
 * session itself: it picks the model and thinking level per call through
 * `session/set_config_option`, answers permission requests, streams the turn,
 * and can resume a stored conversation by id on a later call.
 *
 * @module @local/antigravity
 */

import type { Context } from '@deepseek-ai/cordis'
import { existsSync } from 'node:fs'
import { defineTool } from '@deepseek-ai/dsh-tools'

import { AcpClient, AcpError, type AcpPermission } from './acp.ts'
import { splitModel } from './model.ts'

/** Deployment-owned defaults for every call. */
export interface Config {
  /** `agy` executable; defaults to `DSH_ANTIGRAVITY_BIN` then `agy`. */
  command?: string
  /** Default model family, such as `gemini-4-neon`. */
  model?: string
  /** Default thinking level: `low`, `medium`, `high`, or `xhigh`. */
  effort?: string
  /** How to answer Antigravity tool requests; defaults to `allow`. */
  permission?: AcpPermission
  /** Per-request ceiling in milliseconds. */
  timeoutMs?: number
}

/** Stable Cordis plugin name. */
export const name = '@local/antigravity'

/** The tool needs the tool registry only. */
export const inject = ['tools']

/**
 * Resolve the CLI the installer places on Windows, falling back to PATH.
 *
 * @returns an absolute executable when the default install exists.
 */
function defaultBinary(): string {
  const local = process.env['LOCALAPPDATA']
  if (process.platform === 'win32' && local !== undefined) {
    const candidate = `${local}\\agy\\bin\\agy.exe`
    if (existsSync(candidate)) return candidate
  }
  return 'agy'
}


/**
 * Mount the Antigravity tool.
 *
 * @param ctx - the plugin context.
 * @param config - deployment defaults.
 */
export function apply(ctx: Context, config: Config = {}): void {
  const command = config.command ?? process.env['DSH_ANTIGRAVITY_BIN'] ?? defaultBinary()
  const timeoutMs = config.timeoutMs ?? 15 * 60 * 1000

  ctx.tools.register(defineTool({
    name: 'antigravity',
    description:
      'Hand one task to Google Antigravity (agy), a separate agent with its own tools and its own Google AI plan quota, and get its answer back. Name the model with `model` (gemini-4-neon, gemini-4-carbon, gemini-pro-orchestrator-neon, claude-opus-5-5, …) and the thinking level with `effort`; leave them out to inherit the Antigravity CLI default. Pass `session_id` from an earlier call to continue that same conversation, so follow-up questions keep the earlier context. This is not a chat route for this session: your own model, tools, and workspace stay unchanged.',
    parameters: {
      prompt: { type: 'string', required: true, description: 'The task or turn to send.' },
      model: {
        type: 'string',
        description: 'Model family (gemini-4-neon) or full id (gemini-4-neon-xhigh).',
      },
      effort: {
        type: 'string',
        enum: ['low', 'medium', 'high', 'xhigh'],
        description: 'Thinking level, when the model offers one.',
      },
      cwd: { type: 'string', description: 'Absolute directory Antigravity works in.' },
      session_id: {
        type: 'string',
        description: 'Conversation to continue, from an earlier call. Omit to start a new one.',
      },
      permission: {
        type: 'string',
        enum: ['allow', 'reject'],
        description: 'Answer Antigravity tool requests for this call; defaults to the deployment setting.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          response: { type: 'string', required: true, description: 'The assistant turn.' },
          session_id: {
            type: 'string',
            required: true,
            description: 'Pass this back to continue the conversation.',
          },
          stop_reason: { type: 'string', required: true, description: 'Why the turn ended.' },
          tools: {
            type: 'array',
            required: true,
            items: { type: 'string' },
            description: 'Antigravity tools that ran during the turn.',
          },
          thought_tokens: { type: 'number', required: true },
          output_tokens: { type: 'number', required: true },
        },
      },
      render: (_args, value) => [{ type: 'text', text: value.response }],
    },
    async execute(args, exec) {
      const cwd = args.cwd ?? process.cwd()
      let client: AcpClient | undefined
      let abort: (() => void) | undefined
      try {
        client = await AcpClient.open(
          {
            command,
            cwd,
            permission: (args.permission ?? config.permission ?? 'allow') as AcpPermission,
            requestTimeoutMs: timeoutMs,
            openTimeoutMs: 90_000,
          },
          args.session_id,
        )
        const opened = client
        abort = (): void => {
          void opened.cancel()
        }
        exec.signal.addEventListener('abort', abort, { once: true })
        // Match on category: agy names the ids itself, and third-party adapters
        // ship their own spellings, so the id is only a fallback.
        const find = (category: string, fallbackId: string) =>
          opened.configOptions.find((entry) => entry.category === category) ??
          opened.configOptions.find((entry) => entry.id === fallbackId)
        const modelOption = find('model', 'model')
        const effortOption = find('thought_level', 'thought_level')
        const families = (modelOption?.options ?? []).map((entry) => entry.value)
        const efforts = (effortOption?.options ?? []).map((entry) => entry.value)
        const requested = args.model ?? config.model
        if (requested !== undefined && requested !== '') {
          const split = splitModel(requested, families, efforts)
          if (split.model !== undefined && modelOption !== undefined) {
            await opened.setOption(modelOption.id, split.model)
          }
          if (split.effort !== undefined && effortOption !== undefined) {
            await opened.setOption(effortOption.id, split.effort)
          }
        }
        const effort = args.effort ?? config.effort
        if (effort !== undefined && effortOption !== undefined && efforts.includes(effort)) {
          await opened.setOption(effortOption.id, effort)
        }

        const turn = await opened.prompt(args.prompt)
        const usage = turn.usage ?? {}
        return {
          response: turn.text,
          session_id: opened.sessionId,
          stop_reason: turn.stopReason,
          tools: turn.tools.map((tool) => tool.title ?? tool.name),
          thought_tokens: usage['thoughtTokens'] ?? 0,
          output_tokens: usage['outputTokens'] ?? 0,
        }
      } catch (error) {
        if (error instanceof AcpError) {
          const hint = error.stage === 'session/new' || error.stage === 'session/resume' || error.stage === 'session/load'
            ? ' The Antigravity CLI has no ACP session: run `agy acp --login` once, then retry.'
            : ''
          throw new Error(`Antigravity (${error.stage}): ${error.message}.${hint}`)
        }
        throw error
      } finally {
        if (abort !== undefined) exec.signal.removeEventListener('abort', abort)
        await client?.close()
      }
    },
  }))
}
