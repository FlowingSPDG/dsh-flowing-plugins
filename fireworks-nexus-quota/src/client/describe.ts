/**
 * Wire answer → the copy the chip and card render.
 *
 * Both describers take `unknown`: the snapshots arrive as JSON over the
 * authenticated carrier, and a malformed or older answer must still render a
 * phrase instead of throwing inside a slot component.
 *
 * @module @local/fireworks-nexus-quota/client/describe
 */

import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client'

import type {} from './locale.ts'
import { clockTime, formatTokens, num, shortDate, usd, usdCost } from './format.ts'

/** Translate function of this bundle's namespace. */
export type QuotaTranslate = TranslateNS<'fireworksNexusQuota'>

/** One `label → value` row of the card. */
export type DescribeRow = readonly [label: string, value: string]

/** Tone the chip and its usage bar paint themselves with. */
export type BalanceTone = 'ok' | 'warn' | 'error' | 'muted'

/** Everything the balance chip and card need. */
export interface BalanceView {
  /** Compact chip reading: the remaining monthly and 5-hour percentages. */
  label: string
  /** The reading with its allowance, for the card header and the chip title. */
  fullLabel: string
  headline: string
  tone: BalanceTone
  rows: DescribeRow[]
  note: string | null
  /** Fill ratio of the usage bar, or null when the reading has no total. */
  bar: number | null
  /** Reading time, or null before the first answer. */
  updatedAt: string | null
}

/** Lifecycle of the card's session block. */
export type SessionViewState = 'loading' | 'missing' | 'unavailable' | 'error' | 'empty' | 'ok'

/** The card's session block. */
export interface SessionView {
  state: SessionViewState
  rows: DescribeRow[]
  notes: string[]
}

/**
 * Narrow an untrusted value to a plain record.
 * @param value - candidate.
 * @returns the record, or undefined.
 */
function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined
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
 * Clamp a percentage into 0–100.
 * @param value - candidate percentage.
 * @returns the clamped value.
 */
function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

/**
 * A percentage with at most one decimal, without a trailing `.0`.
 * @param value - percentage.
 * @returns the formatted percentage.
 */
