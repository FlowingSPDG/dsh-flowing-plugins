/**
 * A minimal Agent Client Protocol client for `agy acp`.
 *
 * The stock Harness ACP backend drives `agy` as a one-shot child and declares
 * `agentOptions: false`, so it cannot name a model. The live server is richer
 * than that: `session/new` returns the model catalog, `session/set_config_option`
 * switches model and thinking level per session (an invalid value comes back as
 * `-32602`), `session/request_permission` asks the client before a tool runs,
 * `session/load` resumes a stored conversation in a fresh process, and every
 * turn streams `session/update` notifications. This module owns only that wire
 * work; it holds no Harness imports so the tool and the tests can share it.
 *
 * @module @local/antigravity/acp
 */

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'

/** One select-type configuration of a live session (`model`, `thought_level`, …). */
export interface AcpConfigOption {
  id: string
  name: string
  category?: string
  type: string
  currentValue?: string
  options?: { value: string; name: string }[]
}

/** A model advertised by `session/new`. */
export interface AcpModel {
  modelId: string
  name: string
  description?: string
}

/** One tool call the agent asked for, as the session updates reported it. */
export interface AcpToolCall {
  toolCallId: string
  name: string
  title?: string | undefined
  status?: string | undefined
}

/** The terminal result of one `session/prompt`. */
export interface AcpTurn {
  text: string
  stopReason: string
  usage?: Record<string, number> | undefined
  tools: AcpToolCall[]
}

/** How the client answers `session/request_permission`. */
export type AcpPermission = 'allow' | 'reject'

/** Process, directory, and policy for one `agy acp` server. */
export interface AcpClientOptions {
  /** Executable to spawn. */
  command: string
  /** Working directory the session is created in. */
  cwd: string
  /** Extra environment entries for the child. */
  env?: Record<string, string>
  /** How to answer permission requests; defaults to `allow`. */
  permission?: AcpPermission
  /** Per-request ceiling in milliseconds; defaults to two minutes. */
  requestTimeoutMs?: number
  /** Ceiling for `initialize` and the session call; defaults to one minute. */
  openTimeoutMs?: number
}

/** Anything the caller must surface as one failure. */
export class AcpError extends Error {
  /** Which step failed: spawn, request, session/new, session/resume, … */
  readonly stage: string
  /** JSON-RPC code, when the server sent one. */
  readonly code: number | undefined

  constructor(message: string, stage: string, code?: number) {
    super(message)
    this.name = 'AcpError'
    this.stage = stage
    this.code = code
  }
}

/** One live `agy acp` process bound to one ACP session. */
export class AcpClient {
  #child: ChildProcessWithoutNullStreams
  #pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  #nextId = 1
  #buffer = ''
  #permission: AcpPermission
  #requestTimeoutMs: number
  #openTimeoutMs: number
  #closed = false
  #sessionId = ''
  #configOptions: AcpConfigOption[] = []
  #models: AcpModel[] = []
  #canResume = false

