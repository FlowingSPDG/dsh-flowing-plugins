/**
 * The authenticated Fireworks gateway reads behind the chip.
 *
 * Nexus exposes plan usage through the same private REST surface the Nexus
 * dashboard and desktop app read (`/v1/accounts/{account}/nexusPlans`,
 * `/v1/accounts/{account}/users/{user}/nexusPlanUsage`,
 * `/v1/accounts/{account}/usageSavings:query`). The key only lives in the
 * Host credential store, so this module never runs in the browser. It performs
 * exactly one attempt per call — the Host cache in the plugin body owns retry
 * pacing — and reports every failure as a typed value instead of throwing.
 *
 * @module @local/fireworks-nexus-quota/upstream
 */

import type {
  BalanceError,
  BalanceErrorCode,
  NexusPlan,
  NexusSpend,
  NexusWindow,
} from './wire.ts'

/** A hung gateway read must not pin the rest of the polling loop. */
export const REQUEST_TIMEOUT_MS = 15_000

/** A `retry-after` value that names whole or fractional seconds. */
const RETRY_AFTER_SECONDS = /^\s*\d+(?:\.\d+)?\s*$/

/** Outcome of one read: a decoded value or the typed failure the browser half phrases. */
export type ReadResult<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'error'; error: BalanceError }

/** Accounts visible to the key. */
export interface Accounts { accountIds: string[] }

/** Users visible in one account. */
export interface Users { userIds: string[] }

/** Active Nexus plan. */
export interface ActivePlan { plan: NexusPlan }

/** Monthly and rolling-window usage for one user. */
export interface PlanUsage {
  monthly: NexusWindow
  session: NexusWindow
  overageStatus: string | null
}

/** Date parts accepted by `usageSavings:query`. */
export interface DateParts {
  year: number
  month: number
  day: number
}

/** Inclusive start and exclusive end of a savings query. */
export interface SavingsRange {
  start: DateParts
  end: DateParts
  startIso: string
  endIso: string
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
 * Coerce to a finite number, or undefined.
 * @param value - candidate.
 * @returns the number, or undefined.
 */
function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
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
 * Message of an unknown thrown value.
 * @param error - thrown value.
 * @returns the message.
 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Parse a `retry-after` header value.
 *
 * Only the seconds form is honoured (`120`, ` 1.5 `); the HTTP-date form
 * yields undefined, and so does any non-positive or malformed value.
 *
 * @param header - raw header value, or null when absent.
 * @returns the delay in seconds, or undefined.
 */
export function parseRetryAfter(header: string | null): number | undefined {
  if (typeof header !== 'string' || !RETRY_AFTER_SECONDS.test(header)) return undefined
  const seconds = Number(header.trim())
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined
}

/**
 * Map the failure statuses to stable codes the Client half can phrase.
 * @param status - HTTP status.
 * @returns a short machine-readable code.
 */
export function statusCode(status: number): BalanceErrorCode {
  switch (status) {
    case 401:
      return 'unauthorized'
    case 403:
      return 'forbidden'
    case 404:
      return 'not-found'
    case 429:
      return 'rate-limited'
    case 503:
      return 'unavailable'
    default:
      return `http-${status}`
  }
}

/**
 * Read the gateway's error message when present.
 * @param response - failed response.
 * @returns the message to show, never empty.
 */
export async function failureMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json()
    const record = isRecord(body) ? body : {}
    const message = nonEmpty(record['message']) ?? nonEmpty(record['error'])
    if (message !== undefined) return message
  } catch {
    // A non-JSON failure body keeps the status text.
  }
  return `HTTP ${String(response.status)}`
}

/**
 * Perform one authenticated GET and decode its JSON body.
 * @param url - full URL.
 * @param apiKey - Fireworks key.
 * @returns the decoded body or a typed failure.
 */
async function getJson(url: string, apiKey: string): Promise<ReadResult<unknown>> {
  let response: Response
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    return { kind: 'error', error: { code: 'network', message: messageOf(error) } }
  }
  return decode(response)
}

