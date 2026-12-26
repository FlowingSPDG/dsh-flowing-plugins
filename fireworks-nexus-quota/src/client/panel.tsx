/**
 * The card that opens above the chip: usage headline, usage bar, the full
 * breakdown, and this Session's Fireworks-only usage.
 *
 * It renders through a portal into `document.body` because the docked
 * composer contains fixed overlays; its box is positioned by the chip's
 * placement hook.
 *
 * @module @local/fireworks-nexus-quota/client/panel
 */

import type { ReactNode, RefObject } from 'react'

import type { BalanceView, DescribeRow, SessionView } from './describe.ts'
import type { QuotaTranslate } from './describe.ts'
import type { PanelPlacement } from './hooks.ts'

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

/** A spark glyph, drawn from the current text color. */
export function NexusIcon(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden={true}>
      <path
        d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z"
        stroke="currentColor"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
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
    <section className="nq-session" data-nexus-session={view.state}>
      <div className="nq-session-head">
        <span className="nq-panel-title">{t('session.title')}</span>
      </div>
      <RowList rows={view.rows} prefix="session" className="nq-rows nq-rows-plain" />
      {view.notes.map((note, index) => (
        <p key={`session-note-${String(index)}`} className="nq-note">
          {note}
        </p>
      ))}
    </section>
  )
}

/**
 * The opened card body. The chip portals it into `document.body`.
 * @param props - balance view, session view, placement, card ref, translate function.
 * @returns the card.
 */
export function BalancePanel({ view, sessionView, placement, panelRef, refreshing, onRefresh, t }: {
  view: BalanceView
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
      className="nq-panel"
      role="dialog"
      aria-modal={false}
      aria-label={view.headline}
      aria-busy={refreshing}
      tabIndex={-1}
      style={{
        left: `${String(placement.left)}px`,
        bottom: `${String(placement.bottom)}px`,
        width: `${String(placement.width)}px`,
        maxHeight: `${String(placement.maxHeight)}px`,
      }}
    >
      <div className="nq-panel-head">
        <NexusIcon />
        <span className="nq-panel-title">{view.headline}</span>
        <span className="nq-panel-value">{view.fullLabel}</span>
      </div>
      {view.bar !== null ? (
        <div
          className="nq-bar"
          data-tone={view.tone}
          role="progressbar"
          aria-label={t('balance.monthly')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(view.bar * 100)}
        >
          <div className="nq-bar-fill" style={{ width: `${String(Math.round(view.bar * 100))}%` }} />
        </div>
      ) : null}
      <RowList rows={view.rows} prefix="label" className="nq-rows" />
      {view.note !== null ? <p className="nq-note">{view.note}</p> : null}
      <div className="nq-actions">
        <span className="nq-updated">
          {t('balance.updated')} {view.updatedAt ?? '—'}
        </span>
        <button
          type="button"
          className="nq-refresh"
          onClick={onRefresh}
          disabled={refreshing}
        >
          <RefreshIcon />
          <span>{t(refreshing ? 'balance.refreshing' : 'balance.refresh')}</span>
        </button>
      </div>
      <SessionSection view={sessionView} t={t} />
    </div>
  )
}
