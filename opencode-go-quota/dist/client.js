window.__ModuleLoader__.load({
	id: `@local/opencode-go-quota`,
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		react = __toESM(react, 1);
		let react_dom = require("react-dom");
		let react_jsx_runtime = require("react/jsx-runtime");
		// shared/composer-dock.ts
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
		const COMPOSER_DOCK_WRAP_CSS = `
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
`;
		// opencode-go-quota/src/client/format.ts
		/**
		* Number, money, token, and clock formatting for the OpenCode Go quota chip.
		*
		* Pure helpers with no React and no DOM beyond `Intl`/`Date`, so the browser
		* bundle stays thin and the behaviour is easy to reason about: every formatter
		* falls back to plain arithmetic when the platform lacks `Intl` support.
		*
		* @module @local/opencode-go-quota/client/format
		*/
		/** Coerce to a finite number, or 0. */
		function num(value) {
			return typeof value === "number" && Number.isFinite(value) ? value : 0;
		}
		/**
		* USD with enough precision for a single session: cents above one dollar, four
		* decimals for smaller amounts so a short chat does not read $0.00.
		*/
		function usdCost(value) {
			const amount = num(value);
			const digits = amount >= 1 ? 2 : 4;
			try {
				return new Intl.NumberFormat(void 0, {
					style: "currency",
					currency: "USD",
					minimumFractionDigits: digits,
					maximumFractionDigits: digits
				}).format(amount);
			} catch {
				return `$${amount.toFixed(digits)}`;
			}
		}
		/** Token count in compact notation, with a plain fallback. */
		function formatTokens(value) {
			const amount = num(value);
			try {
				return new Intl.NumberFormat(void 0, {
					notation: "compact",
					maximumFractionDigits: 1
				}).format(amount);
			} catch {
				if (amount < 1e3) return String(Math.round(amount));
				if (amount < 1e6) return `${(amount / 1e3).toFixed(amount < 1e4 ? 1 : 0)}K`;
				return `${(amount / 1e6).toFixed(1)}M`;
			}
		}
		/** Local clock time for an epoch millisecond reading. */
		function clockTime(at) {
			try {
				return new Date(at).toLocaleTimeString(void 0, {
					hour: "2-digit",
					minute: "2-digit"
				});
			} catch {
				return new Date(at).toISOString().slice(11, 16);
			}
		}
		/** Short local time for a documented ISO reset timestamp, or null when unparsable. */
		function resetTime(iso) {
			if (typeof iso !== "string") return null;
			const at = Date.parse(iso);
			if (!Number.isFinite(at)) return null;
			return stampTime(at);
		}
		/** Short local date and time for a watched-transition record. */
		function stampTime(at) {
			try {
				return new Date(at).toLocaleString(void 0, {
					month: "short",
					day: "numeric",
					hour: "2-digit",
					minute: "2-digit"
				});
			} catch {
				return new Date(at).toISOString().slice(0, 16).replace("T", " ");
			}
		}
		/** A published per-million-token list price, for example `$0.15`. */
		function listUsd(value) {
			const amount = num(value);
			try {
				return new Intl.NumberFormat(void 0, {
					style: "currency",
					currency: "USD",
					maximumFractionDigits: 2
				}).format(amount);
			} catch {
				return `$${amount.toFixed(2)}`;
			}
		}
		/** Message of an unknown thrown value. */
		function errorMessage(error) {
			if (error instanceof Error) return error.message;
			return String(error);
		}
		/**
		* Tone of one usage percentage: error at 100, warn from 80, muted when unknown.
		* @param percent - consumed percentage.
		* @returns the tone literal.
		*/
		function toneOf(percent) {
			if (!Number.isFinite(percent)) return "muted";
			if (percent >= 100) return "error";
			if (percent >= 80) return "warn";
			return "ok";
		}
		/**
		* Fold one wire usage snapshot into the chip's label, tone, and panel content.
		*
		* The full label keeps all three windows for the chip's accessible name and
		* tooltip. The dock row shows only the two live percentages because the
		* concentric rings name their windows by position (outer 5h, inner week); the
		* monthly window is called out separately only once it crosses
		* {@link WARN_PERCENT}. The reading time moves to the panel footer, so `notes`
		* carries setup guidance only.
		*
		* @param snapshot - the Host half's usage answer.
		* @param t - namespace translate function.
		* @returns display parts: state, label, windows, alert, warning, and tone.
		*/
		function describeUsage(snapshot, t) {
			if (snapshot === null) return {
				state: "loading",
				label: t("usage.loading"),
				headline: t("usage.title"),
				tone: "muted",
				windows: [],
				monthlyAlert: false,
				stale: false,
				updatedAt: null,
				warning: null,
				notes: []
			};
			const usage = snapshot.usage;
			const failureNote = snapshot.error !== null && typeof snapshot.error.message === "string" ? snapshot.error.message : null;
			if (snapshot.state === "unconfigured") return {
				state: "unconfigured",
				label: t("usage.unconfigured"),
				headline: t("usage.titleUnconfigured"),
				tone: "muted",
				windows: [],
				monthlyAlert: false,
				stale: false,
				updatedAt: null,
				warning: null,
				notes: [[t("usage.envNote", { env: String(snapshot.apiKeyEnv) }), null]]
			};
			if (usage === null || usage.windows.length === 0) return {
				state: "error",
				label: t("usage.error"),
				headline: t("usage.titleError"),
				tone: "error",
				windows: [],
				monthlyAlert: false,
				stale: false,
				updatedAt: null,
				warning: failureNote,
				notes: []
			};
			const byKey = new Map(usage.windows.map((window) => [window.key, window]));
			const rolling = num(byKey.get("rolling")?.percent);
			const weekly = num(byKey.get("weekly")?.percent);
			const monthly = num(byKey.get("monthly")?.percent);
			const windows = usage.windows.map((window) => {
				const percent = num(window.percent);
				return {
					key: window.key,
					label: t(`usage.${window.key}`),
					percent,
					resetsAt: resetTime(window.resetsAt),
					tone: window.status === "rate-limited" ? "error" : toneOf(percent)
				};
			});
			const worst = Math.max(...windows.map((window) => window.percent));
			const fullLabel = t("usage.label", {
				rolling: String(Math.round(rolling)),
				weekly: String(Math.round(weekly)),
				monthly: String(Math.round(monthly))
			});
			return {
				state: "ok",
				label: snapshot.stale ? t("usage.stale", { label: fullLabel }) : fullLabel,
				headline: t("usage.title"),
				tone: snapshot.stale ? "warn" : toneOf(worst),
				windows,
				monthlyAlert: monthly >= 80 || byKey.get("monthly")?.status === "rate-limited",
				stale: snapshot.stale,
				updatedAt: typeof snapshot.fetchedAt === "number" ? clockTime(snapshot.fetchedAt) : null,
				warning: snapshot.stale ? failureNote : null,
				notes: []
			};
		}
		/**
		* Fold the Host's attributed Session usage into panel rows.
		*
		* The direct figures cover this Session's own log, including records written
		* before a context compaction; the subtree figures add live subagent Sessions.
		* Other providers are listed separately and never folded into the Go estimate.
		* A model tagged `free` costs nothing against the allowance, and a model tagged
		* `peak` had a published time multiplier applied.
		*
		* @param snapshot - the Host half's session answer.
		* @param t - namespace translate function.
		* @returns state, rows, notes, and tone.
		*/
		function describeSession(snapshot, t) {
			if (snapshot === null) return {
				state: "loading",
				rows: [],
				notes: [t("session.loading")],
				tone: "muted"
			};
			if (snapshot.state === "missing") return {
				state: "missing",
				rows: [],
				notes: [t("session.missing")],
				tone: "muted"
			};
			const direct = snapshot.direct;
			if (snapshot.state !== "ok" || direct === void 0) return {
				state: "error",
				rows: [],
				notes: [t("session.error")],
				tone: "error"
			};
			const subtree = snapshot.subtree ?? direct;
			const used = num(direct.requests) + num(direct.compactionRequests);
			const otherCalls = num(subtree.otherRequests) + num(subtree.otherCompactionRequests);
			const titleCalls = num(subtree.titleRequests);
			if (used === 0 && otherCalls === 0 && titleCalls === 0) return {
				state: "empty",
				rows: [],
				notes: [t("session.empty")],
				tone: "muted"
			};
			const rows = [];
			const spend = used > 0 && typeof direct.estimatedUsd === "number" ? `~${usdCost(direct.estimatedUsd)}` : "—";
			rows.push([t("session.spend"), spend]);
			rows.push([t("session.requests"), num(direct.compactionRequests) > 0 ? t("session.requestsWithCompaction", {
				requests: String(num(direct.requests)),
				compaction: String(num(direct.compactionRequests))
			}) : String(num(direct.requests))]);
			rows.push([t("session.tokens"), t("session.tokenSplit", {
				input: formatTokens(direct.inputTokens),
				output: formatTokens(direct.outputTokens)
			})]);
			const cached = num(direct.cacheReadTokens) + num(direct.cacheWriteTokens);
			if (cached > 0) rows.push([t("session.cache"), formatTokens(cached)]);
			const models = direct.models.filter((model) => model.model !== "unknown");
			if (models.length > 0) {
				const shown = models.slice(0, 3).map((model) => {
					const tags = [];
					if (model.peak) tags.push(t("session.peak"));
					if (model.free) tags.push(t("session.free"));
					return tags.length > 0 ? `${model.model} (${tags.join("·")})` : model.model;
				});
				const suffix = models.length > shown.length ? ` +${String(models.length - shown.length)}` : "";
				rows.push([t("session.models"), `${shown.join(", ")}${suffix}`]);
			}
			if (num(subtree.subagentSessions) > 0) rows.push([t("session.subtree"), t("session.subtreeValue", {
				sessions: String(num(subtree.subagentSessions)),
				spend: typeof subtree.estimatedUsd === "number" ? `~${usdCost(subtree.estimatedUsd)}` : "—"
			})]);
			if (otherCalls > 0) rows.push([t("session.other"), t("session.otherValue", {
				requests: String(otherCalls),
				tokens: formatTokens(subtree.otherTokens)
			})]);
			if (Number.isFinite(snapshot.generatedAt)) rows.push([t("session.updated"), clockTime(snapshot.generatedAt)]);
			const notes = [t("session.note")];
			if (snapshot.stale === true) notes.unshift(t("session.stale", { time: clockTime(snapshot.generatedAt) }));
			if (snapshot.forked === true || num(snapshot.inheritedEventCount) > 0) notes.push(t("session.forkNote"));
			if (num(subtree.unpricedRequests) > 0) notes.push(t("session.unpriced"));
			if (titleCalls > 0) notes.push(t("session.titleNote", { count: String(titleCalls) }));
			if (num(subtree.missingSessions) > 0) notes.push(t("session.subagentMissing", { count: String(num(subtree.missingSessions)) }));
			return {
				state: "ok",
				rows,
				notes,
				tone: "ok"
			};
		}
		/**
		* Fold the Host's free-model watch into panel content.
		* @param snapshot - the Host half's free answer.
		* @param t - namespace translate function.
		* @returns state, models, watched statuses, change history, and notes.
		*/
		function describeFree(snapshot, t) {
			if (snapshot === null) return {
				state: "loading",
				models: [],
				watched: [],
				history: [],
				newIds: /* @__PURE__ */ new Set(),
				notes: [t("free.loading")],
				tone: "muted"
			};
			if (snapshot.state === "error") return {
				state: "error",
				models: snapshot.free,
				watched: snapshot.watched,
				history: snapshot.history,
				newIds: /* @__PURE__ */ new Set(),
				notes: [t("free.error"), snapshot.error !== null && typeof snapshot.error.message === "string" ? snapshot.error.message : null].filter((note) => note !== null),
				tone: "error"
			};
			const models = snapshot.free;
			const watched = snapshot.watched;
			const history = snapshot.history;
			const newIds = new Set(snapshot.newFree.map((model) => model.id));
			const notes = [];
			if (newIds.size > 0) notes.push(t("free.newNote"));
			notes.push(t("free.note"));
			if (history.length > 0) notes.push(t("free.historyNote"));
			if (typeof snapshot.fetchedAt === "number") notes.push(`${t("free.checked")}: ${clockTime(snapshot.fetchedAt)}`);
			return {
				state: models.length === 0 ? "empty" : "ok",
				models,
				watched,
				history,
				newIds,
				notes,
				tone: models.length === 0 ? "muted" : "ok"
			};
		}
		// opencode-go-quota/src/client/hooks.ts
		/**
		* React state for the OpenCode Go quota chip: the three polled reads, the
		* Session read gated on the panel being open, and the panel's placement.
		*
		* Every poll owns one `AbortController` for its whole lifetime, so unmounting
		* the chip cancels an in-flight request instead of waiting out the 15-second
		* client timeout. A timed-out read still surfaces as an error while the poll
		* continues: only unmount aborts the controller.
		*
		* @module @local/opencode-go-quota/client/hooks
		*/
		/** How often a mounted chip asks for a fresh reading; the Host cache is shared. */
		const POLL_MS = 6e4;
		/** How often a mounted chip re-checks the free-model watcher. */
		const FREE_POLL_MS = 3e5;
		/** How often an open panel re-reads the Session while the agent is working. */
		const SESSION_POLL_MS = 1e4;
		/** A failed read as the panel renders it. */
		function failureOf(error) {
			return {
				code: "request-failed",
				message: errorMessage(error)
			};
		}
		/**
		* Poll one reader on a fixed cadence until unmount, and expose a manual
		* refresh. A refresh aborts the in-flight read, starts a forced one, and
		* restarts the cadence from that new answer, so a click never waits out the
		* remainder of the minute.
		*
		* @param read - the reader; the second argument asks the Host to bypass its cache.
		* @param intervalMs - delay between the end of one poll and the next.
		* @param fallback - snapshot to show when a poll throws.
		* @returns the latest snapshot, its in-flight state, and the refresh action.
		*/
		function usePolled(read, intervalMs, fallback) {
			const [snapshot, setSnapshot] = react.useState(null);
			const [refreshing, setRefreshing] = react.useState(false);
			const [tick, setTick] = react.useState(0);
			const forceNext = react.useRef(false);
			react.useEffect(() => {
				const controller = new AbortController();
				let timer = null;
				const poll = () => {
					const force = forceNext.current;
					forceNext.current = false;
					setRefreshing(true);
					Promise.resolve().then(() => read(controller.signal, force)).then((next) => {
						if (!controller.signal.aborted) setSnapshot(next);
					}).catch((error) => {
						if (controller.signal.aborted) return;
						setSnapshot(fallback(error));
					}).then(() => {
						if (controller.signal.aborted) return;
						setRefreshing(false);
						timer = setTimeout(poll, intervalMs);
					});
				};
				poll();
				return () => {
					controller.abort();
					if (timer !== null) clearTimeout(timer);
				};
			}, [
				read,
				intervalMs,
				fallback,
				tick
			]);
			return {
				snapshot,
				refreshing,
				refresh: react.useCallback(() => {
					forceNext.current = true;
					setTick((value) => value + 1);
				}, [])
			};
		}
		/**
		* Ask the Host half for the usage, retrying once per poll interval so a
		* transient failure heals without a page reload.
		* @param readUsage - injected reader.
		* @returns the current snapshot, its in-flight state, and refresh.
		*/
		function useUsage(readUsage) {
			const fallback = react.useCallback((error) => ({
				state: "error",
				apiKeyEnv: "OPENCODE_GO_API_KEY",
				fetchedAt: null,
				stale: false,
				usage: null,
				error: failureOf(error)
			}), []);
			return usePolled(react.useCallback((signal, force) => readUsage(force, signal), [readUsage]), POLL_MS, fallback);
		}
		/**
		* Ask the Host half for the free-model watch on its own, slower cadence.
		* @param readFree - injected reader.
		* @returns the current snapshot, its in-flight state, and refresh.
		*/
		function useFreeModels(readFree) {
			const fallback = react.useCallback((error) => ({
				state: "error",
				fetchedAt: null,
				stale: false,
				free: [],
				watched: [],
				history: [],
				newFree: [],
				error: failureOf(error)
			}), []);
			return usePolled(react.useCallback((signal, force) => readFree(force, false, signal), [readFree]), FREE_POLL_MS, fallback);
		}
		/**
		* Read the current Session's attributed usage while the panel is open.
		* Polling covers live turns, tool logs, model switches, and compaction without
		* making the panel depend on any one transcript event.
		* @param readSessionUsage - injected Host reader.
		* @param sessionId - the mounted Session identity.
		* @param active - whether the panel is open.
		* @returns the latest host snapshot, or null before the first read.
		*/
		function useSessionUsage(readSessionUsage, sessionId, active) {
			const [snapshot, setSnapshot] = react.useState(null);
			react.useEffect(() => {
				if (!active || sessionId === void 0 || sessionId === "") {
					setSnapshot(null);
					return;
				}
				const controller = new AbortController();
				let timer = null;
				const poll = () => {
					Promise.resolve().then(() => readSessionUsage(sessionId, controller.signal)).then((next) => {
						if (!controller.signal.aborted) setSnapshot(next);
					}).catch((error) => {
						if (controller.signal.aborted) return;
						setSnapshot((previous) => previous !== null && previous.state === "ok" ? {
							...previous,
							stale: true
						} : {
							state: "error",
							provider: "",
							generatedAt: Date.now(),
							error: failureOf(error)
						});
					}).then(() => {
						if (!controller.signal.aborted) timer = setTimeout(poll, SESSION_POLL_MS);
					});
				};
				poll();
				return () => {
					controller.abort();
					if (timer !== null) clearTimeout(timer);
				};
			}, [
				active,
				readSessionUsage,
				sessionId
			]);
			return snapshot;
		}
		/** Elements that keep their own focus when a press lands on them. */
		const FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable=\"true\"], [contenteditable=\"\"], [tabindex]:not([tabindex=\"-1\"])";
		/**
		* The chip's open state plus its placement. The panel anchors above the chip
		* and closes on Escape or an outside press. It deliberately does not close on
		* scroll: agent replies and tool logs scroll the transcript while the user is
		* reading the panel, and that must not dismiss it.
		* @returns the panel state.
		*/
		function usePanel() {
			const anchorRef = react.useRef(null);
			const panelRef = react.useRef(null);
			const [open, setOpen] = react.useState(false);
			const [placement, setPlacement] = react.useState(null);
			/** Re-anchor the fixed panel above the chip after a layout change. */
			const measure = react.useCallback(() => {
				const rect = anchorRef.current?.getBoundingClientRect();
				if (rect === void 0) return;
				const width = Math.min(352, window.innerWidth - 24);
				const centered = rect.left + rect.width / 2 - width / 2;
				const left = Math.min(Math.max(12, centered), Math.max(12, window.innerWidth - width - 12));
				setPlacement({
					left,
					width,
					bottom: window.innerHeight - rect.top + 8,
					maxHeight: Math.max(160, rect.top - 20)
				});
			}, []);
			const toggle = react.useCallback(() => {
				setOpen((wasOpen) => !wasOpen);
			}, []);
			/** Return focus to the trigger when the panel closes under the keyboard. */
			const restoreFocus = react.useCallback(() => {
				anchorRef.current?.focus();
			}, []);
			react.useEffect(() => {
				if (!open) return;
				let frame = requestAnimationFrame(function focusWhenMounted() {
					const panel = panelRef.current;
					if (panel !== null) {
						panel.focus();
						return;
					}
					frame = requestAnimationFrame(focusWhenMounted);
				});
				return () => {
					cancelAnimationFrame(frame);
				};
			}, [open]);
			react.useEffect(() => {
				if (!open) return;
				measure();
				const onPointer = (event) => {
					const target = event.target;
					if (target instanceof Node) {
						if (panelRef.current?.contains(target) === true) return;
						if (anchorRef.current?.contains(target) === true) return;
					}
					const keepsFocus = target instanceof Element && target.closest(FOCUSABLE_SELECTOR) !== null;
					setOpen(false);
					if (!keepsFocus) restoreFocus();
				};
				const onKey = (event) => {
					if (event.key !== "Escape") return;
					event.preventDefault();
					event.stopPropagation();
					setOpen(false);
					restoreFocus();
				};
				const onLayout = () => {
					measure();
				};
				document.addEventListener("pointerdown", onPointer, true);
				document.addEventListener("keydown", onKey, true);
				window.addEventListener("resize", onLayout);
				window.visualViewport?.addEventListener("resize", onLayout);
				const observer = typeof ResizeObserver === "function" ? new ResizeObserver(onLayout) : null;
				const anchor = anchorRef.current;
				if (observer !== null && anchor !== null) {
					const observed = /* @__PURE__ */ new Set([
						anchor,
						anchor.parentElement,
						anchor.closest("[data-composer-card]"),
						anchor.closest("[data-composer-dock]")
					]);
					for (const element of observed) if (element !== null) observer.observe(element);
				}
				return () => {
					document.removeEventListener("pointerdown", onPointer, true);
					document.removeEventListener("keydown", onKey, true);
					window.removeEventListener("resize", onLayout);
					window.visualViewport?.removeEventListener("resize", onLayout);
					observer?.disconnect();
				};
			}, [
				measure,
				open,
				restoreFocus
			]);
			react.useEffect(() => {
				if (!open) setPlacement(null);
			}, [open]);
			return {
				open,
				placement,
				toggle,
				anchorRef,
				panelRef
			};
		}
		// opencode-go-quota/src/client/ring.ts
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
		function clampPercent(value) {
			if (!Number.isFinite(value)) return 0;
			return Math.min(100, Math.max(0, value));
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
		function ringArc(percent, radius) {
			const circumference = 2 * Math.PI * Math.max(0, radius);
			const clamped = clampPercent(percent);
			const painted = clamped === 0 ? 0 : Math.max(circumference * .045, clamped / 100 * circumference);
			return {
				dashArray: circumference.toFixed(2),
				dashOffset: (circumference - painted).toFixed(2)
			};
		}
		// opencode-go-quota/src/client/panel.tsx
		/** A gauge glyph, drawn from the current text color. */
		function GaugeIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: 8,
					cy: 8,
					r: 6.4,
					stroke: "currentColor",
					strokeWidth: 1.3
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M8 4.4 V8 L10.8 9.8",
					stroke: "currentColor",
					strokeWidth: 1.3,
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})]
			});
		}
		/** The footer's refresh glyph. */
		function RefreshIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M13 7.5A5 5 0 1 1 11.2 4",
					stroke: "currentColor",
					strokeWidth: 1.5,
					strokeLinecap: "round"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M13 3v3.5H9.5",
					stroke: "currentColor",
					strokeWidth: 1.5,
					strokeLinecap: "round"
				})]
			});
		}
		/** One window: label and reset on the metadata line, percent on the right, bar below. */
		function WindowRow({ item, t }) {
			const percent = String(Math.round(item.percent));
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "ogq-window",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "ogq-window-head",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-window-label",
							children: item.label
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-window-reset",
							children: item.resetsAt !== null ? t("usage.resetAt", { time: item.resetsAt }) : null
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "ogq-window-percent",
							"data-tone": item.tone,
							children: [percent, "%"]
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("progress", {
					className: "ogq-bar",
					"data-tone": item.tone,
					max: 100,
					value: clampPercent(item.percent),
					"aria-label": `${item.label} ${percent}%`
				})]
			});
		}
		/** The panel's Session block: attributed spend, tokens, and scope notes. */
		function SessionSection({ view, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "ogq-session",
				"data-opencode-session": view.state,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "ogq-session-head",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-panel-title",
							children: t("session.title")
						})
					}),
					view.rows.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
						className: "ogq-rows ogq-rows-plain",
						children: view.rows.flatMap((row, index) => [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: row[0] }, `session-label-${String(index)}`), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: row[1] }, `session-value-${String(index)}`)])
					}) : null,
					view.notes.map((note, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-note",
						children: note
					}, `session-note-${String(index)}`))
				]
			});
		}
		/** The panel's free-model block: watched statuses, the list, and the change history. */
		function FreeSection({ view, t }) {
			const history = view.history.slice(0, 6);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "ogq-free",
				"data-opencode-free": view.state,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "ogq-free-head",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-panel-title",
							children: t("free.title")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-panel-value",
							children: t("free.count", { count: String(view.models.length) })
						})]
					}),
					view.watched.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
						className: "ogq-rows ogq-rows-plain ogq-watch-rows",
						children: view.watched.flatMap((model, index) => [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: model.name }, `watch-label-${String(index)}`), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", {
							"data-free": model.free ? "true" : "false",
							children: model.free ? t("free.nowFree") : typeof model.inputPrice === "number" ? t("free.nowPaid", { price: listUsd(model.inputPrice) }) : t("free.nowPaidUnknown")
						}, `watch-value-${String(index)}`)])
					}) : null,
					view.state === "empty" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-note",
						children: t("free.empty")
					}) : null,
					view.models.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
						className: "ogq-free-list",
						children: view.models.map((model, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-free-id",
								children: model.name === "" ? model.id : model.name
							}),
							view.newIds.has(model.id) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-free-tag",
								"data-new": "true",
								children: t("free.new")
							}) : null,
							model.limitedRegions ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-free-tag",
								children: "geo"
							}) : null,
							model.training ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-free-tag",
								children: "training"
							}) : null
						] }, model.id === "" ? String(index) : model.id))
					}) : null,
					history.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "ogq-history",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "ogq-history-head",
							children: t("free.historyTitle")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
							className: "ogq-free-list",
							children: history.map((entry, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
								className: "ogq-history-row",
								"data-kind": entry.kind,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "ogq-history-text",
									children: entry.kind === "added" ? t("free.added", { name: entry.name }) : t("free.removed", { name: entry.name })
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: "ogq-history-at",
									children: stampTime(entry.at)
								})]
							}, `history-${String(index)}`))
						})]
					}) : null,
					view.notes.map((note, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-note",
						children: note
					}, `free-note-${String(index)}`))
				]
			});
		}
		/**
		* The anchored panel. It is portalled to the document body by the chip, because
		* the docked composer contains fixed overlays.
		* @param props - folded views, placement, refresh state, and the anchor ref.
		* @returns the panel element.
		*/
		function QuotaPanel({ view, sessionView, freeView, placement, panelRef, refreshing, onRefresh, t }) {
			const monthly = view.windows.find((window) => window.key === "monthly");
			const exhausted = view.windows.some((window) => window.tone === "error");
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: panelRef,
				className: "ogq-panel",
				role: "dialog",
				"aria-modal": false,
				"aria-label": view.headline,
				"aria-busy": refreshing,
				tabIndex: -1,
				style: {
					left: `${String(placement.left)}px`,
					bottom: `${String(placement.bottom)}px`,
					width: `${String(placement.width)}px`,
					maxHeight: `${String(placement.maxHeight)}px`
				},
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "ogq-panel-head",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(GaugeIcon, {}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-panel-title",
								children: view.headline
							}),
							view.monthlyAlert && monthly !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "ogq-panel-alert",
								"data-tone": monthly.tone,
								children: [
									t("usage.monthlyShort"),
									" ",
									String(Math.round(monthly.percent)),
									"%"
								]
							}) : null
						]
					}),
					view.state === "loading" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-note",
						children: t("usage.loading")
					}) : null,
					view.warning !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-warning",
						role: "alert",
						children: view.warning
					}) : null,
					view.windows.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "ogq-windows",
						children: view.windows.map((window) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(WindowRow, {
							item: window,
							t
						}, window.key))
					}) : null,
					exhausted ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "ogq-note",
						children: t("usage.exhausted")
					}) : null,
					view.notes.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
						className: "ogq-rows",
						children: view.notes.flatMap((row, index) => row[1] === null ? [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", {
							style: { gridColumn: "1 / -1" },
							children: row[0]
						}, `label-${String(index)}`)] : [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: row[0] }, `label-${String(index)}`), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: row[1] }, `value-${String(index)}`)])
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "ogq-actions",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "ogq-updated",
							children: [
								t("usage.updated"),
								" ",
								view.updatedAt ?? "—"
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "ogq-refresh",
							onClick: onRefresh,
							disabled: refreshing,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t(refreshing ? "usage.refreshing" : "usage.refresh") })]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SessionSection, {
						view: sessionView,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FreeSection, {
						view: freeView,
						t
					})
				]
			});
		}
		// opencode-go-quota/src/client/chip.tsx
		/**
		* The composer-dock chip: concentric usage rings, the compact two-window
		* reading, the monthly alert, and the free-model badge. Clicking it opens the
		* panel above it.
		*
		* The rings are the reference pill's most legible idea at this size: the outer
		* arc is the rolling 5-hour window, the inner arc is the week, and each arc
		* carries its own tone. The monthly window is only called out once it is near
		* a limit, which keeps the dock row short without hiding a spent month.
		*
		* @module @local/opencode-go-quota/client/chip
		*/
		/** The chip's two arcs: the rolling window outside, the week inside. */
		function ConcentricRings({ rolling, weekly }) {
			const size = 18;
			const center = size / 2;
			const outerRadius = 7;
			const innerRadius = 3.9;
			const outer = ringArc(rolling.percent, outerRadius);
			const inner = ringArc(weekly.percent, innerRadius);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className: "ogq-rings",
				width: size,
				height: size,
				viewBox: `0 0 ${String(size)} ${String(size)}`,
				"aria-hidden": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						className: "ogq-ring-track",
						cx: center,
						cy: center,
						r: outerRadius,
						strokeWidth: 2
					}),
					rolling.percent > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						className: "ogq-ring-arc",
						"data-window": "rolling",
						"data-tone": rolling.tone,
						cx: center,
						cy: center,
						r: outerRadius,
						strokeWidth: 2,
						strokeDasharray: outer.dashArray,
						strokeDashoffset: outer.dashOffset
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						className: "ogq-ring-track",
						cx: center,
						cy: center,
						r: innerRadius,
						strokeWidth: 2
					}),
					weekly.percent > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						className: "ogq-ring-arc",
						"data-window": "weekly",
						"data-tone": weekly.tone,
						cx: center,
						cy: center,
						r: innerRadius,
						strokeWidth: 2,
						strokeDasharray: inner.dashArray,
						strokeDashoffset: inner.dashOffset
					}) : null
				]
			});
		}
		/**
		* One window's reading, toned independently of its sibling.
		*
		* The concentric style names its windows with position alone (outer = 5h,
		* inner = week), exactly like the reference pill: the unit words live in the
		* aria label and the panel, not in the dock row where several chips compete
		* for width.
		*/
		function Reading({ item }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: "ogq-reading",
				"data-tone": item.tone,
				children: [String(Math.round(item.percent)), "%"]
			});
		}
		/**
		* Go usage windows, ambient on the composer's stats row.
		* @param props - readers, translate function, and the mounted Session id.
		* @returns the chip and, while open, the portalled panel.
		*/
		function UsageChip({ t, readUsage, readSessionUsage, readFree, sessionId }) {
			const { snapshot: usageSnapshot, refreshing: usageRefreshing, refresh: refreshUsage } = useUsage(readUsage);
			const { snapshot: freeSnapshot, refreshing: freeRefreshing, refresh: refreshFree } = useFreeModels(readFree);
			const view = describeUsage(usageSnapshot, t);
			const freeView = describeFree(freeSnapshot, t);
			const ackKey = freeSnapshot === null ? "" : freeSnapshot.newFree.map((model) => model.id).sort().join(",");
			const panel = usePanel();
			const session = useSessionUsage(readSessionUsage, sessionId, panel.open);
			const sessionView = sessionId !== void 0 && sessionId !== "" ? describeSession(session, t) : {
				state: "unavailable",
				rows: [],
				notes: [t("session.unavailable")],
				tone: "muted"
			};
			react.useEffect(() => {
				if (!panel.open) return;
				if (ackKey === "") return;
				Promise.resolve().then(() => readFree(true, true)).catch(() => {});
			}, [
				panel.open,
				ackKey,
				readFree
			]);
			const refreshAll = react.useCallback(() => {
				refreshUsage();
				refreshFree();
			}, [refreshUsage, refreshFree]);
			const rolling = view.windows.find((window) => window.key === "rolling");
			const weekly = view.windows.find((window) => window.key === "weekly");
			const monthly = view.windows.find((window) => window.key === "monthly");
			const rings = view.state === "ok" && rolling !== void 0 && weekly !== void 0;
			const watchedFree = freeView.watched.some((model) => model.free);
			const freeAlert = watchedFree ? t("free.badge") : freeView.newIds.size > 0 ? `+${String(freeView.newIds.size)}` : null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				ref: panel.anchorRef,
				className: "ogq-chip",
				"data-tone": view.tone,
				"data-stale": view.stale ? "true" : "false",
				"data-opencode-usage": view.tone,
				"data-opencode-free": watchedFree ? "true" : "false",
				"aria-haspopup": "dialog",
				"aria-expanded": panel.open,
				"aria-label": `${view.headline}: ${view.label}`,
				title: view.label,
				onClick: panel.toggle,
				children: [
					rings ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConcentricRings, {
						rolling,
						weekly
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(GaugeIcon, {}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "ogq-label",
						children: rings ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Reading, { item: rolling }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "ogq-sep",
								children: "/"
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Reading, { item: weekly })
						] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "ogq-state-label",
							children: view.label
						})
					}),
					view.monthlyAlert && monthly !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "ogq-month-alert",
						"data-tone": monthly.tone,
						title: `${t("usage.monthly")} ${String(Math.round(monthly.percent))}%`,
						children: [
							t("usage.monthlyShort"),
							String(Math.round(monthly.percent)),
							"%"
						]
					}) : null,
					view.stale ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "ogq-stale",
						title: t("usage.staleShort"),
						children: t("usage.staleShort")
					}) : null,
					!view.monthlyAlert && !view.stale && freeAlert !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "ogq-free-badge",
						children: freeAlert
					}) : null
				]
			}), panel.open && panel.placement !== null ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(QuotaPanel, {
				view,
				sessionView,
				freeView,
				placement: panel.placement,
				panelRef: panel.panelRef,
				refreshing: usageRefreshing || freeRefreshing,
				onRefresh: refreshAll,
				t
			}), document.body) : null] });
		}
		// opencode-go-quota/src/client.tsx
		/** Locale namespace owned by this bundle. */
		const NS = "opencodeGoQuota";
		/**
		* Exact routes this bundle's Host half answers, posted relative to the page so
		* a mount prefix keeps working. The carrier authenticates them with the page's
		* own session; the responses are JSON.
		*/
		const USAGE_ROUTE = "api/opencode-go-quota/usage";
		const SESSION_ROUTE = "api/opencode-go-quota/session";
		const FREE_ROUTE = "api/opencode-go-quota/free";
		/** A stalled Host read must not freeze the panel's refresh loop. */
		const CLIENT_REQUEST_TIMEOUT_MS = 15e3;
		const ja = {
			"usage.loading": "OpenCode 読み込み中",
			"usage.unconfigured": "OpenCode 未設定",
			"usage.error": "OpenCode 取得失敗",
			"usage.stale": "OpenCode {label} (更新失敗)",
			"usage.label": "5h {rolling}% / 週 {weekly}% / 月 {monthly}%",
			"usage.monthlyShort": "月",
			"usage.staleShort": "更新失敗",
			"usage.refresh": "更新",
			"usage.refreshing": "更新中…",
			"usage.title": "OpenCode Go 使用量",
			"usage.titleUnconfigured": "OpenCode Go の使用量は取得できません",
			"usage.titleError": "OpenCode Go の使用量を取得できませんでした",
			"usage.envNote": "GoのAPIキーを {env} （資格情報ストアまたは環境変数）に設定すると表示されます。",
			"usage.rolling": "5時間ウィンドウ",
			"usage.weekly": "週次",
			"usage.monthly": "月次",
			"usage.resetAt": "{time} にリセット",
			"usage.updated": "取得時刻",
			"usage.retryAfter": "{seconds} 秒後に再試行してください。",
			"usage.exhausted": "制限に達しました。フリーモデルを使うか Extra Usage を確認してください。",
			"free.title": "期間限定フリーモデル",
			"free.checked": "確認時刻",
			"free.count": "{count} 件が無料",
			"free.badge": "無料",
			"free.new": "新",
			"free.newNote": "前回確認以降に追加されたフリーモデルがあります。この一覧を開くと「新」は解除されます。",
			"free.empty": "現在フリーモデルは見つかりません。",
			"free.error": "フリーモデル一覧を取得できませんでした。",
			"free.note": "ホスト側で公開モデル一覧を定期監視しています。フリーモデルはGoの使用量を消費しません。",
			"free.nowFree": "現在無料",
			"free.nowPaid": "現在有料（入力 {price} /100万トークン）",
			"free.nowPaidUnknown": "現在有料（単価未掲載）",
			"free.historyTitle": "最近の変化",
			"free.added": "{name} が無料に",
			"free.removed": "{name} が無料でなくなりました",
			"free.historyNote": "フリーモデルの追加・終了はホストの監視で検知し、この履歴はホスト起動以降の分を記録します。",
			"free.loading": "フリーモデルを読み込み中…",
			"session.title": "このセッション",
			"session.loading": "セッション消費を読み込み中…",
			"session.missing": "このセッションの利用情報を取得できませんでした。",
			"session.unavailable": "セッションが選択されていないため利用情報を表示できません。",
			"session.error": "セッション消費を取得できませんでした。",
			"session.empty": "このセッションではまだ OpenCode Go を利用していません。",
			"session.spend": "許容量消費（推定）",
			"session.requests": "リクエスト",
			"session.requestsWithCompaction": "{requests} 回（圧縮 {compaction} 回）",
			"session.tokens": "トークン",
			"session.tokenSplit": "入力 {input} / 出力 {output}",
			"session.cache": "キャッシュ",
			"session.models": "モデル",
			"session.subtree": "合計（サブエージェント込み）",
			"session.subtreeValue": "{sessions} 件 · {spend}",
			"session.other": "他LLM利用",
			"session.otherValue": "{requests} 回 · {tokens}",
			"session.note": "OpenCode Goの公表単価による推定です。時間帯倍率（DeepSeek系・Gemini 4 Argon）はレコード時刻で反映し、他LLMとタイトル生成は含みません。",
			"session.peak": "倍率適用",
			"session.free": "無料",
			"session.unpriced": "単価が不明なモデルの利用は推定に含まれていません。",
			"session.titleNote": "タイトル生成 {count} 回はトークンがログに残らないため、推定に含まれません。",
			"session.subagentMissing": "未読込・終了済みのサブエージェント {count} 件は含まれていません。",
			"session.updated": "計測時刻",
			"session.stale": "更新に失敗しました（{time} 時点の値）",
			"session.forkNote": "フォーク元から引き継いだ利用は含みません。"
		};
		const en = {
			"usage.loading": "OpenCode loading",
			"usage.unconfigured": "OpenCode not set up",
			"usage.error": "OpenCode unavailable",
			"usage.stale": "OpenCode {label} (refresh failed)",
			"usage.label": "5h {rolling}% / wk {weekly}% / mo {monthly}%",
			"usage.monthlyShort": "mo",
			"usage.staleShort": "stale",
			"usage.refresh": "Refresh",
			"usage.refreshing": "Refreshing…",
			"usage.title": "OpenCode Go usage",
			"usage.titleUnconfigured": "OpenCode Go usage is unavailable",
			"usage.titleError": "Could not read the OpenCode Go usage",
			"usage.envNote": "Set the Go API key as {env} in the credential store or the environment to show it here.",
			"usage.rolling": "5-hour window",
			"usage.weekly": "Weekly",
			"usage.monthly": "Monthly",
			"usage.resetAt": "resets {time}",
			"usage.updated": "Read at",
			"usage.retryAfter": "Try again in {seconds} seconds.",
			"usage.exhausted": "A limit is reached; use a free model or check Extra Usage.",
			"free.title": "Limited-time free models",
			"free.checked": "Checked at",
			"free.count": "{count} free",
			"free.badge": "FREE",
			"free.new": "NEW",
			"free.newNote": "Free models appeared since your last look; opening this list clears the markers.",
			"free.empty": "No free models right now.",
			"free.error": "Could not read the free-model list.",
			"free.note": "The Host half polls the public model list. Free models do not consume the Go allowance.",
			"free.nowFree": "Free right now",
			"free.nowPaid": "Paid ({price}/Mtok input)",
			"free.nowPaidUnknown": "Paid (no published price)",
			"free.historyTitle": "Recent changes",
			"free.added": "{name} became free",
			"free.removed": "{name} is no longer free",
			"free.historyNote": "The Host watch records free-model additions and removals; the history covers this host run.",
			"free.loading": "Loading free models…",
			"session.title": "This session",
			"session.loading": "Loading session spend…",
			"session.missing": "Could not read this session’s usage.",
			"session.unavailable": "Select a session to see its usage.",
			"session.error": "Could not read session spend.",
			"session.empty": "This session has not used OpenCode Go yet.",
			"session.spend": "Allowance used (est.)",
			"session.requests": "Requests",
			"session.requestsWithCompaction": "{requests} ({compaction} compaction)",
			"session.tokens": "Tokens",
			"session.tokenSplit": "in {input} / out {output}",
			"session.cache": "Cached",
			"session.models": "Models",
			"session.subtree": "Total (with subagents)",
			"session.subtreeValue": "{sessions} sessions · {spend}",
			"session.other": "Other LLM use",
			"session.otherValue": "{requests} calls · {tokens}",
			"session.note": "Estimated from OpenCode Go’s published list prices, including time multipliers (DeepSeek rows, Gemini 4 Argon) at each record’s timestamp. Other LLMs and title generation are excluded.",
			"session.peak": "multiplied",
			"session.free": "free",
			"session.unpriced": "Usage of models without a known list price is excluded from the estimate.",
			"session.titleNote": "{count} title-generation call(s) are excluded because their tokens are not logged.",
			"session.updated": "Measured at",
			"session.stale": "Refresh failed; showing the {time} reading.",
			"session.forkNote": "Usage inherited from the fork source is excluded.",
			"session.subagentMissing": "{count} subagent session(s) were not loaded or have ended and are excluded."
		};
		const CSS = `
.ogq-chip {
  /* A track derived from the text color stays legible on the composer's pale
     light surface, where a surface token would disappear (the reference's
     --go-track fix). The fallback line above each use covers browsers without
     color-mix(). */
  --ogq-track: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  /* The dock has several chips; without this the row shaves the label instead
     of the spare space around it, and the weekly reading disappears. */
  flex: 0 0 auto;
  min-width: 0;
  max-width: 100%;
  padding: 2px 8px;
  border-radius: var(--dsw-radius-sm);
  color: var(--dsw-alias-label-secondary);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  font-variant-numeric: tabular-nums;
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  white-space: nowrap;
  appearance: none;
  background: none;
  border: 0;
  font-family: inherit;
  text-align: start;
  cursor: pointer;
}
.ogq-chip > svg:not(.ogq-rings) { width: 14px; height: 14px; flex: none; }
.ogq-rings { width: 18px; height: 18px; flex: none; transform: rotate(-90deg); }
.ogq-ring-track {
  fill: none;
  stroke: var(--dsw-alias-interactive-bg-hover);
  stroke: var(--ogq-track);
}
.ogq-ring-arc {
  fill: none;
  stroke-linecap: round;
  transition: stroke-dashoffset .25s ease, stroke .18s ease;
}
.ogq-ring-arc[data-window='rolling'] { stroke: var(--dsw-alias-state-business-primary); }
.ogq-ring-arc[data-window='weekly'] {
  stroke: var(--dsw-alias-state-success-primary, var(--dsw-alias-state-business-primary));
}
.ogq-ring-arc[data-tone='warn'] { stroke: var(--dsw-alias-state-warn-primary); }
.ogq-ring-arc[data-tone='error'] { stroke: var(--dsw-alias-state-error-primary); }
@media (hover: hover) {
  .ogq-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.ogq-chip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.ogq-chip[data-tone='muted'] { opacity: 0.8; }
.ogq-label {
  display: block;
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ogq-reading[data-tone='warn'] { color: var(--dsw-alias-state-warn-primary); }
.ogq-reading[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.ogq-sep { margin: 0 3px; color: var(--dsw-alias-label-tertiary); }
.ogq-chip[data-tone='warn'] .ogq-state-label { color: var(--dsw-alias-state-warn-primary); }
.ogq-chip[data-tone='error'] .ogq-state-label { color: var(--dsw-alias-state-error-primary); }
.ogq-month-alert {
  flex: none;
  color: var(--dsw-alias-state-warn-primary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.ogq-month-alert[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.ogq-stale { flex: none; color: var(--dsw-alias-state-warn-primary); font-size: 11px; }
.ogq-free-badge {
  flex: none;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-bg, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-state-success-primary, var(--dsw-alias-state-warn-primary));
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
}
.ogq-panel {
  --ogq-track: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  padding: 10px 16px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  /* Opaque layer: the host's menu token is translucent, and a dense quota
     card cannot afford conversation text bleeding through its bars. */
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.45;
  overflow-y: auto;
  overscroll-behavior: contain;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}
.ogq-panel:focus { outline: none; }
.ogq-panel:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
}
.ogq-panel-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.ogq-panel-head svg { width: 15px; height: 15px; flex: none; color: var(--dsw-alias-label-tertiary); }
.ogq-panel-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ogq-panel-value { margin-left: auto; font-variant-numeric: tabular-nums; }
.ogq-panel-alert {
  flex: none;
  margin-left: auto;
  color: var(--dsw-alias-state-warn-primary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
.ogq-panel-alert[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.ogq-windows { display: flex; flex-direction: column; margin-top: 2px; }
.ogq-window { padding: 8px 0; }
.ogq-window-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; line-height: 17px; }
.ogq-window-label { flex: none; color: var(--dsw-alias-label-secondary); }
.ogq-window-reset {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}
.ogq-window-percent {
  flex: none;
  width: 40px;
  text-align: right;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ogq-window-percent[data-tone='warn'] { color: var(--dsw-alias-state-warn-primary); }
.ogq-window-percent[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.ogq-bar {
  display: block;
  width: 100%;
  height: 6px;
  margin-top: 6px;
  appearance: none;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  background: var(--ogq-track);
  overflow: hidden;
  --ogq-fill: var(--dsw-alias-state-business-primary);
}
.ogq-bar::-webkit-progress-bar { background: transparent; border-radius: 999px; }
.ogq-bar::-webkit-progress-value { background: var(--ogq-fill); border-radius: 999px; }
.ogq-bar::-moz-progress-bar { background: var(--ogq-fill); border-radius: 999px; }
.ogq-bar[data-tone='warn'] { --ogq-fill: var(--dsw-alias-state-warn-primary); }
.ogq-bar[data-tone='error'] { --ogq-fill: var(--dsw-alias-state-error-primary); }
.ogq-rows {
  display: grid;
  grid-template-columns: minmax(72px, auto) minmax(0, 1fr);
  gap: 4px 16px;
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
}
.ogq-rows dt, .ogq-rows dd { min-width: 0; margin: 0; }
.ogq-rows dd { color: var(--dsw-alias-label-secondary); text-align: right; font-variant-numeric: tabular-nums; }
.ogq-note { margin: 6px 0 0; color: var(--dsw-alias-label-tertiary); }
.ogq-warning {
  margin: 8px 0 0;
  padding: 6px 8px;
  border-left: 2px solid var(--dsw-alias-state-warn-primary);
  border-radius: 0 var(--dsw-radius-sm) var(--dsw-radius-sm) 0;
  background: var(--dsw-alias-interactive-bg-hover);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.ogq-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 17px;
}
.ogq-updated { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ogq-refresh {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: none;
  color: var(--dsw-alias-state-business-primary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.ogq-refresh svg { width: 13px; height: 13px; flex: none; }
.ogq-refresh:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.ogq-refresh:disabled { opacity: 0.55; cursor: default; }
.ogq-refresh:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.ogq-session, .ogq-free { margin-top: 10px; padding-top: 8px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.ogq-session-head, .ogq-free-head { display: flex; align-items: baseline; gap: 6px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.ogq-rows-plain { margin-top: 6px; padding-top: 0; border-top: 0; }
.ogq-free-list { margin: 6px 0 0; padding: 0; list-style: none; }
.ogq-free-list li { display: flex; align-items: baseline; gap: 6px; padding: 1px 0; min-width: 0; }
.ogq-free-id { color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ogq-free-tag {
  flex: none;
  padding: 0 4px;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 600;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.ogq-free-tag[data-new='true'] { color: var(--dsw-alias-state-warn-primary); }
.ogq-watch-rows dd[data-free='true'] { color: var(--dsw-alias-state-success-primary, var(--dsw-alias-state-warn-primary)); }
.ogq-history { margin-top: 8px; }
.ogq-history-head { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.ogq-history-row .ogq-history-at { margin-left: auto; flex: none; color: var(--dsw-alias-label-tertiary); font-size: 10px; }
.ogq-history-row[data-kind='removed'] .ogq-history-text { color: var(--dsw-alias-label-tertiary); }
@media (prefers-reduced-motion: reduce) {
  .ogq-ring-arc { transition: none; }
}
@media (forced-colors: active) {
  .ogq-rings { forced-color-adjust: none; }
  .ogq-ring-track { stroke: CanvasText; opacity: 0.25; }
  .ogq-ring-arc { stroke: Highlight; }
}
${COMPOSER_DOCK_WRAP_CSS}`;
		/**
		* Abort when either the caller's signal aborts (chip unmounted) or the client
		* timeout elapses, whichever comes first.
		* @param signal - the poll's controller signal, when the caller passed one.
		* @returns the combined signal handed to `fetch`.
		*/
		function withTimeout(signal) {
			const timeout = AbortSignal.timeout(CLIENT_REQUEST_TIMEOUT_MS);
			if (signal === void 0) return timeout;
			if (typeof AbortSignal.any === "function") return AbortSignal.any([signal, timeout]);
			const controller = new AbortController();
			const abort = () => {
				controller.abort();
			};
			signal.addEventListener("abort", abort, { once: true });
			timeout.addEventListener("abort", abort, { once: true });
			return controller.signal;
		}
		/** Required services: slot registration and the dictionary registry. */
		const inject = ["slots", "locale"];
		/**
		* Browser plugin body.
		* @param ctx - client cordis context.
		*/
		function apply(ctx) {
			ctx.effect(() => {
				const style = document.createElement("style");
				style.dataset["dshPlugin"] = "@local/opencode-go-quota";
				style.textContent = CSS;
				document.head.appendChild(style);
				return () => {
					style.remove();
				};
			}, "opencode-go-quota: chip styles");
			ctx.effect(() => {
				const disposeJa = ctx.locale.register(NS, "ja", ja);
				const disposeEn = ctx.locale.register(NS, "en", en);
				return () => {
					disposeJa();
					disposeEn();
				};
			}, "opencode-go-quota: dictionaries");
			const t = ctx.locale.bind(NS);
			/**
			* Read this bundle's Host half. The routes sit below the page's
			* authenticated carrier, so the browser session cookie is the whole
			* credential and no secret reaches the browser.
			* @param force - bypass the Host cache.
			* @param signal - abort signal owned by the polling effect.
			* @returns the usage snapshot.
			*/
			const readUsage = async (force, signal) => {
				const response = await fetch(force ? `${USAGE_ROUTE}?force=1` : USAGE_ROUTE, {
					method: "GET",
					headers: { accept: "application/json" },
					credentials: "same-origin",
					cache: "no-store",
					signal: withTimeout(signal)
				});
				if (!response.ok) throw new Error(`usage route answered HTTP ${String(response.status)}`);
				const snapshot = await response.json();
				if (snapshot === null || typeof snapshot !== "object") throw new Error("usage route answered no snapshot");
				return snapshot;
			};
			/**
			* Read one Session's attributed usage from this bundle's Host half.
			* The route reads the durable log, so it also sees usage from before a
			* context compaction and from a model that is no longer selected.
			* @param sessionId - mounted Session identity.
			* @param signal - abort signal owned by the polling effect.
			* @returns the session usage snapshot.
			*/
			const readSessionUsage = async (sessionId, signal) => {
				const url = `${SESSION_ROUTE}?sessionId=${encodeURIComponent(sessionId)}`;
				const response = await fetch(url, {
					method: "GET",
					headers: { accept: "application/json" },
					credentials: "same-origin",
					cache: "no-store",
					signal: withTimeout(signal)
				});
				if (!response.ok) throw new Error(`session route answered HTTP ${String(response.status)}`);
				const snapshot = await response.json();
				if (snapshot === null || typeof snapshot !== "object") throw new Error("session route answered no snapshot");
				return snapshot;
			};
			/**
			* Read the free-model watch. `ack` folds the currently reported new models
			* into the Host's baseline.
			* @param force - refetch even inside the Host TTL.
			* @param ack - also clear the pending new-model list.
			* @param signal - abort signal owned by the polling effect.
			* @returns the free-model snapshot.
			*/
			const readFree = async (force, ack, signal) => {
				const params = new URLSearchParams();
				if (force) params.set("force", "1");
				if (ack) params.set("ack", "1");
				const query = params.toString();
				const response = await fetch(query === "" ? FREE_ROUTE : `${FREE_ROUTE}?${query}`, {
					method: "GET",
					headers: { accept: "application/json" },
					credentials: "same-origin",
					cache: "no-store",
					signal: withTimeout(signal)
				});
				if (!response.ok) throw new Error(`free route answered HTTP ${String(response.status)}`);
				const snapshot = await response.json();
				if (snapshot === null || typeof snapshot !== "object") throw new Error("free route answered no snapshot");
				return snapshot;
			};
			ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
				name: "conversation.composer.dock",
				id: "opencode-go-usage",
				order: 21,
				inject: () => ({
					readUsage,
					readSessionUsage,
					readFree,
					t
				})
			}, UsageChip));
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map