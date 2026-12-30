/**
 * The card that opens above the chip: balance headline, credit bar, the full
 * breakdown, and this Session's Ollama-only usage.
 *
 * It renders through a portal into `document.body` because the docked
 * composer contains fixed overlays; its box is positioned by the chip's
 * placement hook.
 *
 * @module @local/ollama-quota/client/panel
 */

import type { ReactNode, RefObject } from 'react'

import type { BalanceView, DescribeRow, SessionView } from './describe.ts'
import type { QuotaTranslate } from './describe.ts'
import type { PanelPlacement } from './hooks.ts'
import type { PeakView } from './peak.ts'

/** The footer's refresh glyph. */
function RefreshIcon(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden={true}>
      <path
        d="M13 7.5A5 5 0 1 1 11.2 4"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <path d="M13 3v3.5H9.5" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  )
}

/** A coin glyph, drawn from the current text color. */
export function CoinIcon(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden={true}>
      <circle cx={8} cy={8} r={6.4} stroke="currentColor" strokeWidth={1.3} />
      <path
        d="M6 5.6 L8 8.4 L10 5.6 M8 8.4 V10.9 M6.2 9.4 H9.8"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Clock glyph: a dial with the current half filled. */
function ClockIcon(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden={true}>
      <circle cx={8} cy={8} r={6.4} stroke="currentColor" strokeWidth={1.3} />
      <path d="M8 8 V4.4" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M8 8 L10.7 9.7" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" />
    </svg>
  )
}

/**
 * One description list of `label → value` rows.
 * @param props - rows and the key prefix that keeps React pairs unique.
 * @returns the list, or null without rows.
 */
function RowList({ rows, prefix, className }: {
  rows: DescribeRow[]
  prefix: string
  className: string
}): ReactNode {
  if (rows.length === 0) return null
  return (
    <dl className={className}>
      {rows.flatMap((row, index) => [
        <dt key={`${prefix}-label-${String(index)}`}>{row[0]}</dt>,
        <dd key={`${prefix}-value-${String(index)}`}>{row[1]}</dd>,
      ])}
    </dl>
  )
}

/**
 * The card's session block: attributed spend, tokens, and scope notes.
 * @param props - the described session view and the translate function.
 * @returns the section.
 */
function SessionSection({ view, t }: { view: SessionView; t: QuotaTranslate }): ReactNode {
  return (
    <section className="oq-session" data-ollama-session={view.state}>
      <div className="oq-session-head">
        <span className="oq-panel-title">{t('session.title')}</span>
      </div>
      <RowList rows={view.rows} prefix="session" className="oq-rows oq-rows-plain" />
      {view.notes.map((note, index) => (
        <p key={`session-note-${String(index)}`} className="oq-note">
          {note}
        </p>
      ))}
    </section>
  )
}

/**
 * The card's off-peak block: current side, peak window, next change, and the
 * local clock for that change.
 * @param props - the described peak view and the translate function.
 * @returns the section.
 */
function PeakSection({ view, t }: { view: PeakView; t: QuotaTranslate }): ReactNode {
  return (
    <section
      className="oq-peak-section"
      data-ollama-peak={view.peak ? 'peak' : 'off-peak'}
    >
      <div className="oq-peak-head">
        <ClockIcon />
        <span className="oq-panel-title">{view.title}</span>
        <span className="oq-peak-reading">{view.label}</span>
      </div>
      <RowList rows={view.rows} prefix="peak" className="oq-rows oq-rows-plain" />
    </section>
  )
}

/**
 * The opened card body. The chip portals it into `document.body`.
 * @param props - balance view, peak view, session view, placement, card ref, translate function.
 * @returns the card.
 */
export function BalancePanel({ view, peak, sessionView, placement, panelRef, refreshing, onRefresh, t }: {
  view: BalanceView
  peak: PeakView
  sessionView: SessionView
  placement: PanelPlacement
  panelRef: RefObject<HTMLDivElement | null>
  /** A balance read is in flight. */
  refreshing: boolean
  /** Bypass the Host cache and reread the balance. */
  onRefresh: () => void
  t: QuotaTranslate
}): ReactNode {
  return (
    <div
      ref={panelRef}
      className="oq-panel"
      role="dialog"
      aria-modal={false}
      aria-label={t('panel.title')}
      aria-busy={refreshing}
      tabIndex={-1}
      style={{
        left: `${String(placement.left)}px`,
        bottom: `${String(placement.bottom)}px`,
        width: `${String(placement.width)}px`,
        maxHeight: `${String(placement.maxHeight)}px`,
      }}
    >
      <div className="oq-panel-head">
        <CoinIcon />
        <span className="oq-panel-title">{view.headline}</span>
        <span className="oq-panel-value">{view.fullLabel}</span>
      </div>
      {view.bar !== null ? (
        <div
          className="oq-bar"
          data-tone={view.tone}
          role="progressbar"
          aria-label={t('balance.included')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(view.bar * 100)}
        >
          <div className="oq-bar-fill" style={{ width: `${String(Math.round(view.bar * 100))}%` }} />
        </div>
      ) : null}
      <RowList rows={view.rows} prefix="label" className="oq-rows" />
      {view.note !== null ? <p className="oq-note">{view.note}</p> : null}
      <div className="oq-actions">
        <span className="oq-updated">
          {t('balance.updated')} {view.updatedAt ?? '—'}
        </span>
        <button
          type="button"
          className="oq-refresh"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshIcon />
          <span>{t(refreshing ? 'balance.refreshing' : 'balance.refresh')}</span>
        </button>
      </div>
      <PeakSection view={peak} t={t} />
      <SessionSection view={sessionView} t={t} />
    </div>
  )
}