/**
 * Perform one authenticated POST with a JSON body and decode the answer.
 * @param url - full URL.
 * @param apiKey - Fireworks key.
 * @param body - request payload.
 * @returns the decoded body or a typed failure.
 */
async function postJson(url: string, apiKey: string, body: unknown): Promise<ReadResult<unknown>> {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    return { kind: 'error', error: { code: 'network', message: messageOf(error) } }
  }
  return decode(response)
}

/**
 * Turn a failed or successful HTTP answer into a typed read result.
 * @param response - raw response.
 * @returns the decoded body or a typed failure.
 */
async function decode(response: Response): Promise<ReadResult<unknown>> {
  if (!response.ok) {
    const retryAfterSeconds = parseRetryAfter(response.headers.get('retry-after'))
    return {
      kind: 'error',
      error: {
        code: statusCode(response.status),
        message: await failureMessage(response),
        ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
      },
    }
  }
  try {
    return { kind: 'ok', value: await response.json() }
  } catch {
    return { kind: 'error', error: { code: 'invalid-json', message: 'Fireworks answered non-JSON' } }
  }
}

/**
 * Normalize the account list.
 * @param data - decoded `/v1/accounts` body.
 * @returns account ids in the order Fireworks returned them.
 */
export function normalizeAccounts(data: unknown): string[] {
  const body = isRecord(data) ? data : {}
  const rows = Array.isArray(body['accounts']) ? body['accounts'] : []
  const ids: string[] = []
  for (const row of rows) {
    const record = isRecord(row) ? row : {}
    const name = nonEmpty(record['name'])
    const explicit = nonEmpty(record['accountId'])
    const id = explicit ?? (name !== undefined && name.startsWith('accounts/') ? name.slice('accounts/'.length) : undefined)
    if (id !== undefined && !ids.includes(id)) ids.push(id)
  }
  return ids
}

/**
 * Normalize the user list.
 * @param data - decoded `/v1/accounts/{account}/users` body.
 * @returns user ids in the order Fireworks returned them.
 */
export function normalizeUsers(data: unknown): string[] {
  const body = isRecord(data) ? data : {}
  const rows = Array.isArray(body['users']) ? body['users'] : []
  const ids: string[] = []
  for (const row of rows) {
    const record = isRecord(row) ? row : {}
    const name = nonEmpty(record['name'])
    const explicit = nonEmpty(record['userId'])
    let id = explicit
    if (id === undefined && name !== undefined) {
      const match = /\/users\/([^/]+)$/.exec(name)
      id = match?.[1]
    }
    if (id !== undefined && !ids.includes(id)) ids.push(id)
  }
  return ids
}

/**
 * Normalize the active plan.
 * @param data - decoded `/v1/accounts/{account}/nexusPlans` body.
 * @returns the active plan, or null when none is active.
 */
export function normalizePlan(data: unknown): NexusPlan | null {
  const body = isRecord(data) ? data : {}
  const rows = Array.isArray(body['nexusPlans']) ? body['nexusPlans'] : []
  for (const row of rows) {
    const record = isRecord(row) ? row : {}
    const state = nonEmpty(record['state'])
    if (state === undefined || state === 'ENDED') continue
    return {
      tier: nonEmpty(record['tier']) ?? 'UNKNOWN',
      state,
      periodStart: nonEmpty(record['currentPeriodStartTime']) ?? null,
      periodEnd: nonEmpty(record['currentPeriodEndTime']) ?? null,
    }
  }
  return null
}

/**
 * Normalize one usage window.
 * @param value - candidate window.
 * @returns the window, or null when it carries no numeric percentage.
 */
export function normalizeWindow(value: unknown): NexusWindow | null {
  const record = isRecord(value) ? value : undefined
  if (record === undefined) return null
  const usedPercent = finite(record['usedPercent'])
  if (usedPercent === undefined) return null
  return {
    usedPercent,
    startTime: nonEmpty(record['startTime']) ?? null,
    endTime: nonEmpty(record['endTime']) ?? null,
  }
}

