import { existsSync } from "node:fs";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { spawn } from "node:child_process";
// antigravity/src/acp.ts
/**
* A minimal Agent Client Protocol client for `agy acp`.
*
* The stock Harness ACP backend drives `agy` as a one-shot child and declares
* `agentOptions: false`, so it cannot name a model. The live server is richer
* than that: `session/new` returns the model catalog, `session/set_config_option`
* switches model and thinking level per session (an invalid value comes back as
* `-32602`), `session/request_permission` asks the client before a tool runs,
* `session/load` resumes a stored conversation in a fresh process, and every
* turn streams `session/update` notifications. This module owns only that wire
* work; it holds no Harness imports so the tool and the tests can share it.
*
* @module @local/antigravity/acp
*/
/** Anything the caller must surface as one failure. */
var AcpError = class extends Error {
	/** Which step failed: spawn, request, session/new, session/resume, … */
	stage;
	/** JSON-RPC code, when the server sent one. */
	code;
	constructor(message, stage, code) {
		super(message);
		this.name = "AcpError";
		this.stage = stage;
		this.code = code;
	}
};
/** One live `agy acp` process bound to one ACP session. */
var AcpClient = class AcpClient {
	#child;
	#pending = /* @__PURE__ */ new Map();
	#nextId = 1;
	#buffer = "";
	#permission;
	#requestTimeoutMs;
	#openTimeoutMs;
	#closed = false;
	#sessionId = "";
	#configOptions = [];
	#models = [];
	#canResume = false;
	constructor(child, options) {
		this.#child = child;
		this.#permission = options.permission ?? "allow";
		this.#requestTimeoutMs = options.requestTimeoutMs ?? 12e4;
		this.#openTimeoutMs = options.openTimeoutMs ?? 6e4;
		child.stdout.setEncoding("utf8");
		child.stdout.on("data", (chunk) => {
			this.#onData(chunk);
		});
		child.stderr.setEncoding("utf8");
		child.on("exit", () => {
			this.#closed = true;
		});
	}
	/** The ACP session id, also the key for `session/load`. */
	get sessionId() {
		return this.#sessionId;
	}
	/** Whether the server process has ended. */
	get closed() {
		return this.#closed;
	}
	/** The configuration the session currently offers. */
	get configOptions() {
		return this.#configOptions;
	}
	/** The model catalog this session advertises. */
	get models() {
		return this.#models;
	}
	/**
	* Change how later permission requests are answered.
	*
	* @param policy - approve or decline Antigravity tool requests.
	*/
	setPermission(policy) {
		this.#permission = policy;
	}
	/**
	* Spawn the server, initialize it, and open or resume a session.
	*
	* @param options - executable, directory, permission policy, and timeouts.
	* @param resume - session id to load instead of creating a new session.
	* @returns the connected client.
	*/
	static async open(options, resume) {
		const child = spawn(options.command, ["acp"], {
			cwd: options.cwd,
			env: {
				...process.env,
				...options.env
			},
			windowsHide: true,
			stdio: [
				"pipe",
				"pipe",
				"pipe"
			]
		});
		const client = new AcpClient(child, options);
		try {
			client.#canResume = (await client.#call("initialize", {
				protocolVersion: 1,
				clientCapabilities: {}
			}, client.#openTimeoutMs)).agentCapabilities?.sessionCapabilities?.["resume"] !== void 0;
			const reopen = resume !== void 0 && resume !== "";
			const opened = !reopen ? await client.#call("session/new", {
				cwd: options.cwd,
				mcpServers: []
			}, client.#openTimeoutMs) : client.#canResume ? await client.#call("session/resume", {
				sessionId: resume,
				cwd: options.cwd,
				mcpServers: []
			}, client.#openTimeoutMs) : await client.#call("session/load", {
				sessionId: resume,
				cwd: options.cwd,
				mcpServers: []
			}, client.#openTimeoutMs);
			client.#absorb(opened);
			if (client.#sessionId === "") throw new AcpError("agy opened no session", reopen ? "session/resume" : "session/new");
			return client;
		} catch (error) {
			client.#closed = true;
			child.kill();
			throw error;
		}
	}
	/**
	* Switch one offered configuration value, such as the model or thinking level.
	*
	* @param configId - `id` from {@link configOptions}.
	* @param value - one of that option's values.
	*/
	async setOption(configId, value) {
		const result = await this.#call("session/set_config_option", {
			sessionId: this.#sessionId,
			configId,
			value
		});
		this.#absorb(result);
	}
	/**
	* Run one turn and collect its streamed answer.
	*
	* @param text - the user turn.
	* @param onChunk - optional incremental text callback.
	* @returns the terminal turn.
	*/
	async prompt(text, onChunk) {
		let answer = "";
		const tools = /* @__PURE__ */ new Map();
		const previous = this.#updateListener;
		this.#updateListener = (update) => {
			const kind = update["sessionUpdate"];
			if (kind === "agent_message_chunk") {
				const content = update["content"];
				const chunk = typeof content?.text === "string" ? content.text : "";
				if (chunk !== "") {
					answer += chunk;
					onChunk?.(chunk);
				}
			} else if (kind === "tool_call" || kind === "tool_call_update") {
				const id = String(update["toolCallId"] ?? "");
				if (id !== "") tools.set(id, {
					toolCallId: id,
					name: String(update["name"] ?? tools.get(id)?.name ?? "tool"),
					title: typeof update["title"] === "string" ? update["title"] : tools.get(id)?.title,
					status: typeof update["status"] === "string" ? update["status"] : tools.get(id)?.status
				});
			} else if (kind === "config_option_update") this.#absorb({ configOptions: update["configOptions"] });
		};
		try {
			const result = await this.#call("session/prompt", {
				sessionId: this.#sessionId,
				prompt: [{
					type: "text",
					text
				}]
			});
			return {
				text: answer,
				stopReason: typeof result.stopReason === "string" ? result.stopReason : "unknown",
				usage: result.usage,
				tools: [...tools.values()]
			};
		} finally {
			this.#updateListener = previous;
		}
	}
	/** Ask the agent to stop the running turn. */
	async cancel() {
		if (this.#closed) return;
		this.#write({
			jsonrpc: "2.0",
			method: "session/cancel",
			params: { sessionId: this.#sessionId }
		});
	}
	/** Close the session and end the process. */
	async close() {
		if (this.#closed) return;
		this.#closed = true;
		try {
			this.#write({
				jsonrpc: "2.0",
				method: "session/close",
				params: { sessionId: this.#sessionId }
			});
		} catch {}
		this.#child.kill();
		for (const { reject } of this.#pending.values()) reject(new AcpError("agy acp closed", "close"));
		this.#pending.clear();
	}
	#updateListener;
	#absorb(message) {
		if (typeof message !== "object" || message === null) return;
		const value = message;
		if (typeof value.sessionId === "string") this.#sessionId = value.sessionId;
		if (Array.isArray(value.configOptions)) this.#configOptions = value.configOptions;
		const available = value.models?.availableModels;
		if (Array.isArray(available)) this.#models = available;
	}
	#write(message) {
		this.#child.stdin.write(`${JSON.stringify(message)}\n`);
	}
	#call(method, params, timeoutMs) {
		const id = this.#nextId++;
		const limit = timeoutMs ?? this.#requestTimeoutMs;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				this.#pending.delete(id);
				reject(new AcpError(`agy did not answer ${method} within ${limit} ms`, method));
			}, limit);
			this.#pending.set(id, {
				resolve: (value) => {
					clearTimeout(timer);
					resolve(value);
				},
				reject: (error) => {
					clearTimeout(timer);
					reject(error);
				}
			});
			try {
				this.#write({
					jsonrpc: "2.0",
					id,
					method,
					params
				});
			} catch (error) {
				clearTimeout(timer);
				this.#pending.delete(id);
				reject(error instanceof Error ? error : new Error(String(error)));
			}
		});
	}
	#onData(chunk) {
		this.#buffer += chunk;
		let index = this.#buffer.indexOf("\n");
		while (index >= 0) {
			const line = this.#buffer.slice(0, index).trim();
			this.#buffer = this.#buffer.slice(index + 1);
			if (line !== "") this.#onLine(line);
			index = this.#buffer.indexOf("\n");
		}
	}
	#onLine(line) {
		let message;
		try {
			message = JSON.parse(line);
		} catch {
			return;
		}
		const id = message["id"];
		const method = message["method"];
		if (typeof method === "string") {
			if (typeof id === "number" || typeof id === "string") this.#onRequest(id, method, message["params"]);
			else if (typeof message["params"] === "object" && message["params"] !== null) {
				const update = message["params"]["update"];
				if (typeof update === "object" && update !== null) this.#updateListener?.(update);
			}
			return;
		}
		if (typeof id !== "number") return;
		const pending = this.#pending.get(id);
		if (pending === void 0) return;
		this.#pending.delete(id);
		const error = message["error"];
		if (error !== void 0) {
			pending.reject(new AcpError(error.message ?? "agy rejected the request", "request", error.code));
			return;
		}
		pending.resolve(message["result"]);
	}
	#onRequest(id, method, params) {
		if (method === "session/request_permission") {
			const options = params.options ?? [];
			const wanted = this.#permission === "allow" ? "allow" : "reject";
			const chosen = options.find((option) => option.kind === `${wanted}_once`) ?? options.find((option) => (option.optionId ?? "").startsWith(wanted)) ?? options[0];
			this.#write({
				jsonrpc: "2.0",
				id,
				result: { outcome: {
					outcome: "selected",
					optionId: chosen?.optionId ?? ""
				} }
			});
			return;
		}
		this.#write({
			jsonrpc: "2.0",
			id,
			error: {
				code: -32601,
				message: `unsupported client method ${method}`
			}
		});
	}
};
// antigravity/src/model.ts
/**
* Model-selector mapping shared by the tool and the tests.
*
* `agy acp` offers a model *family* (`gemini-4-neon`) and a separate thinking
* level (`thought_level`), while `agy models` prints one id per combination
* (`gemini-4-neon-xhigh`). A caller may name either, so this splits a suffixed
* id into the pair the session selectors take.
*
* @module @local/antigravity/model
*/
/**
* Map a requested model onto the two session selectors.
*
* @param model - the requested model family or full model id.
* @param families - the values the live session offers for `model`.
* @param efforts - the values the live session offers for the thinking level.
* @returns the family and thinking level to apply, omitting what does not apply.
*/
function splitModel(model, families, efforts) {
	if (families.includes(model)) return { model };
	for (const effort of efforts) {
		const suffix = `-${effort}`;
		if (!model.endsWith(suffix)) continue;
		const family = model.slice(0, -suffix.length);
		if (families.includes(family)) return {
			model: family,
			effort
		};
	}
	return { model };
}
// antigravity/src/provider.ts
/**
* Antigravity as a DeepSeek Harness subagent provider.
*
* Registers on `ctx.subagents` under a configurable name, so the stock
* `@deepseek-ai/dsh-tool-subagent` row — and anything else that delegates
* through the subagent seam — can start Antigravity children without knowing
* that an `agy acp` server is behind them. Each run continues the live
* conversation for its working directory, so the child keeps Antigravity's own
* context and background work, and it honours `agentOptions.model` /
* `agentOptions.reasoningEffort` when the caller supplies them.
*
* The seam's types live in packages this bundle does not depend on, so the
* provider is written structurally and narrowed once at registration.
*
* @module @local/antigravity/provider
*/
/**
* Join the streamed content blocks into the one task string Antigravity takes.
*
* @param blocks - the delegated prompt.
* @returns concatenated text.
*/
function flatten(blocks) {
	return blocks.filter((block) => block.type === "text" && typeof block.text === "string").map((block) => block.text ?? "").join("\n").trim();
}
/**
* Create the provider object the seam registers.
*
* @param config - executable, defaults, and policy.
* @returns a structural `SubagentProvider`.
*/
function createProvider(config) {
	const name = config.providerName ?? "antigravity";
	const timeoutMs = config.timeoutMs ?? 9e5;
	/** Live conversations, so consecutive runs share Antigravity's context. */
	const conversations = /* @__PURE__ */ new Map();
	return {
		name,
		capabilities: {
			agentOptions: true,
			agentPreset: false,
			outputSchema: false,
			depthLimit: false
		},
		inheritsParentContext: false,
		async start(request) {
			const cwd = request.cwd ?? process.cwd();
			const task = flatten(request.prompt);
			if (task === "") throw new Error("antigravity: the delegated task was empty");
			let client = conversations.get(cwd);
			if (client === void 0 || client.closed) {
				client = await AcpClient.open({
					command: config.command,
					cwd,
					permission: config.permission ?? "allow",
					requestTimeoutMs: timeoutMs,
					openTimeoutMs: 9e4
				});
				conversations.set(cwd, client);
			}
			const opened = client;
			const model = request.agentOptions?.model ?? config.model;
			const effort = request.agentOptions?.reasoningEffort ?? config.effort;
			const find = (category, fallbackId) => opened.configOptions.find((entry) => entry.category === category) ?? opened.configOptions.find((entry) => entry.id === fallbackId);
			const modelOption = find("model", "model");
			const effortOption = find("thought_level", "thought_level");
			if (model !== void 0 && model !== "" && modelOption !== void 0) {
				const split = splitModel(model, (modelOption.options ?? []).map((entry) => entry.value), (effortOption?.options ?? []).map((entry) => entry.value));
				if (split.model !== void 0) await opened.setOption(modelOption.id, split.model);
				if (split.effort !== void 0 && effortOption !== void 0) await opened.setOption(effortOption.id, split.effort);
			}
			if (effort !== void 0 && effortOption !== void 0) {
				if ((effortOption.options ?? []).map((entry) => entry.value).includes(effort)) await opened.setOption(effortOption.id, effort);
			}
			let settled = false;
			const result = (async () => {
				try {
					const turn = await opened.prompt(task);
					settled = true;
					return {
						stopReason: turn.stopReason === "end_turn" ? "completed" : turn.stopReason,
						output: [{
							type: "text",
							text: turn.text
						}]
					};
				} catch (error) {
					settled = true;
					return {
						stopReason: "error",
						output: [],
						diagnostic: (error instanceof AcpError ? `Antigravity (${error.stage}): ${error.message}` : error instanceof Error ? error.message : String(error)).slice(0, 4e3)
					};
				}
			})();
			return {
				id: `antigravity-${opened.sessionId}`,
				result,
				async dispose() {
					if (!settled) await opened.cancel();
				}
			};
		},
		/** Close every conversation this provider kept alive. */
		async close() {
			for (const client of conversations.values()) await client.close();
			conversations.clear();
		}
	};
}
// antigravity/src/index.ts
/**
* Host half of Antigravity for DeepSeek Harness.
*
* Registers one model-facing tool, `antigravity`, that hands a task to a real
* Google Antigravity (agy) agent and returns its answer. Unlike the stock Harness
* ACP subagent backend — one-shot, and `agentOptions: false`, so it cannot name a
* model — this tool drives the session itself: it picks the model and thinking
* level per call through `session/set_config_option`, answers permission
* requests, streams the turn, and keeps **one live conversation per working
* directory** so later calls (from any Session in this process) continue the same
* dialogue and Antigravity's own background work keeps running between them.
*
* @module @local/antigravity
*/
/** Stable Cordis plugin name. */
const name = "@local/antigravity";
/** The tool needs the tool registry only. */
const inject = ["tools"];
/**
* Resolve the CLI the installer places on Windows, falling back to PATH.
*
* @returns an absolute executable when the default install exists.
*/
function defaultBinary() {
	const local = process.env["LOCALAPPDATA"];
	if (process.platform === "win32" && local !== void 0) {
		const candidate = `${local}\\agy\\bin\\agy.exe`;
		if (existsSync(candidate)) return candidate;
	}
	return "agy";
}
/**
* Mount the Antigravity tool.
*
* @param ctx - the plugin context.
* @param config - deployment defaults.
*/
function apply(ctx, config = {}) {
	const command = config.command ?? process.env["DSH_ANTIGRAVITY_BIN"] ?? defaultBinary();
	const timeoutMs = config.timeoutMs ?? 9e5;
	const idleTimeoutMs = config.idleTimeoutMs ?? 18e5;
	/** Live conversations, keyed by working directory or explicit session id. */
	const conversations = /* @__PURE__ */ new Map();
	/** One serialized turn per key: agy accepts a single prompt at a time. */
	const turns = /* @__PURE__ */ new Map();
	let freshCounter = 0;
	const scheduleIdle = (key, conversation) => {
		if (conversation.idle !== void 0) clearTimeout(conversation.idle);
		conversation.idle = setTimeout(() => {
			conversations.delete(key);
			conversation.client.close();
		}, idleTimeoutMs);
		conversation.idle.unref?.();
	};
	const connect = async (key, cwd, resume) => {
		const existing = conversations.get(key);
		if (existing !== void 0 && !existing.client.closed) {
			scheduleIdle(key, existing);
			return existing.client;
		}
		if (existing !== void 0) {
			conversations.delete(key);
			existing.client.close();
		}
		const client = await AcpClient.open({
			command,
			cwd,
			permission: config.permission ?? "allow",
			requestTimeoutMs: timeoutMs,
			openTimeoutMs: 9e4
		}, resume);
		const conversation = {
			client,
			idle: void 0
		};
		conversations.set(key, conversation);
		scheduleIdle(key, conversation);
		return client;
	};
	ctx.effect(() => () => {
		for (const conversation of conversations.values()) {
			if (conversation.idle !== void 0) clearTimeout(conversation.idle);
			conversation.client.close();
		}
		conversations.clear();
	}, "antigravity: live conversations");
	const provider = createProvider({
		command,
		...config.model === void 0 ? {} : { model: config.model },
		...config.effort === void 0 ? {} : { effort: config.effort },
		...config.permission === void 0 ? {} : { permission: config.permission },
		timeoutMs
	});
	let registered = false;
	const registerProvider = (scope) => {
		if (registered) return;
		const service = scope.subagents;
		if (service === void 0) return;
		service.registerProvider(provider);
		registered = true;
	};
	ctx.inject(["subagents"], (scope) => {
		registerProvider(scope);
	});
	ctx.effect(() => () => {
		provider.close();
	}, "antigravity: subagent provider");
	const serialize = (key, run) => {
		const next = (turns.get(key) ?? Promise.resolve()).then(run, run);
		turns.set(key, next.then(() => void 0, () => void 0));
		return next;
	};
	ctx.tools.register(defineTool({
		name: "antigravity",
		description: "Hand one task to Google Antigravity (agy), a separate agent with its own tools and its own Google AI plan quota, and get its answer back. Antigravity keeps one live conversation per working directory: call it again with no arguments beyond `prompt` and you continue that same conversation, so its earlier context and its background work carry over. Name the model with `model` (gemini-4-neon, gemini-4-carbon, gemini-pro-orchestrator-neon, claude-opus-5-5, …) and the thinking level with `effort`; omit them to inherit what the conversation already uses. Use `fresh: true` to start a new conversation, or `session_id` to continue one you recorded earlier. This is not a chat route for this session: your own model, tools, and workspace stay unchanged.",
		parameters: {
			prompt: {
				type: "string",
				required: true,
				description: "The task or turn to send."
			},
			model: {
				type: "string",
				description: "Model family (gemini-4-neon) or full id (gemini-4-neon-xhigh)."
			},
			effort: {
				type: "string",
				enum: [
					"low",
					"medium",
					"high",
					"xhigh"
				],
				description: "Thinking level, when the model offers one."
			},
			cwd: {
				type: "string",
				description: "Absolute directory Antigravity works in."
			},
			session_id: {
				type: "string",
				description: "Conversation to continue, from an earlier call. Omit to reuse this directory's conversation."
			},
			fresh: {
				type: "boolean",
				description: "Start a new conversation instead of continuing the one for this directory."
			},
			permission: {
				type: "string",
				enum: ["allow", "reject"],
				description: "Answer Antigravity tool requests for this call; defaults to the deployment setting."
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
					session_id: {
						type: "string",
						required: true,
						description: "Pass this back with `session_id` to continue the conversation later."
					},
					stop_reason: {
						type: "string",
						required: true,
						description: "Why the turn ended."
					},
					tools: {
						type: "array",
						required: true,
						items: { type: "string" },
						description: "Antigravity tools that ran during the turn."
					},
					thought_tokens: {
						type: "number",
						required: true
					},
					output_tokens: {
						type: "number",
						required: true
					}
				}
			},
			render: (_args, value) => [{
				type: "text",
				text: value.response
			}]
		},
		async execute(args, exec) {
			const cwd = args.cwd ?? process.cwd();
			const explicit = args.session_id;
			const key = explicit !== void 0 && explicit !== "" ? `id:${explicit}` : args.fresh === true ? `new:${cwd}:${freshCounter++}` : `cwd:${cwd}`;
			return serialize(key, async () => {
				let client;
				let abort;
				try {
					const parked = conversations.get(key);
					if (parked?.idle !== void 0) {
						clearTimeout(parked.idle);
						parked.idle = void 0;
					}
					client = await connect(key, cwd, explicit);
					const opened = client;
					abort = () => {
						opened.cancel();
					};
					exec.signal.addEventListener("abort", abort, { once: true });
					if (args.permission !== void 0) opened.setPermission(args.permission);
					const find = (category, fallbackId) => opened.configOptions.find((entry) => entry.category === category) ?? opened.configOptions.find((entry) => entry.id === fallbackId);
					const modelOption = find("model", "model");
					const effortOption = find("thought_level", "thought_level");
					const families = (modelOption?.options ?? []).map((entry) => entry.value);
					const efforts = (effortOption?.options ?? []).map((entry) => entry.value);
					const requested = args.model ?? config.model;
					if (requested !== void 0 && requested !== "") {
						const split = splitModel(requested, families, efforts);
						if (split.model !== void 0 && modelOption !== void 0) await opened.setOption(modelOption.id, split.model);
						if (split.effort !== void 0 && effortOption !== void 0) await opened.setOption(effortOption.id, split.effort);
					}
					const effort = args.effort ?? config.effort;
					if (effort !== void 0 && effortOption !== void 0 && efforts.includes(effort)) await opened.setOption(effortOption.id, effort);
					const turn = await opened.prompt(args.prompt);
					const usage = turn.usage ?? {};
					return {
						response: turn.text,
						session_id: opened.sessionId,
						stop_reason: turn.stopReason,
						tools: turn.tools.map((tool) => tool.title ?? tool.name),
						thought_tokens: usage["thoughtTokens"] ?? 0,
						output_tokens: usage["outputTokens"] ?? 0
					};
				} catch (error) {
					const conversation = conversations.get(key);
					if (conversation !== void 0) {
						conversations.delete(key);
						if (conversation.idle !== void 0) clearTimeout(conversation.idle);
						conversation.client.close();
					}
					if (error instanceof AcpError) {
						const hint = error.stage === "session/new" || error.stage === "session/resume" || error.stage === "session/load" ? " The Antigravity CLI has no ACP session: run `agy acp --login` once, then retry." : "";
						throw new Error(`Antigravity (${error.stage}): ${error.message}.${hint}`);
					}
					throw error;
				} finally {
					if (abort !== void 0) exec.signal.removeEventListener("abort", abort);
					const finished = conversations.get(key);
					if (finished !== void 0) scheduleIdle(key, finished);
				}
			});
		}
	}));
}
export { apply, inject, name };

//# sourceMappingURL=index.js.map