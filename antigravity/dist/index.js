import { spawn } from "node:child_process";
import { defineTool } from "@deepseek-ai/dsh-tools";
// antigravity/src/agy.ts
/**
* Build the argv for one non-interactive turn.
*
* @param input - the turn to run.
* @returns arguments for the `agy` executable.
*/
function buildArgs(input) {
	const args = [
		"-p",
		input.prompt,
		"--output-format",
		"json"
	];
	if (input.model !== void 0 && input.model !== "") args.push("--model", input.model);
	if (input.effort !== void 0 && input.effort !== "") args.push("--effort", input.effort);
	if (input.conversationId !== void 0 && input.conversationId !== "") args.push("--conversation", input.conversationId);
	if (input.mode !== void 0 && input.mode !== "") args.push("--mode", input.mode);
	if (input.skipPermissions === true) args.push("--dangerously-skip-permissions");
	return args;
}
/**
* Read the last JSON message on stdout.
*
* `agy` prints one JSON document per turn, but keeps the door open for a
* preceding banner by scanning from the end for the last parseable line.
*
* @param stdout - complete standard output of the process.
* @returns the parsed message.
* @throws when no line carries a `response` string.
*/
function parseMessage(stdout) {
	const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.startsWith("{"));
	for (let index = lines.length - 1; index >= 0; index -= 1) {
		const line = lines[index] ?? "";
		try {
			const parsed = JSON.parse(line);
			if (typeof parsed.response === "string") return {
				conversation_id: typeof parsed.conversation_id === "string" ? parsed.conversation_id : "",
				status: typeof parsed.status === "string" ? parsed.status : "UNKNOWN",
				response: parsed.response,
				usage: parsed.usage
			};
		} catch {}
	}
	throw new Error("agy produced no JSON message on stdout");
}
// antigravity/src/index.ts
/**
* Host half of Antigravity for DeepSeek Harness.
*
* Registers `antigravity_chat`, one `agy` conversation the model can keep
* talking to by passing the returned conversation id back. The companion
* `antigravity` subagent tool and the ACP provider row come from the bundle
* patch, which mounts `@deepseek-ai/dsh-subagent-acp`; this host half owns only
* the tool DSH cannot express as a subagent backend, because the ACP child is
* one-shot by contract.
*
* @module @local/antigravity
*/
/** Stable Cordis plugin name. */
const name = "@local/antigravity";
/** The chat tool needs the tool registry only. */
const inject = ["tools"];
/**
* Run one `agy` process to completion.
*
* @param command - executable to spawn.
* @param args - argv for that executable.
* @param cwd - working directory, when the caller pinned one.
* @param timeoutMs - wall clock ceiling; the process is killed when it expires.
* @param signal - caller cancellation.
* @returns streams and exit status.
*/
function runAgy(command, args, cwd, timeoutMs, signal) {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			...cwd === void 0 ? {} : { cwd },
			windowsHide: true,
			stdio: [
				"ignore",
				"pipe",
				"pipe"
			]
		});
		let stdout = "";
		let stderr = "";
		let settled = false;
		const finish = (settle) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			signal.removeEventListener("abort", onAbort);
			settle();
		};
		const onAbort = () => {
			child.kill();
			finish(() => reject(/* @__PURE__ */ new Error("antigravity_chat was cancelled")));
		};
		const timer = setTimeout(() => {
			child.kill();
			finish(() => reject(/* @__PURE__ */ new Error(`agy did not finish within ${timeoutMs} ms`)));
		}, timeoutMs);
		if (signal.aborted) {
			onAbort();
			return;
		}
		signal.addEventListener("abort", onAbort, { once: true });
		child.stdout?.setEncoding("utf8");
		child.stdout?.on("data", (chunk) => {
			stdout += chunk;
		});
		child.stderr?.setEncoding("utf8");
		child.stderr?.on("data", (chunk) => {
			stderr += chunk;
		});
		child.on("error", (error) => {
			finish(() => reject(error));
		});
		child.on("close", (code) => {
			finish(() => resolve({
				stdout,
				stderr,
				code
			}));
		});
	});
}
/**
* Mount the chat tool.
*
* @param ctx - the plugin context.
* @param config - deployment defaults.
*/
function apply(ctx, config = {}) {
	const command = config.command ?? process.env["DSH_ANTIGRAVITY_BIN"] ?? "agy";
	const timeoutMs = config.timeoutMs ?? 12e5;
	ctx.tools.register(defineTool({
		name: "antigravity_chat",
		description: "Talk to Google Antigravity (agy) and keep the dialogue going. Each call runs one turn of a real Antigravity CLI conversation; pass the returned conversation_id to continue that same conversation, so follow-up questions keep the earlier context. Use it when the work needs Antigravity's own agent, its Gemini 4/Claude models, or its Google AI plan quota. It is not a chat route for this session: your own model, tools, and workspace stay unchanged.",
		parameters: {
			prompt: {
				type: "string",
				required: true,
				description: "The turn to send."
			},
			conversation_id: {
				type: "string",
				description: "Conversation to continue, from an earlier call. Omit to start a new one."
			},
			model: {
				type: "string",
				description: "Model id from `agy models`, for example gemini-4-neon-xhigh."
			},
			effort: {
				type: "string",
				enum: [
					"none",
					"low",
					"medium",
					"high",
					"xhigh",
					"max"
				],
				description: "Thinking level for this turn, when the model supports it."
			},
			mode: {
				type: "string",
				enum: [
					"accept-edits",
					"auto",
					"plan"
				],
				description: "Execution mode for this turn: edit, act, or plan only."
			},
			cwd: {
				type: "string",
				description: "Absolute directory Antigravity works in."
			},
			skip_permissions: {
				type: "boolean",
				description: "Approve every Antigravity tool request without prompting. Use sparingly."
			}
		},
		output: {
			schema: {
				type: "object",
				additionalProperties: false,
				properties: {
					response: {
						type: "string",
						required: true,
						description: "The assistant turn."
					},
					conversation_id: {
						type: "string",
						required: true,
						description: "Conversation to pass back on the next call."
					},
					status: {
						type: "string",
						required: true,
						description: "Terminal status reported by agy."
					}
				}
			},
			render: (_args, value) => [{
				type: "text",
				text: value.response
			}]
		},
		async execute(args, exec) {
			const model = args.model ?? config.model;
			const mode = args.mode ?? config.mode;
			const skipPermissions = args.skip_permissions === true || config.skipPermissions === true;
			const argv = buildArgs({
				prompt: args.prompt,
				...model === void 0 ? {} : { model },
				...mode === void 0 ? {} : { mode },
				...args.effort === void 0 ? {} : { effort: args.effort },
				...args.conversation_id === void 0 ? {} : { conversationId: args.conversation_id },
				...skipPermissions ? { skipPermissions } : {}
			});
			const outcome = await runAgy(command, argv, args.cwd, timeoutMs, exec.signal);
			if (outcome.code !== 0) {
				const detail = outcome.stderr.trim().slice(0, 2e3) || outcome.stdout.trim().slice(0, 2e3);
				throw new Error(`agy exited with code ${String(outcome.code)}: ${detail}`);
			}
			return parseMessage(outcome.stdout);
		}
	}));
}
export { apply, inject, name };

//# sourceMappingURL=index.js.map