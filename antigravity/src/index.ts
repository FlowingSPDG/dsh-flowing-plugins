/**
 * Host half of Antigravity for DeepSeek Harness.
 *
 * Registers one model-facing tool, `antigravity`, that hands a task to a real
 * Google Antigravity (agy) agent and returns its answer. Unlike the stock Harness
 * ACP subagent backend — one-shot, and `agentOptions: false`, so it cannot name a
 * model — this tool drives the session itself: it picks the model and thinking
 * level per call through `session/set_config_option`, answers permission
 * requests, streams the turn, and keeps **one live conversation per working
 * directory** so later calls (from any Session in this process) continue the same
 * dialogue and Antigravity's own background work keeps running between them.
 *
 * @module @local/antigravity
 */

import { existsSync } from 'node:fs'
import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'

import { AcpClient, AcpError, type AcpPermission } from './acp.ts'
import { splitModel } from './model.ts'
import { createProvider } from './provider.ts'

/** Deployment-owned defaults for every call. */
export interface Config {
  /** `agy` executable; defaults to `DSH_ANTIGRAVITY_BIN` then the Windows install. */
  command?: string
  /** Default model family, such as `gemini-4-neon`. */
  model?: string
  /** Default thinking level: `low`, `medium`, `high`, or `xhigh`. */
  effort?: string
  /** How to answer Antigravity tool requests; defaults to `allow`. */
  permission?: AcpPermission
  /** Ceiling for one turn in milliseconds. */
  timeoutMs?: number
  /** Close an idle conversation after this long; defaults to 30 minutes. */
  idleTimeoutMs?: number
}

/** Stable Cordis plugin name. */
export const name = '@local/antigravity'

/** The tool needs the tool registry only. */
export const inject = ['tools']

/** One live Antigravity conversation held between calls. */
interface Conversation {
  client: AcpClient
  idle: ReturnType<typeof setTimeout> | undefined
}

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
  const idleTimeoutMs = config.idleTimeoutMs ?? 30 * 60 * 1000

  /** Live conversations, keyed by working directory or explicit session id. */
  const conversations = new Map<string, Conversation>()
  /** One serialized turn per key: agy accepts a single prompt at a time. */
  const turns = new Map<string, Promise<unknown>>()
  let freshCounter = 0

  const scheduleIdle = (key: string, conversation: Conversation): void => {
    if (conversation.idle !== undefined) clearTimeout(conversation.idle)
    conversation.idle = setTimeout(() => {
      conversations.delete(key)
      void conversation.client.close()
    }, idleTimeoutMs)
    conversation.idle.unref?.()
  }

  const connect = async (key: string, cwd: string, resume?: string): Promise<AcpClient> => {
    const existing = conversations.get(key)
    if (existing !== undefined && !existing.client.closed) {
      scheduleIdle(key, existing)
      return existing.client
    }
    if (existing !== undefined) {
      conversations.delete(key)
      void existing.client.close()
    }
    const client = await AcpClient.open(
      {
        command,
        cwd,
        permission: config.permission ?? 'allow',
        requestTimeoutMs: timeoutMs,
        openTimeoutMs: 90_000,
      },
      resume,
    )
    const conversation: Conversation = { client, idle: undefined }
    conversations.set(key, conversation)
    scheduleIdle(key, conversation)
    return client
  }

  ctx.effect(() => () => {
    for (const conversation of conversations.values()) {
      if (conversation.idle !== undefined) clearTimeout(conversation.idle)
      void conversation.client.close()
    }
    conversations.clear()
  }, 'antigravity: live conversations')

  // Publish the same backend on the subagent seam, so a stock `tool-subagent`
  // row (or any other delegator) can start Antigravity children by name.
  const provider = createProvider({
    command,
    ...(config.model === undefined ? {} : { model: config.model }),
    ...(config.effort === undefined ? {} : { effort: config.effort }),
    ...(config.permission === undefined ? {} : { permission: config.permission }),
    timeoutMs,
  })
  let registered = false
  const registerProvider = (scope: Context): void => {
    if (registered) return
    const service = (scope as unknown as {
      subagents?: { registerProvider(provider: unknown): void }
    }).subagents
    if (service === undefined) return
    service.registerProvider(provider)
    registered = true
  }
  // Cordis forbids touching an uninjected service, so the registration waits
  // for the seam instead of probing it eagerly.
  ctx.inject(['subagents'], (scope) => {
    registerProvider(scope)
  })
  ctx.effect(() => () => {
    void provider.close()
  }, 'antigravity: subagent provider')

  const serialize = <T>(key: string, run: () => Promise<T>): Promise<T> => {
    const previous = turns.get(key) ?? Promise.resolve()
    const next = previous.then(run, run)
    turns.set(key, next.then(() => undefined, () => undefined))
    return next
  }

  ctx.tools.register(defineTool({
    name: 'antigravity',
    description:
      'Hand one task to Google Antigravity (agy), a separate agent with its own tools and its own Google AI plan quota, and get its answer back. Antigravity keeps one live conversation per working directory: call it again with no arguments beyond `prompt` and you continue that same conversation, so its earlier context and its background work carry over. Name the model with `model` (gemini-4-neon, gemini-4-carbon, gemini-pro-orchestrator-neon, claude-opus-5-5, …) and the thinking level with `effort`; omit them to inherit what the conversation already uses. Use `fresh: true` to start a new conversation, or `session_id` to continue one you recorded earlier. This is not a chat route for this session: your own model, tools, and workspace stay unchanged.',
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
        description: 'Conversation to continue, from an earlier call. Omit to reuse this directory\'s conversation.',
      },
      fresh: {
        type: 'boolean',
        description: 'Start a new conversation instead of continuing the one for this directory.',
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
            description: 'Pass this back with `session_id` to continue the conversation later.',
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
      const explicit = args.session_id
      const key = explicit !== undefined && explicit !== ''
        ? `id:${explicit}`
        : args.fresh === true
          ? `new:${cwd}:${freshCounter++}`
          : `cwd:${cwd}`

      return serialize(key, async () => {
        let client: AcpClient | undefined
        let abort: (() => void) | undefined
        try {
          // A turn can outlive the idle window; hold the reaper off until it ends.
          const parked = conversations.get(key)
          if (parked?.idle !== undefined) {
            clearTimeout(parked.idle)
            parked.idle = undefined
          }
          client = await connect(key, cwd, explicit)
          const opened = client
          abort = (): void => {
            void opened.cancel()
          }
          exec.signal.addEventListener('abort', abort, { once: true })

          if (args.permission !== undefined) {
            // Per-call policy outranks the deployment default for this turn.
            opened.setPermission(args.permission)
          }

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
          // A dead or rejected session must not poison the pool.
          const conversation = conversations.get(key)
          if (conversation !== undefined) {
            conversations.delete(key)
            if (conversation.idle !== undefined) clearTimeout(conversation.idle)
            void conversation.client.close()
          }
          if (error instanceof AcpError) {
            const hint = error.stage === 'session/new' || error.stage === 'session/resume' || error.stage === 'session/load'
              ? ' The Antigravity CLI has no ACP session: run `agy acp --login` once, then retry.'
              : ''
            throw new Error(`Antigravity (${error.stage}): ${error.message}.${hint}`)
          }
          throw error
        } finally {
          if (abort !== undefined) exec.signal.removeEventListener('abort', abort)
          const finished = conversations.get(key)
          if (finished !== undefined) scheduleIdle(key, finished)
        }
      })
    },
  }))
}
