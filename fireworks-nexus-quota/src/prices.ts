/**
 * Published Fireworks list prices for the models the Nexus plan can route to.
 *
 * All rates are USD per million tokens, mirroring `https://fireworks.ai/pricing`.
 * Fireworks prices a mode by putting it in the model id (`-spot`, `-flex`,
 * `-ultrafast`), not by the time of day, so a lookup is a pure id match. A
 * profile may override or extend the table through the row's `prices` config,
 * which is why lookups take the merged table as an argument.
 *
 * @module @local/fireworks-nexus-quota/prices
 */

/** One published price row, USD per million tokens. */
export interface PriceRow {
  /** Uncached input price. */
  readonly input: number
  /** Cached input (cache-read) price. */
  readonly cached: number
  /** Output price. */
  readonly output: number
}

/**
 * A merged price table. Entries stay `unknown` because a profile-supplied
 * `prices` config is untrusted input; {@link priceFor} is the one place that
 * decides whether an entry is usable.
 */
export type PriceTable = Readonly<Record<string, unknown>>

/** Token buckets that carry a different published rate. */
export interface UsageTokens {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

/**
 * A flat published price row.
 * @param input - uncached input price.
 * @param cached - cached input price.
 * @param output - output price.
 * @returns the frozen price row.
 */
function flatPrice(input: number, cached: number, output: number): PriceRow {
  return Object.freeze({ input, cached, output })
}

/** Built-in table, USD per million tokens. */
export const MODEL_PRICES: Readonly<Record<string, PriceRow>> = Object.freeze({
  'ember-1': flatPrice(3, 0.30, 15),
  'ember-1-spot': flatPrice(1.5, 0.15, 7.5),
  'kimi-k3': flatPrice(3, 0.30, 15),
  'kimi-k3-spot': flatPrice(1.5, 0.15, 7.5),
  'kimi-k3p1-pro': flatPrice(2, 0.20, 10),
  'kimi-k3p1-pro-spot': flatPrice(1, 0.10, 5),
  'kimi-k3p1-pro-ultrafast': flatPrice(5, 0.50, 25),
  'qwen3p8-max': flatPrice(2, 0.25, 6),
  'qwen4-max': flatPrice(1.5, 0.075, 4.5),
  'qwen4-max-spot': flatPrice(0.75, 0.0375, 2.25),
  'glm-5p3': flatPrice(1.4, 0.26, 4.4),
  'glm-5p3-spot': flatPrice(0.70, 0.13, 2.20),
  'glm-5p3-flex': flatPrice(0.70, 0.13, 2.20),
  'glm-5p3-flex-spot': flatPrice(0.35, 0.065, 1.10),
  'glm-5p3-flash': flatPrice(0.15, 0.03, 0.50),
  'glm-5p3-flash-spot': flatPrice(0.075, 0.015, 0.25),
  'glm-5p3-flash-flex': flatPrice(0.075, 0.015, 0.25),
  'glm-5p3-flash-flex-spot': flatPrice(0.0375, 0.0075, 0.125),
  'muse-spark-open': flatPrice(1.25, 0.15, 4.25),
  'muse-spark-open-spot': flatPrice(0.625, 0.075, 2.125),
  'nemotron-3-ultra': flatPrice(0.60, 0.12, 2.40),
  'nemotron-3-ultra-spot': flatPrice(0.30, 0.06, 1.20),
  'nemotron-3-ultra-nvfp4': flatPrice(0.60, 0.12, 2.40),
  'nemotron-3-ultra-nvfp4-spot': flatPrice(0.30, 0.06, 1.20),
  'nemotron-lightning-3p5-30b-a3b': flatPrice(0.05, 0.01, 0.20),
  'nemotron-lightning-3p5-30b-a3b-spot': flatPrice(0.025, 0.005, 0.10),
  'deepseek-v4p1-flash': flatPrice(0.30, 0.006, 1.20),
  'deepseek-v4p1-flash-spot': flatPrice(0.15, 0.003, 0.60),
  'deepseek-v4p1-flash-1017': flatPrice(0.30, 0.006, 1.20),
  'deepseek-v4p1-flash-1017-spot': flatPrice(0.15, 0.003, 0.60),
  'deepseek-v4p1-flash-1017-flex': flatPrice(0.15, 0.003, 0.60),
  'deepseek-v4p1-flash-1017-flex-spot': flatPrice(0.075, 0.0015, 0.30),
  'deepseek-v4p1-flash-1017-ultrafast': flatPrice(1.20, 0.024, 4.80),
  'deepseek-v4p1-flash-1214': flatPrice(0.15, 0.003, 0.60),
  'deepseek-v4p1-flash-1214-spot': flatPrice(0.075, 0.0015, 0.30),
  'deepseek-v4p1-flash-1214-flex': flatPrice(0.075, 0.00, 0.60),
  'deepseek-v4p1-flash-1214-flex-spot': flatPrice(0.0375, 0.00, 0.30),
  'deepseek-v4p1-flash-1214-ultrafast': flatPrice(0.375, 0.0075, 1.50),
  'minimax-m3': flatPrice(0.30, 0.06, 1.20),
  'gpt-oss-120b': flatPrice(0.15, 0.015, 0.60),
  'hy4-flash': flatPrice(0.07, 0.003, 0.281),
  'hy4-flash-spot': flatPrice(0.035, 0.0015, 0.1405),
  'inkling-2-mini': flatPrice(0.15, 0.015, 0.50),
  'inkling-2-mini-spot': flatPrice(0.075, 0.0075, 0.25),
  'inkling-2-small': flatPrice(0.30, 0.03, 1.00),
})

/**
 * Narrow an untrusted value to a plain record.
 * @param value - candidate.
 * @returns the record, or undefined.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Whether a value carries every rate needed for a cost calculation.
 * @param row - candidate row.
 * @returns true for finite input/cached/output rates.
 */
export function usablePrice(row: unknown): row is PriceRow {
  if (!isRecord(row)) return false
  return Number.isFinite(row['input']) && Number.isFinite(row['cached']) && Number.isFinite(row['output'])
}

/**
 * Normalize a routed Fireworks model id to a table key.
 *
 * The DSH provider receives ids such as
 * `accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`. The
 * `spot-` router spelling puts the mode first; this function moves it last so
 * one table row covers both spellings. A leading `accounts/fireworks/models/`
 * or `accounts/fireworks/routers/` is removed, and ids that are already bare
 * are left alone.
 *
 * @param model - routed model id.
 * @returns the normalized key.
 */
export function priceKey(model: string): string {
  let key = model.trim().toLowerCase()
  key = key.replace(/^accounts\/fireworks\/(?:models|routers)\//, '')
  if (key.startsWith('spot-')) key = `${key.slice('spot-'.length)}-spot`
  return key
}

/**
 * Resolve the published price for a model id.
 * @param model - routed model id.
 * @param prices - merged price table.
 * @returns the applicable price row, or undefined when unpublished.
 */
export function priceFor(model: string, prices: PriceTable): PriceRow | undefined {
  const key = priceKey(model)
  if (key === '') return undefined
  const row = prices[key]
  return usablePrice(row) ? row : undefined
}

/**
 * Merge a profile's price overrides over the published table.
 * @param base - built-in table.
 * @param overrides - optional `prices` config object.
 * @returns a new table with trimmed, lower-cased keys; unusable entries stay in
 *   place and simply resolve to "unpublished" at lookup time.
 */
export function mergePriceOverrides(base: PriceTable, overrides: unknown): PriceTable {
  if (!isRecord(overrides)) return base
  const merged: Record<string, unknown> = { ...base }
  for (const [key, row] of Object.entries(overrides)) {
    const name = priceKey(key)
    if (name === '') continue
    merged[name] = row
  }
  return merged
}

/**
 * Price one sample at one row.
 * @param price - applicable published row.
 * @param tokens - token buckets of one request.
 * @returns USD, exact to the published rates.
 */
export function costOf(price: PriceRow, tokens: UsageTokens): number {
  const input = tokens.input
  const output = tokens.output
  const cacheRead = tokens.cacheRead
  const cacheWrite = tokens.cacheWrite
  return ((input + cacheWrite) * price.input + cacheRead * price.cached + output * price.output) / 1_000_000
}