function percentText(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

/**
 * Human plan name from Fireworks's enum-like tier.
 * @param tier - `PRO`, `TEAMS`, `ENTERPRISE`, ...
 * @returns the display name.
 */
function planLabel(tier: unknown): string {
  if (typeof tier !== 'string' || tier.trim() === '') return '—'
  const key = tier.trim().toUpperCase()
  const known: Record<string, string> = {
    PRO: 'Pro',
    MAX: 'Max',
    ULTRA: 'Ultra',
    TEAM: 'Team',
    TEAMS: 'Team',
    ENTERPRISE: 'Enterprise',
  }
  return known[key] ?? `${key.charAt(0)}${key.slice(1).toLowerCase()}`
}

/**
 * A reset timestamp as local time, with a date when asked.
 * @param iso - timestamp from the wire.
 * @param withDate - include the short date.
 * @returns the formatted time, or `—` when unreadable.
 */
function resetText(iso: unknown, withDate: boolean): string {
  if (typeof iso !== 'string') return '—'
  const at = Date.parse(iso)
  if (!Number.isFinite(at)) return iso
  return withDate ? shortDate(iso) : clockTime(at)
}

/**
 * Fold one wire snapshot into the chip's label, tone, and card content.
 * @param snapshot - the Host half's balance answer.
 * @param t - namespace translate function.
 * @returns display parts: headline, chip label, rows, note, and bar ratio.
 */
export function describeBalance(snapshot: unknown, t: QuotaTranslate): BalanceView {
  const wire = asRecord(snapshot)
  if (wire === undefined || typeof wire['state'] !== 'string') {
    const label = t('balance.loading')
    return {
      label,
      fullLabel: label,
      headline: t('balance.title'),
      tone: 'muted',
      rows: [],
      note: null,
      bar: null,
      updatedAt: null,
    }
  }
  const balance = wire['balance']
  const error = wire['error']
  const fetchedAt = typeof wire['fetchedAt'] === 'number' ? wire['fetchedAt'] : undefined
  const updatedAt = fetchedAt === undefined ? null : clockTime(fetchedAt)
  const failure = asRecord(error)
  const failureNote = failure !== undefined && typeof failure['message'] === 'string' ? failure['message'] : null

  if (wire['state'] === 'unconfigured') {
    const label = t('balance.unconfigured')
    return {
      label,
      fullLabel: label,
      headline: t('balance.titleUnconfigured'),
      tone: 'muted',
      rows: [],
      note: t('balance.envNote', { env: String(wire['apiKeyEnv'] ?? 'FIREWORKS_API_KEY') }),
      bar: null,
      updatedAt: null,
    }
  }

  const reading = asRecord(balance)
  const monthly = asRecord(reading?.['monthly'])
  const session = asRecord(reading?.['session'])
  if (reading === undefined || monthly === undefined || session === undefined) {
    const label = t('balance.error')
    return {
      label,
      fullLabel: label,
      headline: t('balance.titleError'),
      tone: 'error',
      rows: [],
      note: failureNote,
      bar: null,
      updatedAt,
    }
  }

  const monthlyUsed = clampPercent(num(monthly['usedPercent']))
  const sessionUsed = clampPercent(num(session['usedPercent']))
  const monthlyRemaining = clampPercent(100 - monthlyUsed)
  const sessionRemaining = clampPercent(100 - sessionUsed)
  const plan = asRecord(reading['plan'])
  const rows: DescribeRow[] = [
    [t('balance.plan'), planLabel(plan?.['tier'])],
    [
      t('balance.monthly'),
      `${t('balance.usedRemaining', {
        used: percentText(monthlyUsed),
        remaining: percentText(monthlyRemaining),
      })} · ${t('balance.resets', { time: resetText(monthly['endTime'], true) })}`,
    ],
    [
      t('balance.session'),
      `${t('balance.usedRemaining', {
        used: percentText(sessionUsed),
        remaining: percentText(sessionRemaining),
      })} · ${t('balance.resets', { time: resetText(session['endTime'], false) })}`,
    ],
  ]

  const periodStart = typeof monthly['startTime'] === 'string' ? monthly['startTime'] : null
  const periodEnd = typeof monthly['endTime'] === 'string' ? monthly['endTime'] : null
  if (periodStart !== null && periodEnd !== null) {
    rows.push([t('balance.period'), `${shortDate(periodStart)} – ${shortDate(periodEnd)}`])
  }

  const spend = asRecord(reading['spend'])
  const spendError = asRecord(reading['spendError'])
  if (spend !== undefined) {
    rows.push([t('balance.spend'), usd(spend['actualUsd'])])
    const fraction = finite(spend['savingsFraction']) ?? null
    const savings = usd(spend['savingsUsd'])
    rows.push([
      t('balance.savings'),
      fraction === null
        ? savings
        : t('balance.savingsValue', { amount: savings, percent: String(Math.round(fraction * 100)) }),
    ])
    const cache = finite(spend['cacheHitFraction']) ?? null
    if (cache !== null) rows.push([t('balance.cache'), `${String(Math.round(cache * 100))}%`])
    rows.push([
      t('balance.tokens'),
      t('balance.tokenSplit', {
        input: formatTokens(spend['inputTokens']),
        cached: formatTokens(spend['cacheReadTokens']),
        output: formatTokens(spend['outputTokens']),
      }),
    ])
  } else if (spendError !== undefined) {
    rows.push([t('balance.savings'), t('balance.savingsUnavailable')])
  }

  const label = t('balance.chip', {
    monthly: String(Math.round(monthlyRemaining)),
    session: String(Math.round(sessionRemaining)),
  })
  const spendFailureNote = spendError !== undefined && typeof spendError['message'] === 'string'
    ? spendError['message']
    : null
  return {
    label,
    fullLabel: label,
    headline: t('balance.title'),
    tone: wire['stale'] === true ? 'warn' : Math.min(monthlyRemaining, sessionRemaining) <= 10 ? 'warn' : 'ok',
    rows,
    note: failureNote ?? spendFailureNote,
    bar: monthlyRemaining / 100,
    updatedAt,
  }
}

/**
 * Fold the Host's attributed Session usage into card rows.
 *
 * The direct figures cover this Session's own log, including records written
 * before a context compaction; the subtree figures add live subagent
 * Sessions. Other providers are listed separately and never folded into the
 * Fireworks spend.
 *
 * @param snapshot - the Host half's session answer, or null before the first read.
 * @param t - namespace translate function.
 * @returns state, rows, and explanatory notes.
 */
export function describeSession(snapshot: unknown, t: QuotaTranslate): SessionView {
  const wire = asRecord(snapshot)
  if (wire === undefined) {
    return { state: 'loading', rows: [], notes: [t('session.loading')] }
  }
  if (wire['state'] === 'missing') {
    return { state: 'missing', rows: [], notes: [t('session.missing')] }
  }
  const direct = asRecord(wire['direct'])
  if (wire['state'] !== 'ok' || direct === undefined) {
    return { state: 'error', rows: [], notes: [t('session.error')] }
  }

  const subtree = asRecord(wire['subtree']) ?? direct
  const used = num(direct['requests']) + num(direct['compactionRequests'])
  const otherCalls = num(subtree['otherRequests']) + num(subtree['otherCompactionRequests'])
  const titleCalls = num(subtree['titleRequests'])
  if (used === 0 && otherCalls === 0 && titleCalls === 0) {
    return { state: 'empty', rows: [], notes: [t('session.empty')] }
  }

  const rows: DescribeRow[] = []
  const spend = used > 0 && typeof direct['estimatedUsd'] === 'number'
    ? `~${usdCost(direct['estimatedUsd'])}`
    : '—'
  rows.push([t('session.spend'), spend])
  rows.push([
    t('session.requests'),
    num(direct['compactionRequests']) > 0
      ? t('session.requestsWithCompaction', {
        requests: String(num(direct['requests'])),
        compaction: String(num(direct['compactionRequests'])),
      })
      : String(num(direct['requests'])),
  ])
  rows.push([
    t('session.tokens'),
    t('session.tokenSplit', {
      input: formatTokens(direct['inputTokens']),
      output: formatTokens(direct['outputTokens']),
    }),
  ])
  const cached = num(direct['cacheReadTokens']) + num(direct['cacheWriteTokens'])
  if (cached > 0) rows.push([t('session.cache'), formatTokens(cached)])

  const models = Array.isArray(direct['models'])
    ? [...new Set(direct['models'].flatMap((model) => {
      const entry = asRecord(model)
      const name = entry?.['model']
      return typeof name === 'string' && name !== 'unknown' ? [name] : []
    }))]
    : []
  if (models.length > 0) {
    const shown = models.slice(0, 3)
    const suffix = models.length > shown.length ? ` +${String(models.length - shown.length)}` : ''
    rows.push([t('session.models'), `${shown.join(', ')}${suffix}`])
  }

  if (num(subtree['subagentSessions']) > 0) {
    rows.push([
      t('session.subtree'),
      t('session.subtreeValue', {
        sessions: String(num(subtree['subagentSessions'])),
        spend: typeof subtree['estimatedUsd'] === 'number' ? `~${usdCost(subtree['estimatedUsd'])}` : '—',
      }),
    ])
  }
  if (otherCalls > 0) {
    rows.push([
      t('session.other'),
      t('session.otherValue', {
        requests: String(otherCalls),
        tokens: formatTokens(subtree['otherTokens']),
      }),
    ])
  }
  const generatedAt = finite(wire['generatedAt'])
  if (generatedAt !== undefined) {
    rows.push([t('session.updated'), clockTime(generatedAt)])
  }

  const notes = [t('session.note')]
  if (wire['stale'] === true) {
    const at = generatedAt === undefined ? '—' : clockTime(generatedAt)
    notes.unshift(t('session.stale', { time: at }))
  }
  if (wire['forked'] === true || num(wire['inheritedEventCount']) > 0) {
    notes.push(t('session.forkNote'))
  }
  if (num(subtree['unpricedRequests']) > 0) notes.push(t('session.unpriced'))
  if (titleCalls > 0) notes.push(t('session.titleNote', { count: String(titleCalls) }))
  if (num(subtree['missingSessions']) > 0) {
    notes.push(t('session.subagentMissing', { count: String(num(subtree['missingSessions'])) }))
  }
  return { state: 'ok', rows, notes }
}
