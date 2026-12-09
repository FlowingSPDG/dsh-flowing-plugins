# Antigravity for DeepSeek Harness

Drive Google's [Antigravity CLI](https://antigravity.google/docs/cli) (`agy`) from DeepSeek
Harness: one tool, `antigravity`, that hands a task to a real Antigravity agent and
returns its answer.

```yaml
antigravity(prompt: "Port the auth middleware to the new client", model: "gemini-4-neon", effort: "xhigh")
antigravity(prompt: "Now add the tests", session_id: "6f0cf914-…", model: "gemini-4-carbon", effort: "medium")
```

`model` and `effort` apply to that call; `session_id` continues the same conversation
on a later call, even after the CLI process is gone.

## Why a custom client and not the ACP subagent backend

The Harness ships `@deepseek-ai/dsh-subagent-acp`, but it declares
`capabilities.agentOptions: false`, so `tool-subagent` refuses `modelSelection`
(`provider "antigravity" does not support child model selection`), and a
delegation is one-shot. The live server is richer than that backend uses:

| ACP surface | Observed on agy 1.5.27 | Used here |
|---|---|---|
| `session/new` | returns `sessionId`, `configOptions`, `models.availableModels` | ✅ |
| `session/set_config_option` | switches `model` and `thought_level`; bad value → `-32602` | ✅ per call |
| `session/request_permission` | arrives with a **string** id; options `allow`/`deny` | ✅ auto-answered |
| `session/resume` | restores context without replaying history | ✅ `session_id` |
| `session/cancel`, `session/close` | notification; close also stops background work | ✅ on abort / dispose |
| `session/update` | `agent_message_chunk`, `tool_call(_update)`, `usage_update`, … | ✅ answer, tool list, tokens |

Measured effect of the selectors on one prompt (`4819 * 733`): `low` spent 1,020
thinking tokens, `xhigh` spent 3,211 — the setting is real, not cosmetic.

Turns run 6–12 s on a warm session. A cold `session/new` can take longer while
`agy` refreshes its token; the tool caps that step at 90 s and then says so
instead of hanging.

## Install

```sh
agy --version            # 1.5.27 tested
agy acp --login          # once; `agy` interactive sign-in is equivalent
dsh plugin --profile web add github:FlowingSPDG/dsh-flowing-plugins/antigravity
```

The tool resolves `%LOCALAPPDATA%\agy\bin\agy.exe` on Windows and falls back to
`agy` on PATH; override with `DSH_ANTIGRAVITY_BIN` or the `command` config.

## Rows and config

```yaml
- id: antigravity
  name: '@local/antigravity'
  config:
    permission: allow     # allow | reject — how tool requests are answered
    timeoutMs: 900000     # per ACP request
    # command: C:\Users\me\AppData\Local\agy\bin\agy.exe
    # model: gemini-4-neon
    # effort: xhigh
```

`permission: allow` approves whatever Antigravity asks for. For tighter control,
leave it at `reject` and grant specific commands in
`~/.gemini/antigravity-cli/settings.json` under `permissions.allow`
(`"command(git)"`, `"write_file(src/)"`). Antigravity's own sandbox flag is a
startup option, not a session mode, so this tool does not toggle it.

## Quota

Every call spends the signed-in Google AI plan's Antigravity quota; `effort:
xhigh` spends it fastest. Watch `/usage` and `/credits` in the CLI. The account
setting **AI Credit Overages → Never** is the only reliable stop: `agy` rewrites
`settings.json` and drops `useG1Credits` in 1.5.27.

## When it says it cannot open a session

`agy acp` keeps its own sign-in, separate from the CLI's. If a call fails with
`agy did not answer session/new` or the CLI log says *not logged into
Antigravity*, run `agy acp --login` once (browser flow) and retry.

Concurrent `agy` processes can race the OAuth refresh: a burst of parallel
delegations occasionally invalidates the cached token for every process. Run
them one at a time, or re-login afterwards.

## Known limits

- One turn per call. `session_id` continues the conversation, but the process is
  closed at the end of each call, so a long-running Antigravity background task
  does not survive between turns.
- The answer is plain text plus a tool list. Antigravity's internal reasoning and
  tool output stay inside its own session; use `session_id` follow-ups to ask
  about them.
- `model`/`effort` are applied through the session's own config options, so a
  model the account cannot use is rejected by `agy` with its own message.
