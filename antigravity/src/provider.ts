/**
 * Antigravity as a DeepSeek Harness subagent provider.
 *
 * Registers on `ctx.subagents` under a configurable name, so the stock
 * `@deepseek-ai/dsh-tool-subagent` row — and anything else that delegates
 * through the subagent seam — can start Antigravity children without knowing
 * that an `agy acp` server is behind them. Each run continues the live
 * conversation for its working directory, so the child keeps Antigravity's own
 * context and background work, and it honours `agentOptions.model` /
 * `agentOptions.reasoningEffort` when the caller supplies them.
 *
 * The seam's types live in packages this bundle does not depend on, so the
 * provider is written structurally and narrowed once at registration.
 *
 * @module @local/antigravity/provider
 */

import { AcpClient, AcpError, type AcpPermission } from './acp.ts'
import { splitModel } from './model.ts'

/** One text block of a delegated task, as the seam hands it over. */
interface PromptBlock {
  type: string
  text?: string
}

/** The subset of `SubagentStartRequest` this provider reads. */
export interface ProviderStartRequest {
  cwd?: string
  prompt: readonly PromptBlock[]
  label?: string
  agentOptions?: { model?: string; reasoningEffort?: string }
  signal?: AbortSignal
}

/** The terminal result shape the seam expects. */
interface ProviderResult {
  stopReason: string
  output: { type: 'text'; text: string }[]
  diagnostic?: string
}

/** One execution handle the seam can own. */
export interface ProviderRun {
  id: string
  result: Promise<ProviderResult>
  dispose(): Promise<void>
}

/** Deployment-owned defaults for this provider instance. */
export interface ProviderConfig {
  /** Registry name on `ctx.subagents`; defaults to `antigravity`. */
  providerName?: string
  /** `agy` executable. */
  command: string
  /** Model family used when a start request names none. */
  model?: string
  /** Thinking level used when a start request names none. */
  effort?: string
  /** How to answer Antigravity tool requests. */
  permission?: AcpPermission
  /** Ceiling for one turn in milliseconds. */
  timeoutMs?: number
}

/** Everything one registered provider needs from the host. */
export interface ProviderHost {
  /** Registry the provider joins. */
  register(provider: unknown): void
}

/**
 * Join the streamed content blocks into the one task string Antigravity takes.
 *
 * @param blocks - the delegated prompt.
 * @returns concatenated text.
 */
function flatten(blocks: readonly PromptBlock[]): string {
  return blocks
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text ?? '')
    .join('\n')
    .trim()
}

/**
 * Create the provider object the seam registers.
 *
 * @param config - executable, defaults, and policy.
 * @returns a structural `SubagentProvider`.
 */
export function createProvider(config: ProviderConfig) {
  const name = config.providerName ?? 'antigravity'
  const timeoutMs = config.timeoutMs ?? 15 * 60 * 1000
  /** Live conversations, so consecutive runs share Antigravity's context. */
  const conversations = new Map<string, AcpClient>()

  return {
    name,
    capabilities: {
      // `agentOptions` is honest here: the model and thinking level are applied
      // to the ACP session before the turn runs.
      agentOptions: true,
      agentPreset: false,
      outputSchema: false,
      depthLimit: false,
    },
    inheritsParentContext: false,

    async start(request: ProviderStartRequest): Promise<ProviderRun> {
      const cwd = request.cwd ?? process.cwd()
      const task = flatten(request.prompt)
      if (task === '') throw new Error('antigravity: the delegated task was empty')

      let client = conversations.get(cwd)
      if (client === undefined || client.closed) {
        client = await AcpClient.open({
          command: config.command,
          cwd,
          permission: config.permission ?? 'allow',
          requestTimeoutMs: timeoutMs,
          openTimeoutMs: 90_000,
        })
        conversations.set(cwd, client)
      }
      const opened = client

      const model = request.agentOptions?.model ?? config.model
      const effort = request.agentOptions?.reasoningEffort ?? config.effort
      const find = (category: string, fallbackId: string) =>
        opened.configOptions.find((entry) => entry.category === category) ??
        opened.configOptions.find((entry) => entry.id === fallbackId)
      const modelOption = find('model', 'model')
      const effortOption = find('thought_level', 'thought_level')
      if (model !== undefined && model !== '' && modelOption !== undefined) {
        const split = splitModel(
          model,
          (modelOption.options ?? []).map((entry) => entry.value),
          (effortOption?.options ?? []).map((entry) => entry.value),
        )
        if (split.model !== undefined) await opened.setOption(modelOption.id, split.model)
        if (split.effort !== undefined && effortOption !== undefined) {
          await opened.setOption(effortOption.id, split.effort)
        }
      }
      if (effort !== undefined && effortOption !== undefined) {
        const levels = (effortOption.options ?? []).map((entry) => entry.value)
        if (levels.includes(effort)) await opened.setOption(effortOption.id, effort)
      }

      let settled = false
      const result = (async (): Promise<ProviderResult> => {
        try {
          const turn = await opened.prompt(task)
          settled = true
          return {
            stopReason: turn.stopReason === 'end_turn' ? 'completed' : turn.stopReason,
            output: [{ type: 'text', text: turn.text }],
          }
        } catch (error) {
          settled = true
          const message = error instanceof AcpError
            ? `Antigravity (${error.stage}): ${error.message}`
            : error instanceof Error ? error.message : String(error)
          return { stopReason: 'error', output: [], diagnostic: message.slice(0, 4000) }
        }
      })()

      return {
        id: `antigravity-${opened.sessionId}`,
        result,
        async dispose(): Promise<void> {
          // The conversation outlives one run; only a still-running turn is
          // stopped. Closing lives with the plugin's own teardown.
          if (!settled) await opened.cancel()
        },
      }
    },

    /** Close every conversation this provider kept alive. */
    async close(): Promise<void> {
      for (const client of conversations.values()) await client.close()
      conversations.clear()
    },
  }
}
