# Antigravity for DeepSeek Harness

Use Google's [Antigravity CLI](https://antigravity.google/docs/cli) (`agy`) from DeepSeek
Harness in two shapes:

| Surface | What it is | How the model reaches it |
|---|---|---|
| `antigravity` subagent tool | The official `agy acp` agent, driven over the Agent Client Protocol as a delegated child | `antigravity(description=…, prompt=…)` |
| `antigravity_chat` tool | One `agy` conversation you can keep talking to, turn after turn | `antigravity_chat(prompt=…, conversation_id=…)` |

Both consume the signed-in Google AI plan's Antigravity quota. Neither is an LLM route: the
session's own model stays whatever DSH is configured with.

## Install

```sh
agy --version                     # 1.5.27 or newer
agy acp --login                  # or sign in once with an interactive `agy`
dsh plugin add github:FlowingSPDG/dsh-flowing-plugins#antigravity
```

`agy` must be on the PATH of the process that launched DSH. Override the binary with the
`command` config of the `antigravity-acp` row when it lives elsewhere, or set
`DSH_ANTIGRAVITY_BIN` for the chat tool.

## Rows

```yaml
- id: antigravity-acp
  name: '@deepseek-ai/dsh-subagent-acp'
  config:
    providerName: antigravity
    command: agy
    args: [acp]
    permission: allow
- id: antigravity-subagent-tool
  name: '@deepseek-ai/dsh-tool-subagent'
  config:
    provider: antigravity
    toolName: antigravity
    maxDepth: provider-managed
- id: antigravity-chat
  name: '@local/antigravity'
```

## Quota

`agy` reports `usage` on every JSON run and the CLI shows the live balance in `/usage` and
`/credits`. Keep overages off so a spent baseline quota never turns into billed AI credits:
set **AI Credit Overages** to `Never`, or `useG1Credits: false` in
`~/.gemini/antigravity-cli/settings.json`.

## Model selection

`antigravity_chat` names a model per call (`model: gemini-4-neon-xhigh`), and
`config.model` fixes a default for the instance. The ACP subagent cannot: the
backend advertises `capabilities.agentOptions: false`, so turning on
`modelSelection` for the `antigravity` tool fails the mount with
`provider "antigravity" does not support child model selection`, and `agy acp`
accepts no `--model` flag of its own. The delegated child therefore runs on the
model the CLI itself has selected; pin it once, either with `/model` in the
terminal or in the settings file:

```json
{
  "model": "gemini-4-neon-xhigh"
}
```

`agy` validates settings keys strictly, so an unknown key is rejected outright
and a bad model id silently falls back — check the choice with `/model` after
writing it.

## Known limits

- The subagent backend executes each delegation once; ACP children accept no follow-up turn.
  Use `antigravity_chat` with a `conversation_id` when you need an ongoing dialogue.
- Headless runs have no interactive prompt, so a tool that would ask for confirmation is
  soft-denied unless `skipPermissions` (chat tool) or `--dangerously-skip-permissions` applies.
  Prefer explicit `permissions.allow` rules in the Antigravity CLI settings.
