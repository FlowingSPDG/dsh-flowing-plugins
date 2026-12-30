# dsh-flowing-plugins

Five small [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) Web UI
plugins for the composer. Each is a self-contained bundle — a Host half, a
browser half, Plugin Manager metadata, an icon — written in TypeScript with its
built bundles committed, so installing one runs no build and pulls no runtime
dependency.

Two further packages are host-side adapters, not composer chips:
[`antigravity/`](antigravity) brings Google's Antigravity CLI (`agy`) into the
Harness over the Agent Client Protocol, as a live conversation per working
directory, exposed both as the `antigravity` tool (model and thinking level per
call) and as a registered subagent provider behind the stock `antigravity_agent`
tool. [`irodori-tts/`](irodori-tts) registers a local Irodori-TTS provider for
the read-aloud service; its Python service is an external dependency. Neither
has a browser half.

| Package | What it adds |
|---|---|
| [`provider-visibility/`](provider-visibility) | `Provider · Model` in the composer's model selector, and the provider/model that served each finished turn. Fireworks account prefixes are removed from displayed model names. |
| [`model-favorites/`](model-favorites) | A ★ chip beside the model selector: star models and providers, search, and pick from favorites. |
| [`ollama-quota/`](ollama-quota) | Ollama Cloud credit left, whether billing is currently peak or off-peak with the time left, and this Session's estimated Ollama spend. |
| [`fireworks-nexus-quota/`](fireworks-nexus-quota) | Fireworks Nexus plan usage (monthly and 5-hour), this month's actual spend and savings, and this Session's estimated Fireworks spend. |
| [`opencode-go-quota/`](opencode-go-quota) | OpenCode Go usage (5-hour / weekly / monthly), this Session's spend, and a free-model watch. |
| [`antigravity/`](antigravity) | `antigravity` and `antigravity_agent`: hand a task to `agy`, name the model and thinking level per call, continue the live conversation, or delegate through the subagent seam. |
| [`irodori-tts/`](irodori-tts) | A local Irodori-TTS provider for the read-aloud service; needs the external Python service. |

The three quota chips sit in `conversation.composer.dock` and open a card above
themselves. Ollama's balance and off-peak readings share one chip, so its card
carries both. `provider-visibility` labels shipped seats in place;
`model-favorites` takes `conversation.input.activity`, right after the model
selector. Copy is Japanese and English.

The Host lays the dock out as one centered row that never wraps, and each chip
keeps its reading whole, so on a phone the five dock entries are wider than the
composer and the page scrolls sideways. Every dock bundle therefore carries one
shared rule ([`shared/composer-dock.ts`](shared/composer-dock.ts)) that lets the
row wrap: readings stay intact, the page keeps its width, and a viewport wide
enough for one row is unchanged. At 600px and below that rule also tightens the
dock's density — the Host's two statistics pills get a smaller font, icon, and
padding, and the local chips get smaller gaps and padding — so the long
statistics readings pair on the first row and the chips sit on the second
instead of wrapping onto a third line. No reading is cut off.

## Install

Install **one package directory** — the repository root is only the workspace
that builds them, so it declares no bundle of its own.

### Web UI, local checkout

**Plugins** → **Add plugin** (the arrow beside it) → **Install a third-party
plugin**, then paste an absolute package path:

```
D:\eiviz\dsh-flowing-plugins\ollama-quota
```

Press **Install**, **Enable now**, then reload the open page once.

### GitHub, UI or CLI

```sh
dsh plugin --profile web add github:FlowingSPDG/dsh-flowing-plugins/ollama-quota
```

or paste `github:FlowingSPDG/dsh-flowing-plugins/ollama-quota` into the same
dialog. The CLI only adds the dependency, so switch the bundle on under
**Plugins** afterwards; the dialog's **Enable now** does that for you. All seven:

```sh
for p in provider-visibility model-favorites ollama-quota fireworks-nexus-quota opencode-go-quota antigravity irodori-tts; do
  dsh plugin --profile web add "github:FlowingSPDG/dsh-flowing-plugins/$p"
done
```

