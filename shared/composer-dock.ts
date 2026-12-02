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
 * `[data-composer-dock]` is the Host's marker for that row, so the override can
 * be one rule. Wrapping keeps every reading intact and keeps the row inside the
 * column; on a viewport wide enough for one row it changes nothing. The smaller
 * row gap keeps the wrapped dock compact, and the shared 12px column gap is
 * left alone.
 *
 * The rule ships in every dock bundle rather than in one of them: each package
 * is installed on its own, and any of them can be the only chip present.
 */
export const COMPOSER_DOCK_WRAP_CSS = `
[data-composer-dock] {
  flex-wrap: wrap;
  row-gap: 4px;
}
`