  private constructor(child: ChildProcessWithoutNullStreams, options: AcpClientOptions) {
    this.#child = child
    this.#permission = options.permission ?? 'allow'
    this.#requestTimeoutMs = options.requestTimeoutMs ?? 120_000
    this.#openTimeoutMs = options.openTimeoutMs ?? 60_000
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      this.#onData(chunk)
    })
    child.stderr.setEncoding('utf8')
    // A server that dies on its own must look closed to the session pool, or a
    // later turn would write into a dead pipe.
    child.on('exit', () => {
      this.#closed = true
    })
  }

  /** The ACP session id, also the key for `session/load`. */
  get sessionId(): string {
    return this.#sessionId
  }

  /** Whether the server process has ended. */
  get closed(): boolean {
    return this.#closed
  }

  /** The configuration the session currently offers. */
  get configOptions(): AcpConfigOption[] {
    return this.#configOptions
  }

  /** The model catalog this session advertises. */
  get models(): AcpModel[] {
    return this.#models
  }

  /**
   * Change how later permission requests are answered.
   *
   * @param policy - approve or decline Antigravity tool requests.
   */
  setPermission(policy: AcpPermission): void {
    this.#permission = policy
  }

  /**
   * Spawn the server, initialize it, and open or resume a session.
   *
   * @param options - executable, directory, permission policy, and timeouts.
   * @param resume - session id to load instead of creating a new session.
   * @returns the connected client.
   */
  static async open(options: AcpClientOptions, resume?: string): Promise<AcpClient> {
    const child = spawn(options.command, ['acp'], {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    const client = new AcpClient(child, options)
    try {
      const initialized = (await client.#call(
        'initialize',
        { protocolVersion: 1, clientCapabilities: {} },
        client.#openTimeoutMs,
      )) as { agentCapabilities?: { sessionCapabilities?: Record<string, unknown> } }
      client.#canResume = initialized.agentCapabilities?.sessionCapabilities?.['resume'] !== undefined
      const reopen = resume !== undefined && resume !== ''
      // `session/resume` restores context without replaying history;
      // `session/load` re-streams the whole conversation, so it is the fallback.
      const opened = !reopen
        ? await client.#call('session/new', { cwd: options.cwd, mcpServers: [] }, client.#openTimeoutMs)
        : client.#canResume
          ? await client.#call(
            'session/resume',
            { sessionId: resume, cwd: options.cwd, mcpServers: [] },
            client.#openTimeoutMs,
          )
          : await client.#call(
            'session/load',
            { sessionId: resume, cwd: options.cwd, mcpServers: [] },
            client.#openTimeoutMs,
          )
      client.#absorb(opened)
      if (client.#sessionId === '') {
        throw new AcpError('agy opened no session', reopen ? 'session/resume' : 'session/new')
      }
      return client
    } catch (error) {
      // A failed open must not leave the server process behind: it keeps the
      // caller's event loop alive and no one owns it any more.
      client.#closed = true
      child.kill()
      throw error
    }
  }

  /**
   * Switch one offered configuration value, such as the model or thinking level.
   *
   * @param configId - `id` from {@link configOptions}.
   * @param value - one of that option's values.
   */
  async setOption(configId: string, value: string): Promise<void> {
    const result = await this.#call('session/set_config_option', {
      sessionId: this.#sessionId,
      configId,
      value,
    })
    this.#absorb(result)
  }

  /**
   * Run one turn and collect its streamed answer.
   *
   * @param text - the user turn.
   * @param onChunk - optional incremental text callback.
   * @returns the terminal turn.
   */
  async prompt(text: string, onChunk?: (chunk: string) => void): Promise<AcpTurn> {
    let answer = ''
    const tools = new Map<string, AcpToolCall>()
    const previous = this.#updateListener
    this.#updateListener = (update: Record<string, unknown>) => {
      const kind = update['sessionUpdate']
      if (kind === 'agent_message_chunk') {
        const content = update['content'] as { type?: string; text?: string } | undefined
        const chunk = typeof content?.text === 'string' ? content.text : ''
        if (chunk !== '') {
          answer += chunk
          onChunk?.(chunk)
        }
      } else if (kind === 'tool_call' || kind === 'tool_call_update') {
        const id = String(update['toolCallId'] ?? '')
        if (id !== '') {
          tools.set(id, {
            toolCallId: id,
            name: String(update['name'] ?? tools.get(id)?.name ?? 'tool'),
            title: typeof update['title'] === 'string' ? update['title'] : tools.get(id)?.title,
            status: typeof update['status'] === 'string' ? update['status'] : tools.get(id)?.status,
          })
        }
      } else if (kind === 'config_option_update') {
        this.#absorb({ configOptions: update['configOptions'] })
      }
    }
    try {
      const result = (await this.#call('session/prompt', {
        sessionId: this.#sessionId,
        prompt: [{ type: 'text', text }],
      })) as { stopReason?: unknown; usage?: Record<string, number> }
      return {
        text: answer,
        stopReason: typeof result.stopReason === 'string' ? result.stopReason : 'unknown',
        usage: result.usage,
        tools: [...tools.values()],
      }
    } finally {
      this.#updateListener = previous
    }
  }

  /** Ask the agent to stop the running turn. */
  async cancel(): Promise<void> {
    if (this.#closed) return
    this.#write({ jsonrpc: '2.0', method: 'session/cancel', params: { sessionId: this.#sessionId } })
  }

  /** Close the session and end the process. */
  async close(): Promise<void> {
    if (this.#closed) return
    this.#closed = true
    try {
      this.#write({ jsonrpc: '2.0', method: 'session/close', params: { sessionId: this.#sessionId } })
    } catch {
      // The process may already be gone; closing is best effort.
    }
    this.#child.kill()
    for (const { reject } of this.#pending.values()) reject(new AcpError('agy acp closed', 'close'))
    this.#pending.clear()
  }

  #updateListener: ((update: Record<string, unknown>) => void) | undefined

  #absorb(message: unknown): void {
    if (typeof message !== 'object' || message === null) return
    const value = message as {
      sessionId?: unknown
      configOptions?: unknown
      models?: { availableModels?: unknown }
    }
    if (typeof value.sessionId === 'string') this.#sessionId = value.sessionId
    if (Array.isArray(value.configOptions)) this.#configOptions = value.configOptions as AcpConfigOption[]
    const available = value.models?.availableModels
    if (Array.isArray(available)) this.#models = available as AcpModel[]
  }

  #write(message: Record<string, unknown>): void {
    this.#child.stdin.write(`${JSON.stringify(message)}\n`)
  }

  #call(method: string, params: unknown, timeoutMs?: number): Promise<unknown> {
    const id = this.#nextId++
    const limit = timeoutMs ?? this.#requestTimeoutMs
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id)
        reject(new AcpError(`agy did not answer ${method} within ${limit} ms`, method))
      }, limit)
      this.#pending.set(id, {
        resolve: (value: unknown) => {
          clearTimeout(timer)
          resolve(value)
        },
        reject: (error: Error) => {
          clearTimeout(timer)
          reject(error)
        },
      })
      try {
        this.#write({ jsonrpc: '2.0', id, method, params })
      } catch (error) {
        clearTimeout(timer)
        this.#pending.delete(id)
        reject(error instanceof Error ? error : new Error(String(error)))
      }
    })
  }

  #onData(chunk: string): void {
    this.#buffer += chunk
    let index = this.#buffer.indexOf('\n')
    while (index >= 0) {
      const line = this.#buffer.slice(0, index).trim()
      this.#buffer = this.#buffer.slice(index + 1)
      if (line !== '') this.#onLine(line)
      index = this.#buffer.indexOf('\n')
    }
  }

  #onLine(line: string): void {
    let message: Record<string, unknown>
    try {
      message = JSON.parse(line) as Record<string, unknown>
    } catch {
      return
    }
    const id = message['id']
    const method = message['method']
    if (typeof method === 'string') {
      // agy addresses client requests with string ids, so accept both.
      if (typeof id === 'number' || typeof id === 'string') this.#onRequest(id, method, message['params'])
      else if (typeof message['params'] === 'object' && message['params'] !== null) {
        const params = message['params'] as Record<string, unknown>
        const update = params['update']
        if (typeof update === 'object' && update !== null) {
          this.#updateListener?.(update as Record<string, unknown>)
        }
      }
      return
    }
    if (typeof id !== 'number') return
    const pending = this.#pending.get(id)
    if (pending === undefined) return
    this.#pending.delete(id)
    const error = message['error'] as { code?: number; message?: string } | undefined
    if (error !== undefined) {
      pending.reject(new AcpError(error.message ?? 'agy rejected the request', 'request', error.code))
      return
    }
    pending.resolve(message['result'])
  }

  #onRequest(id: number | string, method: string, params: unknown): void {
    if (method === 'session/request_permission') {
      const options = (params as { options?: { optionId?: string; kind?: string }[] }).options ?? []
      const wanted = this.#permission === 'allow' ? 'allow' : 'reject'
      const chosen = options.find((option) => option.kind === `${wanted}_once`) ??
        options.find((option) => (option.optionId ?? '').startsWith(wanted)) ??
        options[0]
      this.#write({
        jsonrpc: '2.0',
        id,
        result: { outcome: { outcome: 'selected', optionId: chosen?.optionId ?? '' } },
      })
      return
    }
    this.#write({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `unsupported client method ${method}` },
    })
  }
}
