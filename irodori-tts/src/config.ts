/**
 * Row config → one resolved option set.
 *
 * The Loader hands the row's `config` through unchanged, so every field is
 * untrusted. Strings are trimmed, numeric fields are coerced and floored, and
 * the Python paths stay empty unless a profile supplies them. Nothing here
 * throws: a broken value keeps the documented default instead of losing the
 * provider.
 *
 * @module @local/irodori-tts/config
 */

/** Documented defaults for every row key. */
export const DEFAULTS = Object.freeze({
  endpoint: 'http://127.0.0.1:8117',
  workingDirectory: '',
  python: '',
  serverScript: '',
  sampleRate: 48_000,
  maxCharacters: 900,
  startupSeconds: 180,
})

/** One row's resolved options. */
export interface IrodoriConfig {
  /** Local HTTP service base, without a trailing slash. */
  endpoint: string
  /** Directory the Python service starts in; empty disables auto-start. */
  workingDirectory: string
  /** Python executable; empty disables auto-start. */
  python: string
  /** Service script; empty disables auto-start. */
  serverScript: string
  /** PCM sample rate the service streams, in Hz. */
  sampleRate: number
  /** Longest text, in UTF-16 code units, one synthesis call accepts. */
  maxCharacters: number
  /** How long to wait for a spawned service to answer `/health`. */
  startupSeconds: number
}

/**
 * Narrow an untrusted value to a plain record.
 * @param value - candidate.
 * @returns the record, or undefined.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Trim to a non-empty string, or undefined.
 * @param value - candidate.
 * @returns the trimmed text, or undefined when empty or not a string.
 */
function nonEmpty(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

/**
 * Coerce one config value to a finite number the way `Number()` does.
 * @param value - candidate.
 * @returns the number, or undefined for NaN/Infinity and symbols.
 */
function finiteNumber(value: unknown): number | undefined {
  if (typeof value === 'symbol') return undefined
  const converted = Number(value)
  return Number.isFinite(converted) ? converted : undefined
}

/**
 * Coerce to a positive integer, or the fallback.
 * @param value - candidate.
 * @param fallback - value used when the candidate is missing or unusable.
 * @returns the positive integer.
 */
function positiveInteger(value: unknown, fallback: number): number {
  const parsed = finiteNumber(value)
  if (parsed === undefined) return fallback
  return Math.max(1, Math.round(parsed))
}

/**
 * Resolve one row's config.
 * @param raw - the Loader row's `config`, of unknown shape.
 * @returns the resolved options.
 */
export function resolveConfig(raw: unknown): IrodoriConfig {
  const options = isRecord(raw) ? raw : {}
  return {
    endpoint: (nonEmpty(options['endpoint']) ?? DEFAULTS.endpoint).replace(/\/+$/, ''),
    workingDirectory: nonEmpty(options['workingDirectory']) ?? DEFAULTS.workingDirectory,
    python: nonEmpty(options['python']) ?? DEFAULTS.python,
    serverScript: nonEmpty(options['serverScript']) ?? DEFAULTS.serverScript,
    sampleRate: positiveInteger(options['sampleRate'], DEFAULTS.sampleRate),
    maxCharacters: positiveInteger(options['maxCharacters'], DEFAULTS.maxCharacters),
    startupSeconds: positiveInteger(options['startupSeconds'], DEFAULTS.startupSeconds),
  }
}
