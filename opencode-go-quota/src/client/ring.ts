/**
 * Geometry for the chip's concentric quota rings.
 *
 * Pure arithmetic with no React and no DOM, so the dash values that draw a
 * 5-hour and a weekly arc can be tested on their own. The same geometry used
 * to draw a ring is what the stylesheet rotates into place; nothing here reads
 * a layout or a theme token.
 *
 * @module @local/opencode-go-quota/client/ring
 */

/** Clamp a percentage into `[0, 100]`; a non-finite value reads as zero. */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}

/** The `stroke-dasharray` / `stroke-dashoffset` pair for one arc. */
export interface RingArc {
  dashArray: string
  dashOffset: string
}

/**
 * Turn a consumed percentage into SVG stroke geometry.
 *
 * A nonzero percentage keeps at least 4.5% of the circumference painted, so a
 * 1% window still reads as an arc instead of disappearing next to a 0% one;
 * zero stays completely empty. Values are rounded to two decimals, which is
 * precise enough at the chip's 18px size and keeps the DOM attribute stable.
 *
 * @param percent - consumed percentage, clamped into `[0, 100]`.
 * @param radius - ring radius in SVG user units.
 * @returns the dash array and offset for the arc circle.
 */
export function ringArc(percent: number, radius: number): RingArc {
  const circumference = 2 * Math.PI * Math.max(0, radius)
  const clamped = clampPercent(percent)
  const painted =
    clamped === 0 ? 0 : Math.max(circumference * 0.045, (clamped / 100) * circumference)
  return {
    dashArray: circumference.toFixed(2),
    dashOffset: (circumference - painted).toFixed(2),
  }
}
