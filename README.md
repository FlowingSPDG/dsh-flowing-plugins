# dsh-flowing-plugins

Five small [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) Web UI
plugins for the composer. Each is a self-contained bundle — a Host half, a
browser half, Plugin Manager metadata, an icon — written in TypeScript with its
built bundles committed, so installing one runs no build and pulls no runtime
dependency.

A sixth package, [`antigravity/`](antigravity), is not a composer chip: it brings
Google's Antigravity CLI (`agy`) into the Harness over the Agent Client Protocol,
as a live conversation per working directory, exposed both as the `antigravity`
tool (model and thinking level per call) and as a registered subagent provider
behind the stock `antigravity_agent` tool. It has no browser half.

| Package | What it adds |
|---|---|
| [`provider-visibility/`](provider-visibility) | `Provider · Model` in the composer's model selector, and the provider/model that served each finished turn. Fireworks account prefixes are removed from displayed model names. |
| [`model-favorites/`](model-favorites) | A ★ chip beside the model selector: star models and providers, search, and pick from favorites. |
| [`ollama-quota/`](ollama-quota) | Ollama Cloud credit left, and this Session's estimated Ollama spend. |
| [`ollama-offpeak/`](ollama-offpeak) | Whether Ollama Cloud bills at the peak or off-peak rate right now, and the time left. |
| [`opencode-go-quota/`](opencode-go-quota) | OpenCode Go usage (5-hour / weekly / monthly), this Session's spend, and a free-model watch. |
| [`antigravity/`](antigravity) | `antigravity` and `antigravity_agent`: hand a task to `agy`, name the model and thinking level per call, continue the live conversation, or delegate through the subagent seam. |

The three quota chips sit in `conversation.composer.dock` and open a card above
themselves; `provider-visibility` labels shipped seats in place;
`model-favorites` takes `conversation.input.activity`, right after the model
selector. Copy is Japanese and English.

The Host lays the dock out as one centered row that never wraps, and each chip
keeps its reading whole, so on a phone the five dock entries are wider than the
composer and the page scrolls sideways. Every dock bundle therefore carries one
shared rule ([`shared/composer-dock.ts`](shared/composer-dock.ts)) that lets the
row wrap: readings stay intact, the page keeps its width, and a viewport wide
enough for one row is unchanged.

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
**Plugins** afterwards; the dialog's **Enable now** does that for you. All five:

```sh
for p in provider-visibility model-favorites ollama-quota ollama-offpeak opencode-go-quota antigravity; do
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

Remaining credit (`$50.29`); the chip keeps that one number so a crowded dock
cannot clip it, and the open 352px card adds the allowance, credit bar, period,
reading time, a **Refresh** action, and this Session's Ollama-only requests,
tokens, models and estimated USD. The Session block is prefetched and its
loading footprint reserved, so the card opens at its final size instead of
growing after the first frame. A failed refresh keeps the last reading and
marks it stale; an unconfigured key shows `Ollama 未設定` / `Ollama not set up`.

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

## `ollama-offpeak`

The current side and the time left — `ピーク · 1時間23分` / `Peak · 1h23m` — with
the window, the next change and that change in local time in a 352px card that
keeps its place while the transcript scrolls. Peak is weekdays 12:00–18:00 UTC;
everything else, weekends included, is off-peak. No network, no configuration.

> If Ollama Cloud changes the schedule, update `PEAK_START_MINUTES` /
> `PEAK_END_MINUTES` in [`ollama-offpeak/src/peak.ts`](ollama-offpeak/src/peak.ts).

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

## License

MIT — see [LICENSE](LICENSE).
