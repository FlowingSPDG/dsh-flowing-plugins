/**
 * The composer-dock chip: concentric usage rings, the compact two-window
 * reading, the monthly alert, and the free-model badge. Clicking it opens the
 * panel above it.
 *
 * The rings are the reference pill's most legible idea at this size: the outer
 * arc is the rolling 5-hour window, the inner arc is the week, and each arc
 * carries its own tone. The monthly window is only called out once it is near
 * a limit, which keeps the dock row short without hiding a spent month.
 *
 * @module @local/opencode-go-quota/client/chip
 */

import * as React from 'react'
import { createPortal } from 'react-dom'

import {
  describeFree,
  describeSession,
  describeUsage,
  type TranslateFn,
  type WindowView,
} from './describe.ts'
import {
  useFreeModels,
  usePanel,
  useSessionUsage,
  useUsage,
  type ReadFree,
  type ReadSessionUsage,
  type ReadUsage,
} from './hooks.ts'
import { ringArc } from './ring.ts'
import { GaugeIcon, QuotaPanel } from './panel.tsx'

/** Props the registration's inject face supplies to the chip. */
export interface ChipProps {
  t: TranslateFn
  sessionId?: string | undefined
  readUsage: ReadUsage
  readSessionUsage: ReadSessionUsage
  readFree: ReadFree
}

/** The chip's two arcs: the rolling window outside, the week inside. */
function ConcentricRings({
  rolling,
  weekly,
}: {
  rolling: WindowView
  weekly: WindowView
}): React.JSX.Element {
  const size = 18
  const center = size / 2
  const outerRadius = center - 2
  const innerRadius = outerRadius - 3.1
  const outer = ringArc(rolling.percent, outerRadius)
  const inner = ringArc(weekly.percent, innerRadius)
  return (
    <svg
      className="ogq-rings"
      width={size}
      height={size}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      aria-hidden={true}
    >
      <circle
        className="ogq-ring-track"
        cx={center}
        cy={center}
        r={outerRadius}
        strokeWidth={2}
      />
      {rolling.percent > 0 ? (
        <circle
          className="ogq-ring-arc"
          data-window="rolling"
          data-tone={rolling.tone}
          cx={center}
          cy={center}
          r={outerRadius}
          strokeWidth={2}
          strokeDasharray={outer.dashArray}
          strokeDashoffset={outer.dashOffset}
        />
      ) : null}
      <circle
        className="ogq-ring-track"
        cx={center}
        cy={center}
        r={innerRadius}
        strokeWidth={2}
      />
      {weekly.percent > 0 ? (
        <circle
          className="ogq-ring-arc"
          data-window="weekly"
          data-tone={weekly.tone}
          cx={center}
          cy={center}
          r={innerRadius}
          strokeWidth={2}
          strokeDasharray={inner.dashArray}
          strokeDashoffset={inner.dashOffset}
        />
      ) : null}
    </svg>
  )
}

/** One window's reading, toned independently of its sibling. */
function Reading({
  label,
  item,
}: {
  label: string
  item: WindowView
}): React.JSX.Element {
  return (
    <span className="ogq-reading" data-tone={item.tone}>
      {label} {String(Math.round(item.percent))}%
    </span>
  )
}

/**
 * Go usage windows, ambient on the composer's stats row.
 * @param props - readers, translate function, and the mounted Session id.
 * @returns the chip and, while open, the portalled panel.
 */
export function UsageChip({
  t,
  readUsage,
  readSessionUsage,
  readFree,
  sessionId,
}: ChipProps): React.JSX.Element {
  const {
    snapshot: usageSnapshot,
    refreshing: usageRefreshing,
    refresh: refreshUsage,
  } = useUsage(readUsage)
  const {
    snapshot: freeSnapshot,
    refreshing: freeRefreshing,
    refresh: refreshFree,
  } = useFreeModels(readFree)
  const view = describeUsage(usageSnapshot, t)
  const freeView = describeFree(freeSnapshot, t)
  const ackKey =
    freeSnapshot === null
      ? ''
      : freeSnapshot.newFree
          .map((model) => model.id)
          .sort()
          .join(',')
  const panel = usePanel()
  const session = useSessionUsage(readSessionUsage, sessionId, panel.open)
  const sessionView =
    sessionId !== undefined && sessionId !== ''
      ? describeSession(session, t)
      : {
          state: 'unavailable',
          rows: [],
          notes: [t('session.unavailable')],
          tone: 'muted' as const,
        }

  // Opening the panel acknowledges the currently reported new free models.
  React.useEffect(() => {
    if (!panel.open) return
    if (ackKey === '') return
    Promise.resolve()
      .then(() => readFree(true, true))
      .catch(() => {})
  }, [panel.open, ackKey, readFree])

  const refreshAll = React.useCallback(() => {
    refreshUsage()
    refreshFree()
  }, [refreshUsage, refreshFree])

  const rolling = view.windows.find((window) => window.key === 'rolling')
  const weekly = view.windows.find((window) => window.key === 'weekly')
  const monthly = view.windows.find((window) => window.key === 'monthly')
  const rings = view.state === 'ok' && rolling !== undefined && weekly !== undefined

  // Badge priority: a watched model is free right now > new free models >
  // the current free-model count, so the free windows stay visible without
  // opening the panel.
  const watchedFree = freeView.watched.some((model) => model.free)
  const badgeText = watchedFree
    ? t('free.badge')
    : freeView.newIds.size > 0
      ? `+${String(freeView.newIds.size)}`
      : freeView.models.length > 0
        ? String(freeView.models.length)
        : null

  return (
    <React.Fragment>
      <button
        type="button"
        ref={panel.anchorRef}
        className="ogq-chip"
        data-tone={view.tone}
        data-stale={view.stale ? 'true' : 'false'}
        data-opencode-usage={view.tone}
        data-opencode-free={watchedFree ? 'true' : 'false'}
        aria-haspopup="dialog"
        aria-expanded={panel.open}
        aria-label={`${view.headline}: ${view.label}`}
        title={view.label}
        onClick={panel.toggle}
      >
        {rings ? <ConcentricRings rolling={rolling} weekly={weekly} /> : <GaugeIcon />}
        <span className="ogq-label">
          {rings ? (
            <>
              <Reading label={t('usage.rollingShort')} item={rolling} />
              <span className="ogq-sep">{'/'}</span>
              <Reading label={t('usage.weeklyShort')} item={weekly} />
            </>
          ) : (
            <span className="ogq-state-label">{view.compactLabel}</span>
          )}
        </span>
        {view.monthlyAlert && monthly !== undefined ? (
          <span className="ogq-month-alert" data-tone={monthly.tone}>
            · {t('usage.monthlyShort')} {String(Math.round(monthly.percent))}%
          </span>
        ) : null}
        {view.stale ? <span className="ogq-stale">· {t('usage.staleShort')}</span> : null}
        {badgeText !== null ? <span className="ogq-free-badge">{badgeText}</span> : null}
      </button>
      {panel.open && panel.placement !== null
        ? createPortal(
            <QuotaPanel
              view={view}
              sessionView={sessionView}
              freeView={freeView}
              placement={panel.placement}
              panelRef={panel.panelRef}
              refreshing={usageRefreshing || freeRefreshing}
              onRefresh={refreshAll}
              t={t}
            />,
            document.body,
          )
        : null}
    </React.Fragment>
  )
}