`antigravity` needs the CLI itself: install it from
[antigravity.google](https://antigravity.google/docs/getting-started/), run
`agy acp --login` once, and keep `agy` on the PATH of the process that launches
DSH. It depends on no Harness package beyond the tool registry, so a DSH upgrade
cannot strand it on a pinned subagent backend.

Remove one with `dsh plugin --profile web remove @local/ollama-quota`. A local
directory installs as a `link:`, so rebuilding updates it without reinstalling.

## Compatibility

`src/` compiles against the DSH release pinned in the workspace's
`devDependencies` — 0.3.0-rc.2 — and the committed bundles are the ones
`pnpm smoke` loads and a Host of that version runs. The packages declare no
`engines.dsh`, so DSH installs them on any release; after a DSH upgrade, run
`pnpm install && pnpm check` to confirm the pins still match before reinstalling.

## Build

```sh
pnpm install
pnpm build      # regenerate every package's dist/
pnpm typecheck  # tsc over every package
pnpm test       # node --test over the pure helpers
pnpm smoke      # load every built bundle the way the page does
```

Edit `src/`; `dist/` is committed to keep `dsh plugin add` build-free. A rebuilt
bundle reaches the open page through DSH's rebuild watch; a newly added package
still needs the one page reload.

## `provider-visibility`

`Provider · Model` in the model trigger, the menu's current value and each
option (provider quieter, truncating first), plus quiet `provider/model` chips
under each finished turn, read from its token-usage attribution. The turn chip
keeps a visible 1px boundary so the route still reads on the chat surface. No
controls, no configuration.

Displayed model names drop the Fireworks account prefix — for example
`accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast` shows as
`deepseek-v4p1-flash-1214-ultrafast` — while the model id sent to the provider
stays unchanged. The same shortening applies to the favorites panel and its
quick-add label. Native surfaces that do not read the catalog name, such as the
`/model` popup and the turn-usage panel, still show the raw model id.

## `model-favorites`

A ★ chip opens an opaque panel of favorites (or the whole catalog under
**All**) with search, a star per row and per provider, keyboard navigation, and
a one-click star for the model in use. Picking a row switches the Session model
through the native `session.selectModel` path; the native menu itself is left
alone.

Favorites live in `$DSH_HOME/storages/model-favorites/state.json` (or
`~/.dsh/...`), served over `GET`/`POST /model-favorites/state`, shared per
profile and not live-synced. Writes are serialized and atomic; a corrupt
document is moved aside and answered with 500 rather than replaced by an empty
one.

## `ollama-quota`

Remaining credit and the current Ollama Cloud billing side share one chip:
`$50.29 · オフピーク` on a phone, with the time left appended on a dock wide
enough for it. The open 352px card keeps the allowance, credit bar, period,
reading time, a **Refresh** action, an off-peak section (current side, peak
window, next change and its local time), and this Session's Ollama-only
requests, tokens, models and estimated USD. The Session block is prefetched and
its loading footprint reserved, so the card opens at its final size instead of
growing after the first frame. A failed refresh keeps the last reading and
marks it stale; an unconfigured key shows `Ollama 未設定` / `Ollama not set up`.

Peak is weekdays 12:00–18:00 UTC; everything else, weekends included, is
off-peak. The clock reads the browser's UTC wall clock, so it needs no network
or configuration. If Ollama Cloud changes the schedule, update
`PEAK_START_MINUTES` / `PEAK_END_MINUTES` in
[`ollama-quota/src/peak.ts`](ollama-quota/src/peak.ts).

> `ollama-offpeak` was folded into this package in 1.3.0. Remove the old
> `ollama-offpeak` plugin if it is still installed; its separate chip is gone.

The key never reaches the browser: the Host resolves it per call and serves
`GET api/ollama-quota/balance` and `session?sessionId=…` below the authenticated
`/api` carrier, with a 60-second cache floor and a `?force` cooldown for the
10 requests/minute limit.

```yaml
- id: ollama-quota
  config:
    apiKeyEnv: OLLAMA_CLOUD_API_KEY   # credential reference
    provider: ollama-cloud
    # also: baseUrl, refreshSeconds (60+), prices (USD / million tokens)
```

The built-in table mirrors `https://ollama.com/pricing`, peak/off-peak rows
included; override a row in your profile. Set the key through the credential
store or `OLLAMA_CLOUD_API_KEY` in the launching environment.

## `fireworks-nexus-quota`

One chip for [Fireworks Nexus](https://nexus.fireworks.ai/): the remaining
monthly and 5-hour plan percentages, and a card that adds the active plan, both
reset times, the billing period, the current plan period's actual spend and
estimated savings, the cache-hit rate, the token split, and this Session's
estimated Fireworks spend. Fireworks prices a mode in the model id (`-spot`, `-flex`,
`-ultrafast`) rather than by time of day, so there is no off-peak chip; the
5-hour window in this card is the analogous reset clock.

```yaml
- id: fireworks-nexus-quota
  config:
    apiKeyEnv: FIREWORKS_API_KEY
    apiBase: https://api.fireworks.ai
    refreshSeconds: 60
    provider: fireworks-nexus
    # accountId: flowingspdg   # optional; discovered from the key when empty
    # userId: flowingspdg      # optional; matched to the account when empty
```

The key never reaches the browser. The Host reads the same private gateway
surface the Nexus dashboard and desktop app use — `nexusPlans`,
`nexusPlanUsage`, and `usageSavings:query` under
`/v1/accounts/{account}` — behind a 60-second cache, with a forced refresh
cooldown. Those endpoints are not part of the documented public API, so a
Fireworks change can break the chip; a failed read keeps the last good
reading and marks it stale. When the account has several users, set `accountId`
and `userId` to the member the key belongs to.

The Session block is a local estimate from the Session log and the published
list prices in [`fireworks-nexus-quota/src/prices.ts`](fireworks-nexus-quota/src/prices.ts).
`auto` routes server-side, so its served model is unknown to the client and its
tokens stay unpriced; the same is true for model ids not in the table. Override
or extend the table with `prices` in the profile.

## `opencode-go-quota`

One chip for [OpenCode Go](https://opencode.ai/docs/console/go/):

- **Usage** — concentric 5-hour / weekly rings plus `34% / 4%` from
  `GET …/zen/go/v1/usage`; the monthly window joins the reading only from 80%,
  and the card keeps one reset time and one full-width bar per window.
- **Session spend** — this Session's Go-only requests, tokens, models and
  estimated USD, with the published time multipliers and long-context tiers;
  free models are tagged `無料` / `free`.
- **Free-model watch** — the public model list polled every 10 minutes counts
  limited-time free models in the card, badges only a watched model that is
  free right now or new arrivals (`+N`) on the chip, and tracks `watchModels`
  (default `glm-5.3-flash`) in a recent-changes list.

```yaml
- id: opencode-go-quota
  config:
    apiKeyEnv: OPENCODE_GO_API_KEY
    provider: opencode-go
    watchModels: [glm-5.3-flash]
    # also: baseUrl, refreshSeconds (60+), freeRefreshSeconds (300+), prices
```

The card opens at 352px with the reading time and a **Refresh** action in its
footer; a failed read keeps the last figures and marks them stale. The chip's
arcs, bars, and readings share the 80% / 100% tone thresholds (a gateway
`rate-limited` window reads as an error even below 100%), and every track
mixes 18% of the primary text colour into the surface so a 1% fill stays visible
in the light theme. The composer vocabulary — concentric rings, the compact
two-window reading, the monthly alert, and the footer — follows the UI work in
[`Duskriver/dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go); see
[the adoption notes](docs/opencode-go-ui-adoption.md) for what was taken and what
would need a settings surface instead.

The key stays in the Host; three exact routes sit below `/api`: `usage`,
`session?sessionId=…`, `free?ack=1`. The allowance has no peak schedule — only
a few models' token prices carry time multipliers. The prepaid Zen balance has
no API-key endpoint, so this reports allowance consumption rather than guessing.

## `irodori-tts`

A Host-only provider for the read-aloud service. It registers the `irodori`
voice `matsuri` and streams 48 kHz signed 16-bit little-endian mono PCM from a
local Irodori-TTS HTTP service (`/health`, `/synthesize`). The Python service is
not included in this package; it remains an external dependency.

```yaml
- id: irodori-tts
  config:
    endpoint: http://127.0.0.1:8117
    workingDirectory: 'E:\AI\Irodori-TTS'
    python: 'E:\AI\Irodori-TTS\.venv\Scripts\python.exe'
    serverScript: 'E:\AI\Irodori-TTS\tts_server.py'
    startupSeconds: 180
```

With all three Python paths set, a read-aloud request starts the service when
it is not running and waits up to `startupSeconds` for `/health`. The paths are
empty in the published bundle, so an already-running service still works and
the plugin never spawns anything by accident. The bundle deliberately does not
override `text-to-speech.defaultProvider`; make it the default in your profile:

```yaml
- id: text-to-speech
  config:
    defaultProvider: irodori
```

If the service is unavailable and auto-start is not configured, read-aloud
reports `service-unavailable` rather than falling back to another provider.

## Package layout

```text
<package>/
  package.json         exports, files, dsh.bundle, dsh.client
  cordis.patch.yml     the Loader row(s) the bundle inserts
  src/index.ts         Host half (apply(ctx, config))
  src/client.tsx       browser half (slots, locale, styles)
  src/*.test.ts        node --test cases over the pure helpers
  dist/index.js        built Host half, committed
  dist/client.js       built browser bundle in the __ModuleLoader__.load form, committed
  locale/{en,ja}.json  Plugin Manager metadata
  icon.svg             Plugin Manager artwork
```

`shared/composer-dock.ts` holds the one dock-wide rule (see above); each client
entry imports it, so the built bundle still ships it inline.

The browser halves use the host's `--dsw-alias-*` theme tokens only and remove
every resource they add when the plugin unloads.

Host-only packages (`antigravity`, `irodori-tts`) omit `src/client.tsx` and
`dist/client.js`.

## License

MIT — see [LICENSE](LICENSE).
