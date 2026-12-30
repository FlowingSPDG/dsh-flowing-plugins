/**
 * Dock layout shared by the three composer chips.
 *
 * The Host renders `conversation.composer.dock` contributions into one
 * centered flex row (`InputBar.module.css`: `display: flex`, `gap: 12px`,
 * `justify-content: center`, `max-width: 100%`) that does not wrap. Each chip
 * sizes itself to its own reading (`flex: 0 0 auto`, `white-space: nowrap`), so
 * on a phone the five dock entries (the Host's two statistics pills plus these
 * chips) add up to more than the composer's column: the row spills past its
 * own width and the page gains a horizontal scrollbar.
 *
 * `[data-composer-dock]` is the Host's marker for that row, so the override is
 * scoped to it. Wrapping keeps every reading intact and keeps the row inside
 * the column; on a viewport wide enough for one row it changes nothing.
 *
 * Wrapping alone still leaves three lines on a phone. The Host's two
 * statistics pills carry long readings ("1ターン 151ステップ · 1108 tok/s" and
 * "29.9M tok · キャッシュヒット 99%"), and at the default 12px size each is
 * roughly 200px wide, so neither can share a line with the other; the second
 * pill also leaves no room for the Ollama chip, and the remaining chips drop
 * onto a third line. At phone and narrow-window widths the shared rule
 * therefore also tightens the dock's density: the Host pills' text and icons
 * shrink a little and the gaps and horizontal padding come in, while every
 * reading stays whole. The two statistics pills then pair on the first row
 * and the chips sit on the second. The Host's anchors are `display: contents`, so
 * `[data-composer-stat]` is matched anywhere inside the dock, and the Host's
 * ContextMeter stays the one plain `span > button` inside it.
 *
 * The rule ships in every dock bundle rather than in one of them: each package
 * is installed on its own, and any of them can be the only chip present.
 */
export const COMPOSER_DOCK_WRAP_CSS = `
[data-composer-dock] {
  flex-wrap: wrap;
  row-gap: 4px;
}
@media (max-width: 600px) {
  [data-composer-dock] {
    column-gap: 4px;
    row-gap: 2px;
  }
  /* Host statistics pills: keep both readings whole, at a phone-sized density. */
  [data-composer-dock] [data-composer-stat] {
    font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 3.5px);
  }
  [data-composer-dock] [data-composer-stat] > * {
    gap: 2px;
    padding: 1px 3px;
  }
  [data-composer-dock] [data-composer-stat] svg {
    width: 11px;
    height: 11px;
  }
  /* The Host's context meter is the only plain span wrapping a button here. */
  [data-composer-dock] span:not([data-composer-stat]) > button {
    gap: 2px;
    padding: 1px 3px;
    font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 3.5px);
  }
  [data-composer-dock] span:not([data-composer-stat]) > button > svg {
    width: 11px;
    height: 11px;
  }
  /* Local quota chips; whichever of their bundles is installed ships this rule. */
  [data-composer-dock] .oq-chip,
  [data-composer-dock] .nq-chip,
  [data-composer-dock] .ogq-chip {
    gap: 3px;
    padding: 2px 4px;
  }
}
`