/**
 * Normalize the monthly and rolling-window usage answer.
 * @param data - decoded `/users/{user}/nexusPlanUsage` body.
 * @returns both windows, or null when either is absent.
 */
export function normalizePlanUsage(data: unknown): PlanUsage | null {
  const body = isRecord(data) ? data : {}
  const monthly = normalizeWindow(body['monthly'])
  const session = normalizeWindow(body['rollingWindow'])
  if (monthly === null || session === null) return null
  return {
    monthly,
    session,
    overageStatus: nonEmpty(body['overageStatus']) ?? null,
  }
}

/**
 * Convert a google.type.Money value to a number of currency units.
 * @param money - `{ currencyCode, units, nanos }`.
 * @returns the amount, or 0 for an unreadable value.
 */
export function moneyValue(money: unknown): number {
  const record = isRecord(money) ? money : {}
  const units = Number(record['units'] ?? 0)
  const nanos = Number(record['nanos'] ?? 0)
  if (!Number.isFinite(units) || !Number.isFinite(nanos)) return 0
  return units + nanos / 1e9
}

/**
 * Coerce a token count, which the gateway sends as a decimal string.
 * @param value - candidate.
 * @returns the count, or 0.
 */
export function tokenCount(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

/**
 * Normalize the savings answer's total row.
 * @param data - decoded `usageSavings:query` body.
 * @param range - query range, echoed on the normalized row.
 * @returns the spend summary, or null when the total row is absent.
 */
export function normalizeSavings(data: unknown, range: SavingsRange): NexusSpend | null {
  const body = isRecord(data) ? data : {}
  const total = isRecord(body['total']) ? body['total'] : undefined
  if (total === undefined) return null
  const actual = isRecord(total['actualTotalCost']) ? total['actualTotalCost'] : {}
  return {
    actualUsd: moneyValue(actual),
    baselineUsd: moneyValue(total['baselineCost']),
    savingsUsd: moneyValue(total['estimatedSavings']),
    savingsFraction: finite(total['estimatedSavingsFraction']) ?? null,
    cacheHitFraction: finite(total['cacheHitRateFraction']) ?? null,
    inputTokens: tokenCount(total['inputTokens']),
    outputTokens: tokenCount(total['outputTokens']),
    cacheReadTokens: tokenCount(total['cacheReadInputTokens']),
    cacheWriteTokens: tokenCount(total['cacheWriteInputTokens']),
    currency: nonEmpty(actual['currencyCode']) ?? 'USD',
    startDate: range.startIso,
    endDate: range.endIso,
  }
}

/**
 * Convert a UTC date to the `{ year, month, day }` shape the savings query uses.
 * @param date - instant.
 * @returns its UTC date parts.
 */
export function dateParts(date: Date): DateParts {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

/**
 * The savings query range for the plan's current period.
 *
 * The monthly usage window is the plan's billing period. If Fireworks did not
 * publish one, fall back to the current UTC calendar month through tomorrow.
 *
 * @param monthly - monthly usage window, when known.
 * @param now - epoch milliseconds.
 * @returns date parts plus ISO bounds for the normalized row.
 */
export function savingsRange(monthly: NexusWindow | null, now: number): SavingsRange {
  const fallbackStart = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1))
  const fallbackEnd = new Date(now + 86_400_000)
  const parsedStart = monthly?.startTime === null || monthly?.startTime === undefined ? NaN : Date.parse(monthly.startTime)
  const parsedEnd = monthly?.endTime === null || monthly?.endTime === undefined ? NaN : Date.parse(monthly.endTime)
  const start = Number.isFinite(parsedStart) ? new Date(parsedStart) : fallbackStart
  const end = Number.isFinite(parsedEnd) && parsedEnd > parsedStart ? new Date(parsedEnd) : fallbackEnd
  return {
    start: dateParts(start),
    end: dateParts(end),
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  }
}

/**
 * Read the accounts visible to a key.
 * @param apiBase - Fireworks gateway base, without a trailing slash.
 * @param apiKey - Fireworks key.
 * @returns account ids or a typed failure.
 */
