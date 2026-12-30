window.__ModuleLoader__.load({
	id: `@local/fireworks-nexus-quota`,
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
		let react_dom = require("react-dom");
		let react = require("react");
		react = __toESM(react, 1);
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
		// fireworks-nexus-quota/src/client/format.ts
		/**
		* Number and date formatting for the chip and its card.
		*
		* Every helper tolerates a missing or hostile value: the wire snapshot is
		* JSON from the Host, and a chip must render something rather than throw.
		*
		* @module @local/ollama-quota/client/format
		*/
		/**
		* Coerce to a finite number, or 0.
		* @param value - candidate.
		* @returns the number, or 0.
		*/
		function num(value) {
			return typeof value === "number" && Number.isFinite(value) ? value : 0;
		}
		/**
		* USD amount with two decimals, falling back where Intl currency is unavailable.
		* @param value - candidate amount.
		* @returns the formatted amount.
		*/
		function usd(value) {
			const amount = num(value);
			try {
				return new Intl.NumberFormat(void 0, {
					style: "currency",
					currency: "USD",
					minimumFractionDigits: 2,
					maximumFractionDigits: 2
				}).format(amount);
			} catch {
				return `$${amount.toFixed(2)}`;
			}
		}
		/**
		* Token count in compact notation, with a plain fallback.
		* @param value - candidate count.
		* @returns the formatted count.
		*/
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
		/**
		* USD with enough precision for a single session: cents above one dollar,
		* four decimals for smaller amounts so a short chat does not read $0.00.
		* @param value - candidate amount.
		* @returns the formatted amount.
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
		/**
		* Short local date for a documented UTC timestamp, or the raw text when unparsable.
		* @param iso - timestamp from the wire.
		* @returns the short date, or the input.
		*/
		function shortDate(iso) {
			if (typeof iso !== "string") return "—";
			const at = Date.parse(iso);
			if (!Number.isFinite(at)) return iso;
			try {
				return new Date(at).toLocaleDateString(void 0, {
					month: "short",
					day: "numeric"
				});
			} catch {
				return new Date(at).toISOString().slice(0, 10);
			}
		}
		/**
		* Local clock time for an epoch millisecond reading.
		* @param at - epoch milliseconds.
		* @returns the local time.
		*/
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
		// fireworks-nexus-quota/src/client/describe.ts
		/**
		* Narrow an untrusted value to a plain record.
		* @param value - candidate.
		* @returns the record, or undefined.
		*/
		function asRecord(value) {
			return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
		}
		/**
		* Coerce to a finite number, or undefined.
		* @param value - candidate.
		* @returns the number, or undefined.
		*/
		function finite(value) {
			return typeof value === "number" && Number.isFinite(value) ? value : void 0;
		}
		/**
		* Clamp a percentage into 0–100.
		* @param value - candidate percentage.
		* @returns the clamped value.
		*/
		function clampPercent(value) {
			return Math.min(100, Math.max(0, value));
		}
		/**
		* A percentage with at most one decimal, without a trailing `.0`.
		* @param value - percentage.
		* @returns the formatted percentage.
		*/
		function percentText(value) {
			const rounded = Math.round(value * 10) / 10;
			return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
		}
		/**
		* Human plan name from Fireworks's enum-like tier.
		* @param tier - `PRO`, `TEAMS`, `ENTERPRISE`, ...
		* @returns the display name.
		*/
		function planLabel(tier) {
			if (typeof tier !== "string" || tier.trim() === "") return "—";
			const key = tier.trim().toUpperCase();
			return {
				PRO: "Pro",
				MAX: "Max",
				ULTRA: "Ultra",
				TEAM: "Team",
				TEAMS: "Team",
				ENTERPRISE: "Enterprise"
			}[key] ?? `${key.charAt(0)}${key.slice(1).toLowerCase()}`;
		}
		/**
		* A reset timestamp as local time, with a date when asked.
		* @param iso - timestamp from the wire.
		* @param withDate - include the short date.
		* @returns the formatted time, or `—` when unreadable.
		*/
		function resetText(iso, withDate) {
			if (typeof iso !== "string") return "—";
			const at = Date.parse(iso);
			if (!Number.isFinite(at)) return iso;
			return withDate ? shortDate(iso) : clockTime(at);
		}
		/**
		* Fold one wire snapshot into the chip's label, tone, and card content.
		* @param snapshot - the Host half's balance answer.
		* @param t - namespace translate function.
		* @returns display parts: headline, chip label, rows, note, and bar ratio.
		*/
		function describeBalance(snapshot, t) {
			const wire = asRecord(snapshot);
			if (wire === void 0 || typeof wire["state"] !== "string") {
				const label = t("balance.loading");
				return {
					label,
					fullLabel: label,
					headline: t("balance.title"),
					tone: "muted",
					rows: [],
					note: null,
					bar: null,
					updatedAt: null
				};
			}
			const balance = wire["balance"];
			const error = wire["error"];
			const fetchedAt = typeof wire["fetchedAt"] === "number" ? wire["fetchedAt"] : void 0;
			const updatedAt = fetchedAt === void 0 ? null : clockTime(fetchedAt);
			const failure = asRecord(error);
			const failureNote = failure !== void 0 && typeof failure["message"] === "string" ? failure["message"] : null;
			if (wire["state"] === "unconfigured") {
				const label = t("balance.unconfigured");
				return {
					label,
					fullLabel: label,
					headline: t("balance.titleUnconfigured"),
					tone: "muted",
					rows: [],
					note: t("balance.envNote", { env: String(wire["apiKeyEnv"] ?? "FIREWORKS_API_KEY") }),
					bar: null,
					updatedAt: null
				};
			}
			const reading = asRecord(balance);
			const monthly = asRecord(reading?.["monthly"]);
			const session = asRecord(reading?.["session"]);
			if (reading === void 0 || monthly === void 0 || session === void 0) {
				const label = t("balance.error");
				return {
					label,
					fullLabel: label,
					headline: t("balance.titleError"),
					tone: "error",
					rows: [],
					note: failureNote,
					bar: null,
					updatedAt
				};
			}
			const monthlyUsed = clampPercent(num(monthly["usedPercent"]));
			const sessionUsed = clampPercent(num(session["usedPercent"]));
			const monthlyRemaining = clampPercent(100 - monthlyUsed);
			const sessionRemaining = clampPercent(100 - sessionUsed);
			const plan = asRecord(reading["plan"]);
			const rows = [
				[t("balance.plan"), planLabel(plan?.["tier"])],
				[t("balance.monthly"), `${t("balance.usedRemaining", {
					used: percentText(monthlyUsed),
					remaining: percentText(monthlyRemaining)
				})} · ${t("balance.resets", { time: resetText(monthly["endTime"], true) })}`],
				[t("balance.session"), `${t("balance.usedRemaining", {
					used: percentText(sessionUsed),
					remaining: percentText(sessionRemaining)
				})} · ${t("balance.resets", { time: resetText(session["endTime"], false) })}`]
			];
			const periodStart = typeof monthly["startTime"] === "string" ? monthly["startTime"] : null;
			const periodEnd = typeof monthly["endTime"] === "string" ? monthly["endTime"] : null;
			if (periodStart !== null && periodEnd !== null) rows.push([t("balance.period"), `${shortDate(periodStart)} – ${shortDate(periodEnd)}`]);
			const spend = asRecord(reading["spend"]);
			const spendError = asRecord(reading["spendError"]);
			if (spend !== void 0) {
				rows.push([t("balance.spend"), usd(spend["actualUsd"])]);
				const fraction = finite(spend["savingsFraction"]) ?? null;
				const savings = usd(spend["savingsUsd"]);
				rows.push([t("balance.savings"), fraction === null ? savings : t("balance.savingsValue", {
					amount: savings,
					percent: String(Math.round(fraction * 100))
				})]);
				const cache = finite(spend["cacheHitFraction"]) ?? null;
				if (cache !== null) rows.push([t("balance.cache"), `${String(Math.round(cache * 100))}%`]);
				rows.push([t("balance.tokens"), t("balance.tokenSplit", {
					input: formatTokens(spend["inputTokens"]),
					cached: formatTokens(spend["cacheReadTokens"]),
					output: formatTokens(spend["outputTokens"])
				})]);
			} else if (spendError !== void 0) rows.push([t("balance.savings"), t("balance.savingsUnavailable")]);
			const label = t("balance.chip", {
				monthly: String(Math.round(monthlyRemaining)),
				session: String(Math.round(sessionRemaining))
			});
			const spendFailureNote = spendError !== void 0 && typeof spendError["message"] === "string" ? spendError["message"] : null;
			return {
				label,
				fullLabel: label,
				headline: t("balance.title"),
				tone: wire["stale"] === true ? "warn" : Math.min(monthlyRemaining, sessionRemaining) <= 10 ? "warn" : "ok",
				rows,
				note: failureNote ?? spendFailureNote,
				bar: monthlyRemaining / 100,
				updatedAt
			};
		}
		/**
		* Fold the Host's attributed Session usage into card rows.
		*
		* The direct figures cover this Session's own log, including records written
		* before a context compaction; the subtree figures add live subagent
		* Sessions. Other providers are listed separately and never folded into the
		* Fireworks spend.
		*
		* @param snapshot - the Host half's session answer, or null before the first read.
		* @param t - namespace translate function.
		* @returns state, rows, and explanatory notes.
		*/
		function describeSession(snapshot, t) {
			const wire = asRecord(snapshot);
			if (wire === void 0) return {
				state: "loading",
				rows: [],
				notes: [t("session.loading")]
			};
			if (wire["state"] === "missing") return {
				state: "missing",
				rows: [],
				notes: [t("session.missing")]
			};
			const direct = asRecord(wire["direct"]);
			if (wire["state"] !== "ok" || direct === void 0) return {
				state: "error",
				rows: [],
				notes: [t("session.error")]
			};
			const subtree = asRecord(wire["subtree"]) ?? direct;
			const used = num(direct["requests"]) + num(direct["compactionRequests"]);
			const otherCalls = num(subtree["otherRequests"]) + num(subtree["otherCompactionRequests"]);
			const titleCalls = num(subtree["titleRequests"]);
			if (used === 0 && otherCalls === 0 && titleCalls === 0) return {
				state: "empty",
				rows: [],
				notes: [t("session.empty")]
			};
			const rows = [];
			const spend = used > 0 && typeof direct["estimatedUsd"] === "number" ? `~${usdCost(direct["estimatedUsd"])}` : "—";
			rows.push([t("session.spend"), spend]);
			rows.push([t("session.requests"), num(direct["compactionRequests"]) > 0 ? t("session.requestsWithCompaction", {
				requests: String(num(direct["requests"])),
				compaction: String(num(direct["compactionRequests"]))
			}) : String(num(direct["requests"]))]);
			rows.push([t("session.tokens"), t("session.tokenSplit", {
				input: formatTokens(direct["inputTokens"]),
				output: formatTokens(direct["outputTokens"])
			})]);
			const cached = num(direct["cacheReadTokens"]) + num(direct["cacheWriteTokens"]);
			if (cached > 0) rows.push([t("session.cache"), formatTokens(cached)]);
			const models = Array.isArray(direct["models"]) ? [...new Set(direct["models"].flatMap((model) => {
				const name = asRecord(model)?.["model"];
				return typeof name === "string" && name !== "unknown" ? [name] : [];
			}))] : [];
			if (models.length > 0) {
				const shown = models.slice(0, 3);
				const suffix = models.length > shown.length ? ` +${String(models.length - shown.length)}` : "";
				rows.push([t("session.models"), `${shown.join(", ")}${suffix}`]);
			}
			if (num(subtree["subagentSessions"]) > 0) rows.push([t("session.subtree"), t("session.subtreeValue", {
				sessions: String(num(subtree["subagentSessions"])),
				spend: typeof subtree["estimatedUsd"] === "number" ? `~${usdCost(subtree["estimatedUsd"])}` : "—"
			})]);
			if (otherCalls > 0) rows.push([t("session.other"), t("session.otherValue", {
				requests: String(otherCalls),
				tokens: formatTokens(subtree["otherTokens"])
			})]);
			const generatedAt = finite(wire["generatedAt"]);
			if (generatedAt !== void 0) rows.push([t("session.updated"), clockTime(generatedAt)]);
			const notes = [t("session.note")];
			if (wire["stale"] === true) {
				const at = generatedAt === void 0 ? "—" : clockTime(generatedAt);
				notes.unshift(t("session.stale", { time: at }));
			}
			if (wire["forked"] === true || num(wire["inheritedEventCount"]) > 0) notes.push(t("session.forkNote"));
			if (num(subtree["unpricedRequests"]) > 0) notes.push(t("session.unpriced"));
			if (titleCalls > 0) notes.push(t("session.titleNote", { count: String(titleCalls) }));
			if (num(subtree["missingSessions"]) > 0) notes.push(t("session.subagentMissing", { count: String(num(subtree["missingSessions"])) }));
			return {
				state: "ok",
				rows,
				notes
			};
		}
		// fireworks-nexus-quota/src/client/hooks.ts
		/**
		* Polling and panel placement for the quota chip.
		*
		* The chip asks for a fresh balance once a minute (the Host cache is shared,
		* so several mounted chips still cost one upstream read), and the open card
		* re-reads the Session every ten seconds while the agent works. Both readers
		* are injected by the plugin body, so these hooks never touch `fetch`
		* themselves.
		*
		* @module @local/ollama-quota/client/hooks
		*/
		/** How often a mounted chip asks for a fresh reading; the Host cache is shared. */
		const POLL_MS = 6e4;
		/** How often an open panel re-reads the Session while the agent is working. */
		const SESSION_POLL_MS = 1e4;
		/** Elements that keep their own focus when a press lands on them. */
		const FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable=\"true\"], [contenteditable=\"\"], [tabindex]:not([tabindex=\"-1\"])";
		/** Message of an unknown thrown value. */
		function messageOf(error) {
			if (error instanceof Error) return error.message;
			return String(error);
		}
		/**
		* Ask the Host half for the balance, once per poll interval so a transient
		* failure heals without a page reload. A manual refresh aborts the wait for
		* the next interval, forces the Host cache, and restarts the cadence from the
		* new answer.
		*
		* @param readBalance - injected reader.
		* @returns the latest snapshot, its in-flight state, and refresh.
		*/
		function useBalance(readBalance) {
			const [snapshot, setSnapshot] = react.useState(null);
			const [refreshing, setRefreshing] = react.useState(false);
			const [tick, setTick] = react.useState(0);
			const forceNext = react.useRef(false);
			react.useEffect(() => {
				let cancelled = false;
				let timer = null;
				const poll = () => {
					const force = forceNext.current;
					forceNext.current = false;
					setRefreshing(true);
					Promise.resolve().then(() => readBalance(force)).then((next) => {
						if (!cancelled) setSnapshot(next);
					}).catch((error) => {
						if (cancelled) return;
						setSnapshot({
							state: "error",
							balance: null,
							fetchedAt: null,
							error: { message: messageOf(error) }
						});
					}).then(() => {
						if (cancelled) return;
						setRefreshing(false);
						timer = setTimeout(poll, POLL_MS);
					});
				};
				poll();
				return () => {
					cancelled = true;
					if (timer !== null) clearTimeout(timer);
				};
			}, [readBalance, tick]);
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
		* Read the current Session's attributed usage while the card is open.
		* Polling covers live turns, tool logs, model switches, and compaction
		* without making the card depend on any one transcript event.
		* @param readUsage - injected host reader.
		* @param sessionId - the mounted Session identity.
		* @param active - whether the card is open.
		* @returns the latest host snapshot, or null before the first read.
		*/
		function useSessionUsage(readUsage, sessionId, active) {
			const [snapshot, setSnapshot] = react.useState(null);
			const loadedSession = react.useRef(null);
			react.useEffect(() => {
				if (typeof readUsage !== "function" || typeof sessionId !== "string" || sessionId === "") {
					loadedSession.current = null;
					setSnapshot(null);
					return;
				}
				if (loadedSession.current !== sessionId) {
					loadedSession.current = sessionId;
					setSnapshot(null);
				}
				let cancelled = false;
				let timer = null;
				const poll = () => {
					Promise.resolve().then(() => readUsage(sessionId)).then((next) => {
						if (!cancelled) setSnapshot(next);
					}).catch((error) => {
						if (cancelled) return;
						setSnapshot((previous) => {
							const record = typeof previous === "object" && previous !== null ? previous : void 0;
							return record !== void 0 && record["state"] === "ok" ? {
								...record,
								stale: true
							} : {
								state: "error",
								direct: null,
								error: { message: messageOf(error) }
							};
						});
					}).then(() => {
						if (!cancelled && active) timer = setTimeout(poll, SESSION_POLL_MS);
					});
				};
				poll();
				return () => {
					cancelled = true;
					if (timer !== null) clearTimeout(timer);
				};
			}, [
				active,
				readUsage,
				sessionId
			]);
			return snapshot;
		}
		/**
		* The chip's open state plus its placement. The card anchors above the chip
		* and closes on Escape or an outside press. It deliberately does not close on
		* scroll: agent replies and tool logs scroll the transcript while the user is
		* reading the card, and that must not dismiss it.
		* @returns open state, placement, toggle, and the two refs.
		*/
		function usePanel() {
			const anchorRef = react.useRef(null);
			const panelRef = react.useRef(null);
			const [open, setOpen] = react.useState(false);
			const [placement, setPlacement] = react.useState(null);
			/** Re-anchor the fixed card above the chip after a layout change. */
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
			/** Return focus to the trigger when the card closes under the keyboard. */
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
					if (target instanceof Node && panelRef.current?.contains(target)) return;
					if (target instanceof Node && anchorRef.current?.contains(target)) return;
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
		// fireworks-nexus-quota/src/client/panel.tsx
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
		/** A spark glyph, drawn from the current text color. */
		function NexusIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z",
					stroke: "currentColor",
					strokeWidth: 1.2,
					strokeLinejoin: "round"
				})
			});
		}
		/**
		* One description list of `label → value` rows.
		* @param props - rows and the key prefix that keeps React pairs unique.
		* @returns the list, or null without rows.
		*/
		function RowList({ rows, prefix, className }) {
			if (rows.length === 0) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dl", {
				className,
				children: rows.flatMap((row, index) => [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("dt", { children: row[0] }, `${prefix}-label-${String(index)}`), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("dd", { children: row[1] }, `${prefix}-value-${String(index)}`)])
			});
		}
		/**
		* The card's session block: attributed spend, tokens, and scope notes.
		* @param props - the described session view and the translate function.
		* @returns the section.
		*/
		function SessionSection({ view, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "nq-session",
				"data-nexus-session": view.state,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "nq-session-head",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "nq-panel-title",
							children: t("session.title")
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RowList, {
						rows: view.rows,
						prefix: "session",
						className: "nq-rows nq-rows-plain"
					}),
					view.notes.map((note, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "nq-note",
						children: note
					}, `session-note-${String(index)}`))
				]
			});
		}
		/**
		* The opened card body. The chip portals it into `document.body`.
		* @param props - balance view, session view, placement, card ref, translate function.
		* @returns the card.
		*/
		function BalancePanel({ view, sessionView, placement, panelRef, refreshing, onRefresh, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: panelRef,
				className: "nq-panel",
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
						className: "nq-panel-head",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NexusIcon, {}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "nq-panel-title",
								children: view.headline
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "nq-panel-value",
								children: view.fullLabel
							})
						]
					}),
					view.bar !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "nq-bar",
						"data-tone": view.tone,
						role: "progressbar",
						"aria-label": t("balance.monthly"),
						"aria-valuemin": 0,
						"aria-valuemax": 100,
						"aria-valuenow": Math.round(view.bar * 100),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "nq-bar-fill",
							style: { width: `${String(Math.round(view.bar * 100))}%` }
						})
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RowList, {
						rows: view.rows,
						prefix: "label",
						className: "nq-rows"
					}),
					view.note !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "nq-note",
						children: view.note
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "nq-actions",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "nq-updated",
							children: [
								t("balance.updated"),
								" ",
								view.updatedAt ?? "—"
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "nq-refresh",
							onClick: onRefresh,
							disabled: refreshing,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t(refreshing ? "balance.refreshing" : "balance.refresh") })]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SessionSection, {
						view: sessionView,
						t
					})
				]
			});
		}
		// fireworks-nexus-quota/src/client/chip.tsx
		/**
		* Fireworks Nexus plan usage, ambient on the composer's dock.
		* @param props - slot shares, the two readers, and the translate function.
		* @returns the chip and, while open, the portalled card.
		*/
		function BalanceChip({ t, readBalance, readSessionUsage, sessionId }) {
			const { snapshot, refreshing, refresh } = useBalance(readBalance);
			const view = describeBalance(snapshot, t);
			const panel = usePanel();
			const session = useSessionUsage(readSessionUsage, sessionId, panel.open);
			const sessionView = sessionId === "" ? {
				state: "unavailable",
				rows: [],
				notes: [t("session.unavailable")]
			} : describeSession(session, t);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				ref: panel.anchorRef,
				className: "nq-chip",
				"data-tone": view.tone,
				"data-nexus-balance": view.tone,
				"aria-haspopup": "dialog",
				"aria-expanded": panel.open,
				"aria-label": `${view.headline}: ${view.fullLabel}`,
				title: view.fullLabel,
				onClick: panel.toggle,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(NexusIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: "nq-label",
					children: view.label
				})]
			}), panel.open && panel.placement !== null ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BalancePanel, {
				view,
				sessionView,
				placement: panel.placement,
				panelRef: panel.panelRef,
				refreshing,
				onRefresh: refresh,
				t
			}), document.body) : null] });
		}
		// fireworks-nexus-quota/src/client/locale.ts
		/**
		* The chip's copy, and the one declaration of its locale namespace.
		*
		* `ja` owns the key set; `en` is typed against it, so a key added to one
		* dictionary without the other is a compile error. The namespace name stays
		* `fireworksNexusQuota`, matching the registration in the browser entry and
		* the package's locale metadata.
		*
		* @module @local/fireworks-nexus-quota/client/locale
		*/
		/** Dictionaries' shared key set, driven by the Japanese copy. */
		const ja = {
			"balance.loading": "Nexus 読み込み中",
			"balance.unconfigured": "Nexus 未設定",
			"balance.error": "Nexus 取得失敗",
			"balance.title": "Fireworks Nexus 使用量",
			"balance.titleUnconfigured": "Fireworks Nexus の使用量は取得できません",
			"balance.titleError": "Fireworks Nexus の使用量を取得できませんでした",
			"balance.envNote": "APIキーを環境変数 {env} に設定すると表示されます。",
			"balance.chip": "月 {monthly}% / 5h {session}%",
			"balance.plan": "プラン",
			"balance.monthly": "今月",
			"balance.session": "5時間",
			"balance.usedRemaining": "{used}% 使用 / 残り {remaining}%",
			"balance.resets": "リセット {time}",
			"balance.period": "対象期間",
			"balance.spend": "実費",
			"balance.savings": "節約額",
			"balance.savingsValue": "{amount} ({percent}%)",
			"balance.cache": "キャッシュヒット",
			"balance.tokens": "トークン",
			"balance.tokenSplit": "入力 {input} / キャッシュ {cached} / 出力 {output}",
			"balance.updated": "取得時刻",
			"balance.refresh": "更新",
			"balance.refreshing": "更新中…",
			"balance.retryAfter": "{seconds} 秒後に再試行してください。",
			"balance.savingsUnavailable": "節約額は取得できません",
			"session.title": "このセッション",
			"session.loading": "セッション消費を読み込み中…",
			"session.missing": "このセッションの利用情報を取得できませんでした。",
			"session.unavailable": "セッションが選択されていないため利用情報を表示できません。",
			"session.error": "セッション消費を取得できませんでした。",
			"session.empty": "このセッションではまだ Fireworks Nexus を利用していません。",
			"session.spend": "推定消費",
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
			"session.note": "Fireworks の公表単価による概算です。コンテキスト圧縮前の利用を含み、他LLMとタイトル生成は推定消費に含みません。",
			"session.unpriced": "単価が不明なモデルの利用は推定に含まれていません。",
			"session.titleNote": "タイトル生成 {count} 回はトークンがログに残らないため、推定に含まれません。",
			"session.subagentMissing": "未読込・終了済みのサブエージェント {count} 件は含まれていません。",
			"session.updated": "計測時刻",
			"session.stale": "更新に失敗しました（{time} 時点の値）",
			"session.forkNote": "フォーク元から引き継いだ利用は含みません。"
		};
		/** English copy, complete against {@link QuotaTextKey}. */
		const en = {
			"balance.loading": "Nexus loading",
			"balance.unconfigured": "Nexus not set up",
			"balance.error": "Nexus unavailable",
			"balance.title": "Fireworks Nexus usage",
			"balance.titleUnconfigured": "Fireworks Nexus usage is unavailable",
			"balance.titleError": "Could not read Fireworks Nexus usage",
			"balance.envNote": "Set the API key in the {env} environment variable to show it here.",
			"balance.chip": "month {monthly}% / 5h {session}%",
			"balance.plan": "Plan",
			"balance.monthly": "This month",
			"balance.session": "5-hour",
			"balance.usedRemaining": "{used}% used / {remaining}% left",
			"balance.resets": "Resets {time}",
			"balance.period": "Period",
			"balance.spend": "Actual spend",
			"balance.savings": "Estimated savings",
			"balance.savingsValue": "{amount} ({percent}%)",
			"balance.cache": "Cache hit",
			"balance.tokens": "Tokens",
			"balance.tokenSplit": "in {input} / cached {cached} / out {output}",
			"balance.updated": "Read at",
			"balance.refresh": "Refresh",
			"balance.refreshing": "Refreshing…",
			"balance.retryAfter": "Try again in {seconds} seconds.",
			"balance.savingsUnavailable": "Savings unavailable",
			"session.title": "This session",
			"session.loading": "Loading session spend…",
			"session.missing": "Could not read this session’s usage.",
			"session.unavailable": "Select a session to see its usage.",
			"session.error": "Could not read session spend.",
			"session.empty": "This session has not used Fireworks Nexus yet.",
			"session.spend": "Estimated spend",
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
			"session.note": "Estimated from Fireworks’s published list prices. Includes pre-compaction usage; other LLMs and title generation are excluded.",
			"session.unpriced": "Usage of models without a known list price is excluded from the estimate.",
			"session.titleNote": "{count} title-generation call(s) are excluded because their tokens are not logged.",
			"session.updated": "Measured at",
			"session.stale": "Refresh failed; showing the {time} reading.",
			"session.forkNote": "Usage inherited from the fork source is excluded.",
			"session.subagentMissing": "{count} subagent session(s) were not loaded or have ended and are excluded."
		};
		/** Locale namespace owned by this bundle. */
		const NS = "fireworksNexusQuota";
		// fireworks-nexus-quota/src/client.tsx
		/** Exact route this bundle's Host half answers, posted relative to the page. */
		const ROUTE = "api/fireworks-nexus-quota/balance";
		/** Exact route the Host half answers for one Session's attributed usage. */
		const SESSION_ROUTE = "api/fireworks-nexus-quota/session";
		/** A stalled Host read must not freeze the chip's or the card's refresh loop. */
		const CLIENT_REQUEST_TIMEOUT_MS = 15e3;
		const CSS = `
.nq-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  /* The dock has several chips; never shave the credit label to fit. */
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
.nq-chip svg { width: 14px; height: 14px; flex: none; }
@media (hover: hover) {
  .nq-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.nq-chip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.nq-chip[data-tone='warn'] { color: var(--dsw-alias-state-warn-primary); }
.nq-chip[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.nq-chip[data-tone='muted'] { color: var(--dsw-alias-label-secondary); opacity: 0.75; }
.nq-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.nq-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  padding: 10px 16px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  /* Opaque layer: the host's menu token is translucent, and a dense balance
     card cannot afford conversation text bleeding through its bar. */
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.45;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* A scrollbar appearing after the Session read lands must not reflow the
     card's content width. */
  scrollbar-gutter: stable;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}
.nq-panel:focus { outline: none; }
.nq-panel:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.nq-panel-head { display: flex; align-items: center; gap: 6px; min-height: 30px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.nq-panel-head svg { width: 15px; height: 15px; flex: none; color: var(--dsw-alias-label-tertiary); }
.nq-panel-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nq-panel-value { margin-left: auto; font-variant-numeric: tabular-nums; }
.nq-bar {
  height: 6px;
  margin: 10px 0 2px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);
  overflow: hidden;
}
.nq-bar-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); }
.nq-bar[data-tone='warn'] .nq-bar-fill { background: var(--dsw-alias-state-warn-primary); }
.nq-bar[data-tone='error'] .nq-bar-fill { background: var(--dsw-alias-state-error-primary); }
.nq-actions {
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
.nq-updated { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nq-refresh {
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
.nq-refresh svg { width: 13px; height: 13px; flex: none; }
.nq-refresh:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.nq-refresh:disabled { opacity: 0.55; cursor: default; }
.nq-refresh:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.nq-rows {
  display: grid;
  grid-template-columns: minmax(72px, auto) minmax(0, 1fr);
  gap: 4px 16px;
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
}
.nq-rows dt, .nq-rows dd { min-width: 0; margin: 0; }
.nq-rows dd { color: var(--dsw-alias-label-secondary); text-align: right; font-variant-numeric: tabular-nums; }
.nq-note { margin: 8px 0 0; color: var(--dsw-alias-label-tertiary); }
.nq-session {
  box-sizing: border-box;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
/* The Session read arrives after the card opens. Reserve the block's loaded
   height while it is loading so the card does not grow under the pointer. */
.nq-session[data-nexus-session='loading'] { min-height: 260px; }
.nq-session-head { display: flex; align-items: baseline; gap: 6px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.nq-rows-plain { margin-top: 6px; padding-top: 0; border-top: 0; }
${COMPOSER_DOCK_WRAP_CSS}`;
		/**
		* Read this bundle's Host half. The route sits below the page's authenticated
		* carrier, so the browser session cookie is the whole credential.
		* @param force - bypass the Host cache, subject to the Host's force cooldown.
		* @returns the balance snapshot, unvalidated.
		*/
		const readBalance = async (force) => {
			const response = await fetch(force ? `${ROUTE}?force=1` : ROUTE, {
				method: "GET",
				headers: { accept: "application/json" },
				credentials: "same-origin",
				cache: "no-store",
				signal: AbortSignal.timeout(CLIENT_REQUEST_TIMEOUT_MS)
			});
			if (!response.ok) throw new Error(`balance route answered HTTP ${String(response.status)}`);
			const snapshot = await response.json();
			if (snapshot === null || typeof snapshot !== "object") throw new Error("balance route answered no snapshot");
			return snapshot;
		};
		/**
		* Read one Session's attributed usage from this bundle's Host half. The route
		* reads the durable log, so it also sees usage from before a context
		* compaction and from a model that is no longer selected.
		* @param sessionId - mounted Session identity.
		* @returns the session usage snapshot, unvalidated.
		*/
		const readSessionUsage = async (sessionId) => {
			const url = `${SESSION_ROUTE}?sessionId=${encodeURIComponent(sessionId)}`;
			const response = await fetch(url, {
				method: "GET",
				headers: { accept: "application/json" },
				credentials: "same-origin",
				cache: "no-store",
				signal: AbortSignal.timeout(CLIENT_REQUEST_TIMEOUT_MS)
			});
			if (!response.ok) throw new Error(`session route answered HTTP ${String(response.status)}`);
			const snapshot = await response.json();
			if (snapshot === null || typeof snapshot !== "object") throw new Error("session route answered no snapshot");
			return snapshot;
		};
		/** Required services: the contribution registry and the locale face. */
		const inject = ["slots", "locale"];
		/**
		* Client plugin body: install the stylesheet and dictionaries, then register
		* the chip into the composer's dock.
		* @param ctx - owning client context.
		*/
		function apply(ctx) {
			ctx.effect(() => {
				const style = document.createElement("style");
				style.dataset["dshPlugin"] = "@local/fireworks-nexus-quota";
				style.textContent = CSS;
				document.head.appendChild(style);
				return () => {
					style.remove();
				};
			}, "fireworks-nexus-quota: chip styles");
			ctx.effect(() => {
				const disposeJa = ctx.locale.register(NS, "ja", ja);
				const disposeEn = ctx.locale.register(NS, "en", en);
				return () => {
					disposeEn();
					disposeJa();
				};
			}, "fireworks-nexus-quota: dictionaries");
			ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
				name: "conversation.composer.dock",
				id: "fireworks-nexus-usage",
				order: 22,
				locale: NS,
				inject: () => ({
					readBalance,
					readSessionUsage
				})
			}, BalanceChip));
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map