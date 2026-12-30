/**
 * The clock reading shown beside the balance: the current side of Ollama
 * Cloud's peak window, the time left on it, and the rows of the card section.
 *
 * The pure arithmetic lives in `../peak.ts`; this module only turns it into
 * the chip's copy and the card's description list.
 *
 * @module @local/ollama-quota/client/peak
 */

import type { DescribeRow, QuotaTranslate } from './describe.ts'
import { formatRemaining, peakState } from '../peak.ts'

/** Everything the chip's off-peak reading and the card section need. */
export interface PeakView {
  /** Whether the current instant bills at the peak rate. */
  peak: boolean
  /** Short side name for the chip: `ピーク` / `オフピーク`. */
  stateLabel: string
  /** Side plus time left: `オフピーク · 10時間10分`. */
  label: string
  /** Time left on the current side, without the side name. */
  remaining: string
  /** Card section heading. */
  title: string
  /** The card section's `label → value` rows. */
  rows: DescribeRow[]
}

/**
 * Local wall-clock time of a UTC instant, for the card.
 * @param at - epoch milliseconds.
 * @returns the local `HH:MM` reading.
 */
function localClock(at: number): string {
  try {
    return new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  } catch {
    return new Date(at).toISOString().slice(11, 16)
  }
}

/**
 * Fold one instant into the off-peak reading used by the merged chip and card.
 * @param now - epoch milliseconds, normally `Date.now()`.
 * @param t - namespace translate function.
 * @returns the side, its label, and the card rows.
 */
export function describePeak(now: number, t: QuotaTranslate): PeakView {
  const state = peakState(now)
  const remaining = formatRemaining(state.remainingMs, t)
  const stateLabel = t(state.peak ? 'peak.chip.peak' : 'peak.chip.offPeak')
  const label = t(state.peak ? 'peak.label' : 'offPeak.label', { remaining })
  const rows: DescribeRow[] = [
    [t('peak.now'), t(state.peak ? 'peak.state.peak' : 'peak.state.offPeak')],
    [t('peak.window'), t('peak.windowValue')],
    [
      t('peak.next'),
      `${t(state.peak ? 'peak.nextToOffPeak' : 'peak.nextToPeak')} — ${t('peak.remaining', { remaining })}`,
    ],
    [t('peak.localClockLabel'), localClock(state.nextAt)],
  ]
  return {
    peak: state.peak,
    stateLabel,
    label,
    remaining,
    title: t('peak.title'),
    rows,
  }
}
