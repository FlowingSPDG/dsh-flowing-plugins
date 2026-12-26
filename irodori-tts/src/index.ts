/**
 * Local Irodori-TTS provider for the read-aloud service.
 *
 * The model runs in a separate Python service (by default `E:\AI\Irodori-TTS\tts_server.py`)
 * that streams 48 kHz signed 16-bit little-endian mono PCM for one fixed voice (Matsuri).
 * The service can be stopped at any time (for example while a game runs): a read-aloud
 * request starts it again and waits for its health endpoint when the profile supplies
 * the Python paths. The service itself is not part of this package.
 *
 * @module @local/irodori-tts
 */

import { spawn } from 'node:child_process'

import type { Context } from '@deepseek-ai/cordis'
import type {
  SynthesisFailureCode,
  SynthesisInput,
  SynthesisProvider,
  SynthesisProviderId,
} from '@deepseek-ai/dsh-text-to-speech'
import type {} from '@deepseek-ai/dsh-text-to-speech'

import { resolveConfig } from './config.ts'

/** Required service: the Host speech-synthesis provider registry. */
export const inject = ['textToSpeech'] as const

/** Provider id the read-aloud selection uses. */
const PROVIDER_ID = 'irodori' as SynthesisProviderId

/** Fixed voice the Python service speaks with. */
const VOICE = 'matsuri'

/**
 * Same shape as the Host's SpeechSynthesisError, so the UI still reports the
 * failure class without importing the Host package at runtime.
 */
class IrodoriSynthesisError extends Error {
  readonly code: SynthesisFailureCode
  override readonly name = 'SpeechSynthesisError'

  constructor(code: SynthesisFailureCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.code = code
  }
}

/**
 * Host plugin body.
 * @param ctx - owning plugin context.
 * @param config - endpoint, optional Python auto-start paths, and synthesis limits.
 */
export async function apply(ctx: Context, config: unknown): Promise<void> {
  const settings = resolveConfig(config)
  const endpoint = settings.endpoint
  let starting: Promise<boolean> | null = null

  /**
   * Whether the local service answers its health endpoint.
   * @param signal - caller cancellation; a hung health read is bounded on its own too.
   * @returns true for a 2xx answer.
   */
  async function healthy(signal: AbortSignal): Promise<boolean> {
    try {
      const response = await fetch(`${endpoint}/health`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(2_000)]),
      })
      return response.ok
    } catch {
      return false
    }
  }

  /**
   * Wait for the service, starting the configured Python process when needed.
   * Auto-start is skipped when any of the three paths is empty.
   * @param signal - caller cancellation.
   * @returns true when the service is healthy.
   */
  async function ensureServer(signal: AbortSignal): Promise<boolean> {
    if (await healthy(signal)) return true
    if (settings.python === '' || settings.serverScript === '' || settings.workingDirectory === '') return false
    if (starting === null) {
      starting = (async (): Promise<boolean> => {
        try {
          spawn(settings.python, [settings.serverScript], {
            cwd: settings.workingDirectory,
            detached: true,
            stdio: 'ignore',
            windowsHide: true,
          }).unref()
        } catch {
          return false
        }
        const deadline = Date.now() + settings.startupSeconds * 1_000
        while (Date.now() < deadline) {
          await new Promise<void>((resolve) => setTimeout(resolve, 500))
          if (signal.aborted) return false
          if (await healthy(signal)) return true
        }
        return false
      })()
    }
    try {
      return await starting
    } finally {
      starting = null
    }
  }

  /**
   * Speak one text by streaming PCM from the local service.
   * @param input - text and voice; the service only speaks the fixed Matsuri voice.
   * @param signal - caller cancellation.
   * @returns PCM chunks in playback order.
   */
  async function* synthesize(input: SynthesisInput, signal: AbortSignal): AsyncIterable<Uint8Array> {
    const speak = async (): Promise<Response> =>
      fetch(`${endpoint}/synthesize`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: input.text, voice: input.voice }),
        signal,
      })

    let response: Response
    try {
      response = await speak()
    } catch (error) {
      if (signal.aborted) {
        throw new IrodoriSynthesisError('timeout', 'Irodori TTS request was cancelled', { cause: error })
      }
      const ready = await ensureServer(signal)
      if (!ready) {
        throw new IrodoriSynthesisError(
          'service-unavailable',
          `Irodori TTS did not start at ${endpoint}`,
          { cause: error },
        )
      }
      try {
        response = await speak()
      } catch (retryError) {
        throw new IrodoriSynthesisError('service-unavailable', `Irodori TTS is not answering at ${endpoint}`, {
          cause: retryError,
        })
      }
    }
    if (!response.ok) {
      throw new IrodoriSynthesisError('service-error', `Irodori TTS answered HTTP ${response.status}`)
    }
    if (response.body === null) {
      throw new IrodoriSynthesisError('service-error', 'Irodori TTS returned no audio body')
    }
    const reader = response.body.getReader()
    let finished = false
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          finished = true
          return
        }
        if (signal.aborted) return
        yield value
      }
    } catch (error) {
      if (signal.aborted) return
      throw new IrodoriSynthesisError('service-error', 'Irodori TTS stream failed', { cause: error })
    } finally {
      if (!finished) await reader.cancel().catch(() => {})
      reader.releaseLock()
    }
  }

  const provider: SynthesisProvider = {
    info: {
      id: PROVIDER_ID,
      name: 'Irodori-TTS（ローカル）',
      location: 'host-local',
      audio: { encoding: 'pcm-s16le', sampleRate: settings.sampleRate },
      maxCharacters: settings.maxCharacters,
      voices: [VOICE],
    },
    synthesize,
  }

  ctx.effect(
    () => ctx.textToSpeech.register(provider),
    'irodori-tts: provider',
  )
}
