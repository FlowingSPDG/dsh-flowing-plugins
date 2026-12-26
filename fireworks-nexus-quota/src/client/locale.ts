/**
 * The chip's copy, and the one declaration of its locale namespace.
 *
 * `ja` owns the key set; `en` is typed against it, so a key added to one
 * dictionary without the other is a compile error. The namespace name stays
 * `fireworksNexusQuota`, matching the registration in the browser entry and
 * the package's locale metadata.
 *
 * @module @local/fireworks-nexus-quota/client/locale
 */

/** Dictionaries' shared key set, driven by the Japanese copy. */
const ja = {
  'balance.loading': 'Nexus 読み込み中',
  'balance.unconfigured': 'Nexus 未設定',
  'balance.error': 'Nexus 取得失敗',
  'balance.title': 'Fireworks Nexus 使用量',
  'balance.titleUnconfigured': 'Fireworks Nexus の使用量は取得できません',
  'balance.titleError': 'Fireworks Nexus の使用量を取得できませんでした',
  'balance.envNote': 'APIキーを環境変数 {env} に設定すると表示されます。',
  'balance.chip': '月 {monthly}% / 5h {session}%',
  'balance.plan': 'プラン',
  'balance.monthly': '今月',
  'balance.session': '5時間',
  'balance.usedRemaining': '{used}% 使用 / 残り {remaining}%',
  'balance.resets': 'リセット {time}',
  'balance.period': '対象期間',
  'balance.spend': '実費',
  'balance.savings': '節約額',
  'balance.savingsValue': '{amount} ({percent}%)',
  'balance.cache': 'キャッシュヒット',
  'balance.tokens': 'トークン',
  'balance.tokenSplit': '入力 {input} / キャッシュ {cached} / 出力 {output}',
  'balance.updated': '取得時刻',
  'balance.refresh': '更新',
  'balance.refreshing': '更新中…',
  'balance.retryAfter': '{seconds} 秒後に再試行してください。',
  'balance.savingsUnavailable': '節約額は取得できません',
  'session.title': 'このセッション',
  'session.loading': 'セッション消費を読み込み中…',
  'session.missing': 'このセッションの利用情報を取得できませんでした。',
  'session.unavailable': 'セッションが選択されていないため利用情報を表示できません。',
  'session.error': 'セッション消費を取得できませんでした。',
  'session.empty': 'このセッションではまだ Fireworks Nexus を利用していません。',
  'session.spend': '推定消費',
  'session.requests': 'リクエスト',
  'session.requestsWithCompaction': '{requests} 回（圧縮 {compaction} 回）',
  'session.tokens': 'トークン',
  'session.tokenSplit': '入力 {input} / 出力 {output}',
  'session.cache': 'キャッシュ',
  'session.models': 'モデル',
  'session.subtree': '合計（サブエージェント込み）',
  'session.subtreeValue': '{sessions} 件 · {spend}',
  'session.other': '他LLM利用',
  'session.otherValue': '{requests} 回 · {tokens}',
  'session.note': 'Fireworks の公表単価による概算です。コンテキスト圧縮前の利用を含み、他LLMとタイトル生成は推定消費に含みません。',
  'session.unpriced': '単価が不明なモデルの利用は推定に含まれていません。',
  'session.titleNote': 'タイトル生成 {count} 回はトークンがログに残らないため、推定に含まれません。',
  'session.subagentMissing': '未読込・終了済みのサブエージェント {count} 件は含まれていません。',
  'session.updated': '計測時刻',
  'session.stale': '更新に失敗しました（{time} 時点の値）',
  'session.forkNote': 'フォーク元から引き継いだ利用は含みません。',
} as const

/** Keys of this bundle's copy. */
export type QuotaTextKey = keyof typeof ja

/** English copy, complete against {@link QuotaTextKey}. */
export const en: Record<QuotaTextKey, string> = {
  'balance.loading': 'Nexus loading',
  'balance.unconfigured': 'Nexus not set up',
  'balance.error': 'Nexus unavailable',
  'balance.title': 'Fireworks Nexus usage',
  'balance.titleUnconfigured': 'Fireworks Nexus usage is unavailable',
  'balance.titleError': 'Could not read Fireworks Nexus usage',
  'balance.envNote': 'Set the API key in the {env} environment variable to show it here.',
  'balance.chip': 'month {monthly}% / 5h {session}%',
  'balance.plan': 'Plan',
  'balance.monthly': 'This month',
  'balance.session': '5-hour',
  'balance.usedRemaining': '{used}% used / {remaining}% left',
  'balance.resets': 'Resets {time}',
  'balance.period': 'Period',
  'balance.spend': 'Actual spend',
  'balance.savings': 'Estimated savings',
  'balance.savingsValue': '{amount} ({percent}%)',
  'balance.cache': 'Cache hit',
  'balance.tokens': 'Tokens',
  'balance.tokenSplit': 'in {input} / cached {cached} / out {output}',
  'balance.updated': 'Read at',
  'balance.refresh': 'Refresh',
  'balance.refreshing': 'Refreshing…',
  'balance.retryAfter': 'Try again in {seconds} seconds.',
  'balance.savingsUnavailable': 'Savings unavailable',
  'session.title': 'This session',
  'session.loading': 'Loading session spend…',
  'session.missing': 'Could not read this session’s usage.',
  'session.unavailable': 'Select a session to see its usage.',
  'session.error': 'Could not read session spend.',
  'session.empty': 'This session has not used Fireworks Nexus yet.',
  'session.spend': 'Estimated spend',
  'session.requests': 'Requests',
  'session.requestsWithCompaction': '{requests} ({compaction} compaction)',
  'session.tokens': 'Tokens',
  'session.tokenSplit': 'in {input} / out {output}',
  'session.cache': 'Cached',
  'session.models': 'Models',
  'session.subtree': 'Total (with subagents)',
  'session.subtreeValue': '{sessions} sessions · {spend}',
  'session.other': 'Other LLM use',
  'session.otherValue': '{requests} calls · {tokens}',
  'session.note': 'Estimated from Fireworks’s published list prices. Includes pre-compaction usage; other LLMs and title generation are excluded.',
  'session.unpriced': 'Usage of models without a known list price is excluded from the estimate.',
  'session.titleNote': '{count} title-generation call(s) are excluded because their tokens are not logged.',
  'session.updated': 'Measured at',
  'session.stale': 'Refresh failed; showing the {time} reading.',
  'session.forkNote': 'Usage inherited from the fork source is excluded.',
  'session.subagentMissing': '{count} subagent session(s) were not loaded or have ended and are excluded.',
}

/** Locale namespace owned by this bundle. */
export const NS = 'fireworksNexusQuota' as const

/** Japanese copy, exported for registration. */
export { ja }

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** Copy of the Fireworks Nexus quota chip and its card. */
    fireworksNexusQuota: QuotaTextKey
  }
}
