/**
 * Polling and panel placement for the quota chip.
 *
 * The chip asks for a fresh balance once a minute (the Host cache is shared,
 * so several mounted chips still cost one upstream read), and the open card
 * re-reads the Session every ten seconds while the agent works. Both readers
 * are injected by the plugin body, so these hooks never touch `fetch`
 * themselves.
 *
 * @module @local/ollama-quota/client/hooks
 */

import * as React from 'react'

/** How often a mounted chip asks for a fresh reading; the Host cache is shared. */
const POLL_MS = 60_000

/** How often an open panel re-reads the Session while the agent is working. */
const SESSION_POLL_MS = 10_000

/** Reads the balance route; `force` asks the Host to bypass its cache. */
export type ReadBalance = (force: boolean) => Promise<unknown>

/** Reads one Session's attributed usage from the Host. */
export type ReadSessionUsage = (sessionId: string) => Promise<unknown>

/** Elements that keep their own focus when a press lands on them. */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"], [contenteditable=""], [tabindex]:not([tabindex="-1"])'

/** Fixed-position box the card is anchored to. */
export interface PanelPlacement {
  left: number
  width: number
  bottom: number
  maxHeight: number
}

/** Open state, anchor geometry, and the refs the card is placed against. */
export interface PanelHandle {
  open: boolean
  placement: PanelPlacement | null
  toggle: () => void
  anchorRef: React.RefObject<HTMLButtonElement | null>
  panelRef: React.RefObject<HTMLDivElement | null>
}

/** Message of an unknown thrown value. */
function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

/** A polled balance plus the action that forces an immediate reread. */
export interface PolledBalance {
  /** Latest answer, or null before the first one. */
  snapshot: unknown
  /** A read is in flight. */
  refreshing: boolean
  /** Bypass the Host cache and poll again now. */
  refresh: () => void
}

/**
 * Ask the Host half for the balance, once per poll interval so a transient
 * failure heals without a page reload. A manual refresh aborts the wait for
 * the next interval, forces the Host cache, and restarts the cadence from the
 * new answer.
 *
 * @param readBalance - injected reader.
 * @returns the latest snapshot, its in-flight state, and refresh.
 */
export function useBalance(readBalance: ReadBalance): PolledBalance {
  const [snapshot, setSnapshot] = React.useState<unknown>(null)
  const [refreshing, setRefreshing] = React.useState(false)
  const [tick, setTick] = React.useState(0)
  const forceNext = React.useRef(false)
  React.useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const poll = (): void => {
      const force = forceNext.current
      forceNext.current = false
      setRefreshing(true)
      Promise.resolve()
        .then(() => readBalance(force))
        .then((next) => {
          if (!cancelled) setSnapshot(next)
        })
        .catch((error: unknown) => {
          if (cancelled) return
          setSnapshot({
            state: 'error',
            balance: null,
            fetchedAt: null,
            error: { message: messageOf(error) },
          })
        })
        .then(() => {
          if (cancelled) return
          setRefreshing(false)
          timer = setTimeout(poll, POLL_MS)
        })
    }
    poll()
    return () => {
      cancelled = true
      if (timer !== null) clearTimeout(timer)
    }
  }, [readBalance, tick])
  const refresh = React.useCallback(() => {
    forceNext.current = true
    setTick((value) => value + 1)
  }, [])
  return { snapshot, refreshing, refresh }
}

/**
 * Read the current Session's attributed usage while the card is open.
 * Polling covers live turns, tool logs, model switches, and compaction
 * without making the card depend on any one transcript event.
 * @param readUsage - injected host reader.
 * @param sessionId - the mounted Session identity.
 * @param active - whether the card is open.
 * @returns the latest host snapshot, or null before the first read.
 */