export async function requestAccounts(apiBase: string, apiKey: string): Promise<ReadResult<Accounts>> {
  const read = await getJson(`${apiBase}/v1/accounts`, apiKey)
  if (read.kind === 'error') return read
  const accountIds = normalizeAccounts(read.value)
  if (accountIds.length === 0) {
    return { kind: 'error', error: { code: 'no-account', message: 'this key cannot see a Nexus account' } }
  }
  return { kind: 'ok', value: { accountIds } }
}

/**
 * Read the users in an account.
 * @param apiBase - Fireworks gateway base, without a trailing slash.
 * @param apiKey - Fireworks key.
 * @param accountId - Nexus account id.
 * @returns user ids or a typed failure.
 */
export async function requestUsers(apiBase: string, apiKey: string, accountId: string): Promise<ReadResult<Users>> {
  const read = await getJson(`${apiBase}/v1/accounts/${encodeURIComponent(accountId)}/users`, apiKey)
  if (read.kind === 'error') return read
  const userIds = normalizeUsers(read.value)
  if (userIds.length === 0) {
    return { kind: 'error', error: { code: 'no-user', message: 'this account has no visible Nexus user' } }
  }
  return { kind: 'ok', value: { userIds } }
}

/**
 * Read the active Nexus plan.
 * @param apiBase - Fireworks gateway base, without a trailing slash.
 * @param apiKey - Fireworks key.
 * @param accountId - Nexus account id.
 * @returns the plan or a typed failure.
 */
export async function requestPlan(apiBase: string, apiKey: string, accountId: string): Promise<ReadResult<ActivePlan>> {
  const read = await getJson(`${apiBase}/v1/accounts/${encodeURIComponent(accountId)}/nexusPlans?pageSize=10`, apiKey)
  if (read.kind === 'error') return read
  const plan = normalizePlan(read.value)
  if (plan === null) {
    return { kind: 'error', error: { code: 'no-plan', message: 'this account has no active Nexus plan' } }
  }
  return { kind: 'ok', value: { plan } }
}

/**
 * Read one user's monthly and rolling-window usage.
 * @param apiBase - Fireworks gateway base, without a trailing slash.
 * @param apiKey - Fireworks key.
 * @param accountId - Nexus account id.
 * @param userId - Nexus user id.
 * @returns both windows or a typed failure.
 */
export async function requestPlanUsage(
  apiBase: string,
  apiKey: string,
  accountId: string,
  userId: string,
): Promise<ReadResult<PlanUsage>> {
  const read = await getJson(
    `${apiBase}/v1/accounts/${encodeURIComponent(accountId)}/users/${encodeURIComponent(userId)}/nexusPlanUsage`,
    apiKey,
  )
  if (read.kind === 'error') return read
  const usage = normalizePlanUsage(read.value)
  if (usage === null) {
    return {
      kind: 'error',
      error: { code: 'unexpected-shape', message: 'usage response carried no monthly and rolling windows' },
    }
  }
  return { kind: 'ok', value: usage }
}

/**
 * Read actual spend, savings, and token counts for a date range.
 * @param apiBase - Fireworks gateway base, without a trailing slash.
 * @param apiKey - Fireworks key.
 * @param accountId - Nexus account id.
 * @param range - inclusive start and exclusive end.
 * @returns the spend summary or a typed failure.
 */
export async function requestSavings(
  apiBase: string,
  apiKey: string,
  accountId: string,
  range: SavingsRange,
): Promise<ReadResult<NexusSpend>> {
  const read = await postJson(
    `${apiBase}/v1/accounts/${encodeURIComponent(accountId)}/usageSavings:query`,
    apiKey,
    {
      startDate: range.start,
      endDate: range.end,
      scope: 'SELF',
      timeDimension: 'DAY',
      pageSize: 1000,
    },
  )
  if (read.kind === 'error') return read
  const spend = normalizeSavings(read.value, range)
  if (spend === null) {
    return { kind: 'error', error: { code: 'unexpected-shape', message: 'savings response carried no total' } }
  }
  return { kind: 'ok', value: spend }
}
