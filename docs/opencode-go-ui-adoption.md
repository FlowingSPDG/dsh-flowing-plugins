# OpenCode Go UI reference notes

This note records which parts of
[`Duskriver/dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go)
inspired the composer UI in [`opencode-go-quota`](../opencode-go-quota), what was
adopted, and what was deliberately left out.

The reference is a full OpenCode Go provider with a settings console, a sidebar
workspace, multi-account failover, and a history dashboard. `opencode-go-quota`
is a single composer chip: it reads the same three allowance windows and the
free-model list, but it does not own the provider or any account. The useful
overlap is therefore the quota indicator, not the console.

## Reference revision

- `dsh-opencode-go` **0.5.1**, especially the UI work released in **0.5.0**
  (2026-11-24) and the compact popover / pill work released in **0.4.0** and
  **0.4.5**.
- Components: `src/client/UsagePill.tsx`, `src/client/UsagePill.module.css`,
  `src/client/presentation.ts`, `src/client/pages/*`.
- Screenshots: `docs/assets/dsh-desktop-overview.png` and
  `docs/assets/usage-pill-popover.png` in that repository.

## What changed there

The reference's changelog groups the UI work into a few releases. The parts that
matter to a quota chip are:

- **0.4.0** — compacted the composer popover from roughly 434px to 244px at two
  accounts: one line per window (`label · reset · percent`) plus a full-width
  bar, a merged bottom action row, minute-precision timestamps, and a sticky
  tab strip in Settings. It also introduced the Native / Classic theme split.
- **0.4.1 / 0.4.3** — moved the plugin to a sidebar console and gave the
  Settings nav row the same hand-drawn `go` mark as the sidebar entry.
- **0.4.5** — added the five input-pill styles (badge, concentric rings, level
  fill, dual mini-bars, minimal rings) and the independent border toggle, with
  live previews.
- **0.4.6 / 0.4.7** — put per-model prices and quota multipliers in the model
  list and the composer model menu, and added peak / off-peak badges.
- **0.5.0** — the large UX pass: monthly alert and bottleneck copy, three
  workload profiles, batch model edits with undo, account comparison, an
  interactive 7-day chart, appearance Bento previews and a 3×2 live sandbox,
  a diagnostics summary, keyboard/ARIA fixes, a contrast-safe `--go-track`, and
  a shared client cache for the usage read.
- **0.5.1** — only brand/icon and SOCKS5 fixes; no new UI model.

The parts this package can use are the reading hierarchy and the visual
vocabulary, not the console that hosts them.


1. **A quota indicator made of a status reading, not a sentence.** The default
   badge shows only the two live windows (`5h 24% · week 48%`) and promotes the
   monthly window to an alert suffix once it crosses 80%. The full three-window
   reading remains in the panel and the accessible label.
2. **A visual family instead of one fixed glyph.** Badge, concentric dual rings
   (outer 5h, inner week), level fill, dual mini-bars, and minimal rings share
   one information model, selectable from Settings with a border toggle.
3. **The rings as the smallest legible visualisation.** An 18px pair of arcs
   carries two percentages without a legend; a nonzero minimum arc keeps a 1%
   window visible beside a 0% one.
4. **A compact popover with a strong reading rhythm.** A 352px card, one
   metadata line per window (`label · reset … percent`) above a full-width bar,
   then a footer with the reading time and a manual refresh.
5. **Tone as a threshold contract.** Normal below 80%, warning from 80%, error
   at 100%; the same thresholds colour the reading, the bar, and the monthly
   alert. The panel distinguishes a failed refresh that still has a last reading
   (stale) from one that has none.
6. **A track that survives both themes.** Native light can paint a card with the
   same colour the old track token used, making a 1% fill look like a loose
   block. The reference derives the track from the primary text colour
   (`color-mix(... 18%, transparent)`) instead of the surface token.
7. **A non-modal popover that does not steal focus.** Opening moves focus into
   the card, Escape returns it to the trigger, a press on another control keeps
   that control's focus, and a viewport clamp prevents horizontal clipping.
8. **Details that keep the reading stable.** Tabular numerals, a fixed percent
   column, truncating account/model names, `prefers-reduced-motion`, and a
   forced-colors path.

## What this repository adopted

| Reference pattern | Change in `opencode-go-quota` |
|---|---|
| Concentric 5h/week arcs | The chip draws an 18px outer/inner ring pair from the live window percentages (`src/client/ring.ts`, `chip.tsx`). |
| Compact reading | The chip shows the two percentages (`N% / N%`) and lets the rings name their windows; the long three-window label moves to `aria-label` / `title`. |
| Monthly alert | A `· month N%` suffix appears only at 80% or above (or when the endpoint marks the month `rate-limited`), and the panel header repeats it. |
| Threshold tones | `toneOf` now shares `WARN_PERCENT` / `LIMIT_PERCENT` with the monthly alert; a `rate-limited` window is an error even at a low percentage; readings, bars, and arcs use the same tones. |
| Compact popover | The card is 352px, each window is one metadata line plus a 6px full-width bar, and the reading time / refresh action moved to a footer. |
| Manual refresh | The footer button forces both the usage and free-model reads, aborts the in-flight poll, and restarts the minute cadence (`usePolled` in `hooks.ts`). |
| Contrast-safe track | Every bar and ring track uses `color-mix(in srgb, text 18%, transparent)` with the old surface token as a fallback. |
| Focus and dismissal | Opening focuses the card, Escape restores the trigger, and pressing another control keeps its focus. |
| Motion and forced colors | Ring transitions respect `prefers-reduced-motion`; rings have a forced-colors fallback. |
| Reading stability | Tabular numerals and a fixed 40px percent column keep the three rows aligned as percentages grow. |

The visible chip therefore follows the reference's **concentric** style and its
**badge** information density at the same time: the rings carry the two live
windows, while the monthly window stays out of the dock row until it matters.

## Applied to the other plugins

The same principles were applied where each plugin had a matching surface:

| Plugin | Change |
|---|---|
| `ollama-quota` | The chip keeps only the remaining credit (the allowance moves to the 352px card and its title), stops shrinking in the dock, gets the opaque card, a reading-time / **Refresh** footer, the contrast-safe credit track, and the same focus / Escape handling. The Session read is prefetched, kept across re-opens, and its loading footprint is reserved so the card no longer grows after opening. |
| `ollama-quota` off-peak section | The old off-peak chip stopped shrinking, its 352px card is opaque with focus / Escape handling, and it stays open while the transcript scrolls. The reading now lives inside the merged `ollama-quota` card. |
| `model-favorites` | The picker renders on the opaque layer so the conversation cannot show through its rows; the existing search focus, Escape restore, and keyboard navigation were left as they were. |
| `provider-visibility` | Audited. Its labels and turn routes are non-interactive inline text with no card and no reading to refresh, so the only adopted piece is contrast: the route chips' 6%-white hairline became the 12% divider so the post-turn route stays visible on the chat surface. |

## What was not adopted

- **Settings console, sidebar entry, and multi-account UI.** These need a
  settings section, a sidebar slot, account storage, and a provider half that
  this package does not own. They are a separate product surface, not a quota
  chip change.
- **Classic / Native theme switch.** This package already inherits the Host's
  semantic tokens, so a second palette would add a second source of truth for no
  gain.
- **Per-model call estimates, peak/off-peak badges, and plan tiers.** These need
  the model catalog, subscription tier, and request-budget model that the
  reference's provider half maintains. The Session estimate already reports the
  published-price spend that this package can prove.
- **Account switching and quota previews.** This package has one credential
  reference; there is nothing to switch between.
- **The 3×2 appearance sandbox and Bento previews.** Useful for a Settings page
  with five styles, but this package has no Settings page. A style picker without
  a preview would be worse than one deliberate style.
- **The official workspace CSV dashboard.** It reads OpenCode Console's
  workspace history; the usage endpoint used here is a different source.

## Verification

- `ring.test.ts` covers clamping, the zero arc, the minimum visible cap, and a
  full circle.
- `describe.test.ts` covers the full label, the two live percentages, the
  monthly threshold, per-window tones, stale readings, and the unconfigured /
  failed states.
- The package's Host and browser halves are rebuilt into `dist/` and loaded by
  the workspace smoke test.