export function useSessionUsage(
  readUsage: ReadSessionUsage,
  sessionId: string,
  active: boolean,
): unknown {
  const [snapshot, setSnapshot] = React.useState<unknown>(null)
  const loadedSession = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (typeof readUsage !== 'function' || typeof sessionId !== 'string' || sessionId === '') {
      loadedSession.current = null
      setSnapshot(null)
      return
    }
    // Switching Sessions must not show the previous Session's rows while the
    // new read is in flight; re-opening the same Session keeps its last answer
    // so the card can open already populated.
    if (loadedSession.current !== sessionId) {
      loadedSession.current = sessionId
      setSnapshot(null)
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const poll = (): void => {
      Promise.resolve()
        .then(() => readUsage(sessionId))
        .then((next) => {
          if (!cancelled) setSnapshot(next)
        })
        .catch((error: unknown) => {
          if (cancelled) return
          setSnapshot((previous: unknown) => {
            const record = typeof previous === 'object' && previous !== null
              ? previous as Record<string, unknown>
              : undefined
            return record !== undefined && record['state'] === 'ok'
              ? { ...record, stale: true }
              : { state: 'error', direct: null, error: { message: messageOf(error) } }
          })
        })
        .then(() => {
          // Prefetch once while closed; only keep polling while the card is
          // open. Re-opening re-runs this effect and reads again.
          if (!cancelled && active) timer = setTimeout(poll, SESSION_POLL_MS)
        })
    }
    poll()
    return () => {
      cancelled = true
      if (timer !== null) clearTimeout(timer)
    }
  }, [active, readUsage, sessionId])
  return snapshot
}

/**
 * The chip's open state plus its placement. The card anchors above the chip
 * and closes on Escape or an outside press. It deliberately does not close on
 * scroll: agent replies and tool logs scroll the transcript while the user is
 * reading the card, and that must not dismiss it.
 * @returns open state, placement, toggle, and the two refs.
 */
export function usePanel(): PanelHandle {
  const anchorRef = React.useRef<HTMLButtonElement | null>(null)
  const panelRef = React.useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = React.useState(false)
  const [placement, setPlacement] = React.useState<PanelPlacement | null>(null)

  /** Re-anchor the fixed card above the chip after a layout change. */
  const measure = React.useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect()
    if (rect === undefined) return
    const width = Math.min(352, window.innerWidth - 24)
    const centered = rect.left + rect.width / 2 - width / 2
    const left = Math.min(Math.max(12, centered), Math.max(12, window.innerWidth - width - 12))
    setPlacement({
      left,
      width,
      bottom: window.innerHeight - rect.top + 8,
      maxHeight: Math.max(160, rect.top - 20),
    })
  }, [])

  const toggle = React.useCallback(() => {
    setOpen((wasOpen) => !wasOpen)
  }, [])

  /** Return focus to the trigger when the card closes under the keyboard. */
  const restoreFocus = React.useCallback(() => {
    anchorRef.current?.focus()
  }, [])

  React.useEffect(() => {
    if (!open) return
    // The panel mounts a commit after `open` because it needs a placement;
    // wait for the ref instead of focusing a null node on the first frame.
    let frame = requestAnimationFrame(function focusWhenMounted() {
      const panel = panelRef.current
      if (panel !== null) {
        panel.focus()
        return
      }
      frame = requestAnimationFrame(focusWhenMounted)
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    measure()
    const onPointer = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Node && panelRef.current?.contains(target)) return
      if (target instanceof Node && anchorRef.current?.contains(target)) return
      // A press on another control keeps that control's focus; a press on
      // inert space returns focus to the trigger.
      const keepsFocus =
        target instanceof Element && target.closest(FOCUSABLE_SELECTOR) !== null
      setOpen(false)
      if (!keepsFocus) restoreFocus()
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      // Consume the key before DSH's shortcut dispatcher can arm Esc-Esc
      // "stop turn"; closing the card is the whole intended action.
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      restoreFocus()
    }
    const onLayout = (): void => {
      measure()
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onLayout)
    window.visualViewport?.addEventListener('resize', onLayout)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(onLayout) : null
    const anchor = anchorRef.current
    if (observer !== null && anchor !== null) {
      const observed = new Set<Element | null>([
        anchor,
        anchor.parentElement,
        anchor.closest('[data-composer-card]'),
        anchor.closest('[data-composer-dock]'),
      ])
      for (const element of observed) {
        if (element !== null) observer.observe(element)
      }
    }
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onLayout)
      window.visualViewport?.removeEventListener('resize', onLayout)
      observer?.disconnect()
    }
  }, [measure, open, restoreFocus])

  // Re-opening must never flash the previous anchor position.
  React.useEffect(() => {
    if (!open) setPlacement(null)
  }, [open])

  return { open, placement, toggle, anchorRef, panelRef }
}
