/**
 * Wire contract shared by the two halves of the Fireworks Nexus quota chip.
 *
 * Both routes answer plain JSON below the authenticated `/api` carrier, so the
 * browser half only ever receives these shapes; the Host half is the single
 * place that turns a credential, an HTTP answer, and a Session projection into
 * them.
 *
 * This module also carries the one local declaration of the Host RPC face this
 * package depends on. `ctx.connection` is provided by
 * `@deepseek-ai/dsh-client-connection`, which is not a dependency of this
 * workspace; declaring the two members used here is cheaper than adding a
 * package for a type, and it stays honest because the shape below mirrors that
 * package's `register` signature.
 *
 * @module @local/fireworks-nexus-quota/wire
 */

/** Machine-readable balance failure codes the browser half phrases. */
export type BalanceErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'rate-limited'
  | 'unavailable'
  | 'invalid-json'
  | 'network'
  | 'request-failed'
  | 'unexpected-shape'
  | 'no-account'
  | 'no-user'
  | 'no-plan'
  | `http-${number}`

/** One failed balance attempt, as served to the chip. */
export interface BalanceError {
  code: BalanceErrorCode
  message: string
  /** Seconds the endpoint asked the caller to wait; only a seconds `retry-after` is honoured. */
  retryAfterSeconds?: number
}

/** Active Nexus plan, with its billing period. */
export interface NexusPlan {
  /** `PRO`, `MAX`, `ULTRA`, `TEAMS`, `ENTERPRISE`, ... as Fireworks names it. */
  tier: string
  state: string
  periodStart: string | null
  periodEnd: string | null
}

/** One Nexus usage window: monthly or the rolling 5-hour session window. */
export interface NexusWindow {
  /** Percentage of the window's allowance already used, 0–100. */
  usedPercent: number
  startTime: string | null
  endTime: string | null
}

/** Actual spend, savings, and token counts for the current plan period. */
export interface NexusSpend {
  actualUsd: number
  baselineUsd: number
  savingsUsd: number
  savingsFraction: number | null
  cacheHitFraction: number | null
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  currency: string
  startDate: string
  endDate: string
}

/** One normalized Nexus balance reading. */
export interface NexusBalance {
  kind: 'nexus'
  plan: NexusPlan
  monthly: NexusWindow
  session: NexusWindow
  overageStatus: string | null
  spend: NexusSpend | null
  spendError: BalanceError | null
}

/** Outcome of one balance read. */
export type BalanceState = 'ok' | 'unconfigured' | 'error'

/** `GET api/fireworks-nexus-quota/balance` answer. */
export interface BalanceSnapshot {
  state: BalanceState
  /** Credential reference the Host resolved, so the panel can name the variable. */
  apiKeyEnv: string
  /** Epoch milliseconds of the last successful read, or null before one. */
  fetchedAt: number | null
  /** True when a failed attempt still carries the previous reading. */
  stale: boolean
  balance: NexusBalance | null
  error: BalanceError | null
}

/** One `provider\0model` bucket, folded from the Session log. */
export interface ModelUsage {
  provider: string
  model: string
  requests: number
  compactionRequests: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  totalTokens: number
  estimatedUsd: number
  priced: boolean
  unpricedRequests: number
  nexus: boolean
}

/** Frozen attributed usage of one Session (or a merged subtree). */
export interface UsageSummary {
  requests: number
  compactionRequests: number
  titleRequests: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  totalTokens: number
  /** Estimated USD, or null when nothing could be priced. */
  estimatedUsd: number | null
  pricedRequests: number
  unpricedRequests: number
  firstAt: number | null
  lastAt: number | null
  models: ModelUsage[]
  otherModels: ModelUsage[]
  otherRequests: number
  otherCompactionRequests: number
  otherTokens: number
  forked: boolean
  inheritedEventCount: number
}

/** A merged subtree also reports how many children contributed. */
export interface SubtreeSummary extends UsageSummary {
  subagentSessions: number
  missingSessions: number
}

/** Basis note the panel prints under its figures. */
export interface PricingBasis {
  basis: 'published-list-price'
  source: string
  note: string
}

/** Successful `GET api/fireworks-nexus-quota/session?sessionId=…` answer. */
export interface SessionUsageSnapshot {
  state: 'ok'
  sessionId: string
  provider: string
  asOfSeq: number
  forked: boolean
  inheritedEventCount: number
  direct: UsageSummary
  subtree: SubtreeSummary
  pricing: PricingBasis
  generatedAt: number
}

/** Non-`ok` session answers: no id, unknown id, or a fold that threw. */
export interface SessionUsageFailure {
  state: 'invalid' | 'missing' | 'error'
  sessionId?: string
  provider: string
  generatedAt: number
  error?: { code: 'projection-failed'; message: string }
}

/** `GET api/fireworks-nexus-quota/session?sessionId=…` answer. */
export type SessionSnapshot = SessionUsageSnapshot | SessionUsageFailure

/** One exact Host route registered through the authenticated connection carrier. */
export interface FetchRoute {
  path: string
  methods: readonly string[]
  requestBody: 'buffered'
  fetch(request: Request): Response | Promise<Response>
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Host RPC carrier (`@deepseek-ai/dsh-client-connection`); only the route registry is used here. */
    connection: { fetch: { register(route: FetchRoute): () => void } }
  }
}
