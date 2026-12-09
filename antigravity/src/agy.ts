/**
 * Pure `agy` process helpers: argument assembly and JSON output parsing.
 *
 * Kept free of Harness imports so the build, the Node test runner, and any
 * future MCP bridge can reuse it without a Cordis context.
 *
 * @module @local/antigravity/agy
 */

/** One `agy -p` invocation, before it becomes an argv array. */
export interface AgyArgsInput {
  /** The user turn handed to Antigravity. */
  prompt: string
  /** Model identifier from `agy models`, such as `gemini-4-neon-xhigh`. */
  model?: string
  /** Thinking level: `none`, `low`, `medium`, `high`, `xhigh`, or `max`. */
  effort?: string
  /** Conversation to continue, as reported by a previous run. */
  conversationId?: string
  /** Execution mode for this turn. */
  mode?: string
  /** Approve every tool request without an interactive prompt. */
  skipPermissions?: boolean
}

/** The `--output-format json` document `agy` prints for one turn. */
export interface AgyMessage {
  conversation_id: string
  status: string
  response: string
  usage?: Record<string, number> | undefined
}

/**
 * Build the argv for one non-interactive turn.
 *
 * @param input - the turn to run.
 * @returns arguments for the `agy` executable.
 */
export function buildArgs(input: AgyArgsInput): string[] {
  const args = ['-p', input.prompt, '--output-format', 'json']
  if (input.model !== undefined && input.model !== '') args.push('--model', input.model)
  if (input.effort !== undefined && input.effort !== '') args.push('--effort', input.effort)
  if (input.conversationId !== undefined && input.conversationId !== '') {
    args.push('--conversation', input.conversationId)
  }
  if (input.mode !== undefined && input.mode !== '') args.push('--mode', input.mode)
  if (input.skipPermissions === true) args.push('--dangerously-skip-permissions')
  return args
}

/**
 * Read the last JSON message on stdout.
 *
 * `agy` prints one JSON document per turn, but keeps the door open for a
 * preceding banner by scanning from the end for the last parseable line.
 *
 * @param stdout - complete standard output of the process.
 * @returns the parsed message.
 * @throws when no line carries a `response` string.
 */
export function parseMessage(stdout: string): AgyMessage {
  const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.startsWith('{'))
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index] ?? ''
    try {
      const parsed = JSON.parse(line) as Partial<AgyMessage>
      if (typeof parsed.response === 'string') {
        return {
          conversation_id: typeof parsed.conversation_id === 'string' ? parsed.conversation_id : '',
          status: typeof parsed.status === 'string' ? parsed.status : 'UNKNOWN',
          response: parsed.response,
          usage: parsed.usage,
        }
      }
    } catch {
      // Not a JSON line; keep scanning toward the front.
    }
  }
  throw new Error('agy produced no JSON message on stdout')
}
