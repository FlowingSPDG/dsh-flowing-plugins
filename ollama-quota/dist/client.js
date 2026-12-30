window.__ModuleLoader__.load({
	id: `@local/ollama-quota`,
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
		// ollama-quota/src/client/format.ts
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
		// ollama-quota/src/client/describe.ts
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
					note: t("balance.envNote", { env: String(wire["apiKeyEnv"] ?? "OLLAMA_CLOUD_API_KEY") }),
					bar: null,
					updatedAt: null
				};
			}
			const reading = asRecord(balance);
			if (reading === void 0) {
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
			const purchased = usd(reading["purchasedUsd"]);
			if (reading["kind"] === "usd") {
				const remaining = usd(reading["includedRemainingUsd"]);
				const allowance = usd(reading["includedAllowanceUsd"]);
				const total = usd(num(reading["includedRemainingUsd"]) + num(reading["purchasedUsd"]));
				const rows = [
					[t("balance.included"), `${remaining} / ${allowance}`],
					[t("balance.purchased"), purchased],
					[t("balance.total"), total]
				];
				if (typeof reading["periodFrom"] === "string" && typeof reading["periodUntil"] === "string") rows.push([t("balance.period"), `${shortDate(reading["periodFrom"])} – ${shortDate(reading["periodUntil"])}`]);
				const allowanceValue = num(reading["includedAllowanceUsd"]);
				const remainingValue = num(reading["includedRemainingUsd"]) + num(reading["purchasedUsd"]);
				const low = allowanceValue > 0 && remainingValue <= 0;
				return {
					label: remaining,
					fullLabel: t("balance.label", {
						remaining,
						allowance
					}),
					headline: t("balance.title"),
					tone: wire["stale"] === true ? "warn" : low ? "warn" : "ok",
					rows,
					note: failureNote,
					bar: allowanceValue > 0 ? Math.min(1, Math.max(0, remainingValue / allowanceValue)) : null,
					updatedAt
				};
			}
			const sessionPercent = Math.round(num(reading["sessionRemainingPercent"]));
			const weeklyPercent = Math.round(num(reading["weeklyRemainingPercent"]));
			const label = t("balance.percent", {
				session: String(sessionPercent),
				weekly: String(weeklyPercent)
			});
			return {
				label,
				fullLabel: label,
				headline: t("balance.title"),
				tone: wire["stale"] === true ? "warn" : Math.min(sessionPercent, weeklyPercent) <= 10 ? "warn" : "ok",
				rows: [
					[t("balance.session"), `${String(sessionPercent)}%`],
					[t("balance.weekly"), `${String(weeklyPercent)}%`],
					[t("balance.purchased"), purchased]
				],
				note: failureNote,
				bar: Math.min(1, Math.max(0, sessionPercent / 100)),
				updatedAt
			};
		}
		/**
		* Fold the Host's attributed Session usage into card rows.
		*
		* The direct figures cover this Session's own log, including records written
		* before a context compaction; the subtree figures add live subagent
		* Sessions. Other providers are listed separately and never folded into the
		* Ollama spend.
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
		// ollama-quota/src/client/hooks.ts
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
		const MINUTE_MS = 6e4;
		/**
		* Read one instant against the published peak window.
		*
		* Peak billing is weekdays 12:00 (inclusive) to 18:00 (exclusive) UTC, so the
		* weekend is off-peak for its whole length.
		*
		* @param now - epoch milliseconds, normally `Date.now()`.
		* @returns whether it bills at peak, and when the next boundary is. A
		* non-finite instant has no UTC day or clock to read, so it reports off-peak
		* with nothing remaining instead of formatting `NaN` minutes.
		*/
		function peakState(now) {
			if (!Number.isFinite(now)) return {
				peak: false,
				nextAt: now,
				remainingMs: 0
			};
			const at = new Date(now);
			const day = at.getUTCDay();
			const minutes = at.getUTCHours() * 60 + at.getUTCMinutes();
			const peak = day >= 1 && day <= 5 && minutes >= 720 && minutes < 1080;
			if (peak) {
				const nextAt = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), 18, 0, 0, 0);
				return {
					peak,
					nextAt,
					remainingMs: Math.max(0, nextAt - now)
				};
			}
			for (let add = 0; add < 8; add += 1) {
				const candidate = Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() + add, 12, 0, 0, 0);
				const candidateDay = new Date(candidate).getUTCDay();
				if (candidateDay === 0 || candidateDay === 6) continue;
				if (candidate <= now) continue;
				return {
					peak,
					nextAt: candidate,
					remainingMs: Math.max(0, candidate - now)
				};
			}
			return {
				peak,
				nextAt: now,
				remainingMs: 0
			};
		}
		/**
		* Format a remaining duration for the chip label and panel.
		*
		* Whole minutes are rounded up, then split into days/hours/minutes. A day
		* present drops the minutes (the chip reads `2日3時間`, not `2日3時間4分`).
		*
		* @param ms - remaining milliseconds; non-finite or negative input reads `0分`.
		* @param t - namespace translate function.
		* @returns a short duration: `45分`, `1時間23分`, `2日3時間`.
		*/
		function formatRemaining(ms, t) {
			const totalMinutes = Math.max(0, Math.ceil((Number.isFinite(ms) ? ms : 0) / MINUTE_MS));
			const days = Math.floor(totalMinutes / 1440);
			const hours = Math.floor(totalMinutes % 1440 / 60);
			const minutes = totalMinutes % 60;
			if (days > 0) return t("duration.days", {
				days: String(days),
				hours: String(hours)
			});
			if (hours > 0) return t("duration.hours", {
				hours: String(hours),
				minutes: String(minutes)
			});
			return t("duration.minutes", { minutes: String(minutes) });
		}
		// ollama-quota/src/client/peak.ts
		/**
		* Local wall-clock time of a UTC instant, for the card.
		* @param at - epoch milliseconds.
		* @returns the local `HH:MM` reading.
		*/
		function localClock(at) {
			try {
				return new Date(at).toLocaleTimeString(void 0, {
					hour: "2-digit",
					minute: "2-digit"
				});
			} catch {
				return new Date(at).toISOString().slice(11, 16);
			}
		}
		/**
		* Fold one instant into the off-peak reading used by the merged chip and card.
		* @param now - epoch milliseconds, normally `Date.now()`.
		* @param t - namespace translate function.
		* @returns the side, its label, and the card rows.
		*/
		function describePeak(now, t) {
			const state = peakState(now);
			const remaining = formatRemaining(state.remainingMs, t);
			const stateLabel = t(state.peak ? "peak.chip.peak" : "peak.chip.offPeak");
			const label = t(state.peak ? "peak.label" : "offPeak.label", { remaining });
			const rows = [
				[t("peak.now"), t(state.peak ? "peak.state.peak" : "peak.state.offPeak")],
				[t("peak.window"), t("peak.windowValue")],
				[t("peak.next"), `${t(state.peak ? "peak.nextToOffPeak" : "peak.nextToPeak")} — ${t("peak.remaining", { remaining })}`],
				[t("peak.localClockLabel"), localClock(state.nextAt)]
			];
			return {
				peak: state.peak,
				stateLabel,
				label,
				remaining,
				title: t("peak.title"),
				rows
			};
		}
		// ollama-quota/src/client/panel.tsx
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
		/** A coin glyph, drawn from the current text color. */
		function CoinIcon() {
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
					d: "M6 5.6 L8 8.4 L10 5.6 M8 8.4 V10.9 M6.2 9.4 H9.8",
					stroke: "currentColor",
					strokeWidth: 1.3,
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})]
			});
		}
		/** Clock glyph: a dial with the current half filled. */
		function ClockIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 16 16",
				fill: "none",
				"aria-hidden": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
						cx: 8,
						cy: 8,
						r: 6.4,
						stroke: "currentColor",
						strokeWidth: 1.3
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M8 8 V4.4",
						stroke: "currentColor",
						strokeWidth: 1.3,
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
						d: "M8 8 L10.7 9.7",
						stroke: "currentColor",
						strokeWidth: 1.3,
						strokeLinecap: "round"
					})
				]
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
				className: "oq-session",
				"data-ollama-session": view.state,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "oq-session-head",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "oq-panel-title",
							children: t("session.title")
						})
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RowList, {
						rows: view.rows,
						prefix: "session",
						className: "oq-rows oq-rows-plain"
					}),
					view.notes.map((note, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "oq-note",
						children: note
					}, `session-note-${String(index)}`))
				]
			});
		}
		/**
		* The card's off-peak block: current side, peak window, next change, and the
		* local clock for that change.
		* @param props - the described peak view and the translate function.
		* @returns the section.
		*/
		function PeakSection({ view, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
				className: "oq-peak-section",
				"data-ollama-peak": view.peak ? "peak" : "off-peak",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "oq-peak-head",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ClockIcon, {}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "oq-panel-title",
							children: view.title
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: "oq-peak-reading",
							children: view.label
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RowList, {
					rows: view.rows,
					prefix: "peak",
					className: "oq-rows oq-rows-plain"
				})]
			});
		}
		/**
		* The opened card body. The chip portals it into `document.body`.
		* @param props - balance view, peak view, session view, placement, card ref, translate function.
		* @returns the card.
		*/
		function BalancePanel({ view, peak, sessionView, placement, panelRef, refreshing, onRefresh, t }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				ref: panelRef,
				className: "oq-panel",
				role: "dialog",
				"aria-modal": false,
				"aria-label": t("panel.title"),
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
						className: "oq-panel-head",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CoinIcon, {}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "oq-panel-title",
								children: view.headline
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "oq-panel-value",
								children: view.fullLabel
							})
						]
					}),
					view.bar !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "oq-bar",
						"data-tone": view.tone,
						role: "progressbar",
						"aria-label": t("balance.included"),
						"aria-valuemin": 0,
						"aria-valuemax": 100,
						"aria-valuenow": Math.round(view.bar * 100),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "oq-bar-fill",
							style: { width: `${String(Math.round(view.bar * 100))}%` }
						})
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RowList, {
						rows: view.rows,
						prefix: "label",
						className: "oq-rows"
					}),
					view.note !== null ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "oq-note",
						children: view.note
					}) : null,
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "oq-actions",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: "oq-updated",
							children: [
								t("balance.updated"),
								" ",
								view.updatedAt ?? "—"
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "oq-refresh",
							onClick: onRefresh,
							disabled: refreshing,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t(refreshing ? "balance.refreshing" : "balance.refresh") })]
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(PeakSection, {
						view: peak,
						t
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SessionSection, {
						view: sessionView,
						t
					})
				]
			});
		}
		// ollama-quota/src/client/chip.tsx
		/**
		* The composer chip: remaining Ollama Cloud credit, ambient on the dock.
		*
		* Clicking it opens {@link BalancePanel} above the chip; the panel carries the
		* credit bar, the full breakdown, and this Session's Ollama-only spend.
		*
		* @module @local/ollama-quota/client/chip
		*/
		/** A clock boundary is the only thing that changes the peak reading; half a minute is plenty. */
		const TICK_MS = 3e4;
		/**
		* Remaining Ollama Cloud credit, ambient on the composer's dock.
		* @param props - slot shares, the two readers, and the translate function.
		* @returns the chip and, while open, the portalled card.
		*/
		function BalanceChip({ t, readBalance, readSessionUsage, sessionId }) {
			const { snapshot, refreshing, refresh } = useBalance(readBalance);
			const view = describeBalance(snapshot, t);
			const [now, setNow] = (0, react.useState)(() => Date.now());
			(0, react.useEffect)(() => {
				const timer = setInterval(() => {
					setNow(Date.now());
				}, TICK_MS);
				return () => {
					clearInterval(timer);
				};
			}, []);
			const peak = describePeak(now, t);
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
				className: "oq-chip",
				"data-tone": view.tone,
				"data-ollama-balance": view.tone,
				"data-ollama-offpeak": peak.peak ? "peak" : "off-peak",
				"aria-haspopup": "dialog",
				"aria-expanded": panel.open,
				"aria-label": `${view.headline}: ${view.fullLabel} · ${peak.label}`,
				title: `${view.fullLabel} · ${peak.label}`,
				onClick: panel.toggle,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CoinIcon, {}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
					className: "oq-reading",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "oq-label",
						children: view.label
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: "oq-peak",
						"data-peak": peak.peak ? "peak" : "offPeak",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "oq-sep",
								children: " · "
							}),
							peak.stateLabel,
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "oq-peak-remaining",
								children: ` · ${peak.remaining}`
							})
						]
					})]
				})]
			}), panel.open && panel.placement !== null ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(BalancePanel, {
				view,
				peak,
				sessionView,
				placement: panel.placement,
				panelRef: panel.panelRef,
				refreshing,
				onRefresh: refresh,
				t
			}), document.body) : null] });
		}
		// ollama-quota/src/client/locale.ts
		/**
		* The chip's copy, and the one declaration of its locale namespace.
		*
		* `ja` owns the key set; `en` is typed against it, so a key added to one
		* dictionary without the other is a compile error. The namespace name stays
		* `ollamaQuota`, matching the registration in the browser entry and the
		* package's locale metadata.
		*
		* @module @local/ollama-quota/client/locale
		*/
		/** Dictionaries' shared key set, driven by the Japanese copy. */
		const ja = {
			"balance.loading": "Ollama 読み込み中",
			"balance.unconfigured": "Ollama 未設定",
			"balance.error": "Ollama 取得失敗",
			"balance.stale": "Ollama {remaining} (更新失敗)",
			"balance.label": "{remaining}/{allowance}",
			"balance.percent": "セッション {session}% / 週 {weekly}%",
			"balance.title": "Ollama Cloud 残高",
			"panel.title": "Ollama Cloud 残高とオフピーク時間",
			"balance.titleUnconfigured": "Ollama Cloud の残高は取得できません",
			"balance.titleError": "Ollama Cloud の残高を取得できませんでした",
			"balance.envNote": "APIキーを環境変数 {env} に設定すると表示されます。",
			"balance.included": "含まれるクレジット",
			"balance.purchased": "購入クレジット",
			"balance.total": "合計",
			"balance.period": "対象期間",
			"balance.session": "セッション残り",
			"balance.weekly": "週次残り",
			"balance.updated": "取得時刻",
			"balance.refresh": "更新",
			"balance.refreshing": "更新中…",
			"balance.retryAfter": "{seconds} 秒後に再試行してください。",
			"peak.title": "オフピーク時間",
			"peak.label": "ピーク · {remaining}",
			"offPeak.label": "オフピーク · {remaining}",
			"peak.chip.peak": "ピーク",
			"peak.chip.offPeak": "オフピーク",
			"peak.now": "現在",
			"peak.state.peak": "ピークタイム",
			"peak.state.offPeak": "オフピークタイム",
			"peak.window": "ピーク時間",
			"peak.windowValue": "月〜金 12:00–18:00 UTC（UTC の週末は終日オフピーク）",
			"peak.next": "次の切替",
			"peak.nextToOffPeak": "18:00 UTC にオフピークへ",
			"peak.nextToPeak": "12:00 UTC にピークへ",
			"peak.remaining": "あと {remaining}",
			"peak.localClockLabel": "現地時刻",
			"duration.minutes": "{minutes}分",
			"duration.hours": "{hours}時間{minutes}分",
			"duration.days": "{days}日{hours}時間",
			"session.title": "このセッション",
			"session.loading": "セッション消費を読み込み中…",
			"session.missing": "このセッションの利用情報を取得できませんでした。",
			"session.unavailable": "セッションが選択されていないため利用情報を表示できません。",
			"session.error": "セッション消費を取得できませんでした。",
			"session.empty": "このセッションではまだ Ollama Cloud を利用していません。",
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
			"session.note": "Ollama の公表単価による概算です。コンテキスト圧縮前の利用を含み、他LLMとタイトル生成は推定消費に含みません。",
			"session.unpriced": "単価が不明なモデルの利用は推定に含まれていません。",
			"session.titleNote": "タイトル生成 {count} 回はトークンがログに残らないため、推定に含まれません。",
			"session.subagentMissing": "未読込・終了済みのサブエージェント {count} 件は含まれていません。",
			"session.updated": "計測時刻",
			"session.stale": "更新に失敗しました（{time} 時点の値）",
			"session.forkNote": "フォーク元から引き継いだ利用は含みません。"
		};
		/** English copy, complete against {@link QuotaTextKey}. */
		const en = {
			"balance.loading": "Ollama loading",
			"balance.unconfigured": "Ollama not set up",
			"balance.error": "Ollama unavailable",
			"balance.stale": "Ollama {remaining} (refresh failed)",
			"balance.label": "{remaining}/{allowance}",
			"balance.percent": "session {session}% / week {weekly}%",
			"balance.title": "Ollama Cloud balance",
			"panel.title": "Ollama Cloud balance and off-peak hours",
			"balance.titleUnconfigured": "Ollama Cloud balance is unavailable",
			"balance.titleError": "Could not read the Ollama Cloud balance",
			"balance.envNote": "Set the API key in the {env} environment variable to show it here.",
			"balance.included": "Included credit",
			"balance.purchased": "Purchased credit",
			"balance.total": "Total",
			"balance.period": "Period",
			"balance.session": "Session left",
			"balance.weekly": "Week left",
			"balance.updated": "Read at",
			"balance.refresh": "Refresh",
			"balance.refreshing": "Refreshing…",
			"balance.retryAfter": "Try again in {seconds} seconds.",
			"peak.title": "Off-peak hours",
			"peak.label": "Peak · {remaining}",
			"offPeak.label": "Off-peak · {remaining}",
			"peak.chip.peak": "Peak",
			"peak.chip.offPeak": "Off-peak",
			"peak.now": "Now",
			"peak.state.peak": "Peak time",
			"peak.state.offPeak": "Off-peak time",
			"peak.window": "Peak hours",
			"peak.windowValue": "Mon–Fri 12:00–18:00 UTC (the UTC weekend is off-peak all day)",
			"peak.next": "Next change",
			"peak.nextToOffPeak": "off-peak at 18:00 UTC",
			"peak.nextToPeak": "peak at 12:00 UTC",
			"peak.remaining": "in {remaining}",
			"peak.localClockLabel": "Local time",
			"duration.minutes": "{minutes}m",
			"duration.hours": "{hours}h{minutes}m",
			"duration.days": "{days}d {hours}h",
			"session.title": "This session",
			"session.loading": "Loading session spend…",
			"session.missing": "Could not read this session’s usage.",
			"session.unavailable": "Select a session to see its usage.",
			"session.error": "Could not read session spend.",
			"session.empty": "This session has not used Ollama Cloud yet.",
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
			"session.note": "Estimated from Ollama’s published list prices. Includes pre-compaction usage; other LLMs and title generation are excluded.",
			"session.unpriced": "Usage of models without a known list price is excluded from the estimate.",
			"session.titleNote": "{count} title-generation call(s) are excluded because their tokens are not logged.",
			"session.updated": "Measured at",
			"session.stale": "Refresh failed; showing the {time} reading.",
			"session.forkNote": "Usage inherited from the fork source is excluded.",
			"session.subagentMissing": "{count} subagent session(s) were not loaded or have ended and are excluded."
		};
		/** Locale namespace owned by this bundle. */
		const NS = "ollamaQuota";
		// ollama-quota/src/client.tsx
		/** Exact route this bundle's Host half answers, posted relative to the page. */
		const ROUTE = "api/ollama-quota/balance";
		/** Exact route the Host half answers for one Session's attributed usage. */
		const SESSION_ROUTE = "api/ollama-quota/session";
		/** A stalled Host read must not freeze the chip's or the card's refresh loop. */
		const CLIENT_REQUEST_TIMEOUT_MS = 15e3;
		const CSS = `
.oq-chip {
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
.oq-chip svg { width: 14px; height: 14px; flex: none; }
@media (hover: hover) {
  .oq-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }
}
.oq-chip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.oq-chip[data-tone='warn'] { color: var(--dsw-alias-state-warn-primary); }
.oq-chip[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.oq-chip[data-tone='muted'] { color: var(--dsw-alias-label-secondary); opacity: 0.75; }
.oq-reading { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.oq-peak[data-peak='peak'] { color: var(--dsw-alias-state-warn-primary); }
.oq-peak[data-peak='offPeak'] { color: var(--dsw-alias-state-success-primary); }
.oq-sep { color: var(--dsw-alias-label-tertiary); }
/* The dock only has room for the side name on a phone or a small window; the
   countdown lives in the card and the button title there. Wider docks keep it
   at a glance. */
@media (max-width: 600px) {
  .oq-peak-remaining { display: none; }
}
.oq-panel {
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
.oq-panel:focus { outline: none; }
.oq-panel:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.oq-panel-head { display: flex; align-items: center; gap: 6px; min-height: 30px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.oq-panel-head svg { width: 15px; height: 15px; flex: none; color: var(--dsw-alias-label-tertiary); }
.oq-panel-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oq-panel-value { margin-left: auto; font-variant-numeric: tabular-nums; }
.oq-bar {
  height: 6px;
  margin: 10px 0 2px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover);
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);
  overflow: hidden;
}
.oq-bar-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); }
.oq-bar[data-tone='warn'] .oq-bar-fill { background: var(--dsw-alias-state-warn-primary); }
.oq-bar[data-tone='error'] .oq-bar-fill { background: var(--dsw-alias-state-error-primary); }
.oq-actions {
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
.oq-updated { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oq-refresh {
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
.oq-refresh svg { width: 13px; height: 13px; flex: none; }
.oq-refresh:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.oq-refresh:disabled { opacity: 0.55; cursor: default; }
.oq-refresh:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.oq-rows {
  display: grid;
  grid-template-columns: minmax(72px, auto) minmax(0, 1fr);
  gap: 4px 16px;
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
}
.oq-rows dt, .oq-rows dd { min-width: 0; margin: 0; }
.oq-rows dd { color: var(--dsw-alias-label-secondary); text-align: right; font-variant-numeric: tabular-nums; }
.oq-note { margin: 8px 0 0; color: var(--dsw-alias-label-tertiary); }
.oq-peak-section,
.oq-session {
  box-sizing: border-box;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
/* The Session read arrives after the card opens. Reserve the block's loaded
   height while it is loading so the card does not grow under the pointer. */
.oq-session[data-ollama-session='loading'] { min-height: 260px; }
.oq-session-head { display: flex; align-items: baseline; gap: 6px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.oq-peak-head { display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-primary); font-weight: 500; }
.oq-peak-head svg { width: 15px; height: 15px; flex: none; color: var(--dsw-alias-label-tertiary); }
.oq-peak-reading { margin-left: auto; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.oq-rows-plain { margin-top: 6px; padding-top: 0; border-top: 0; }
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
				style.dataset["dshPlugin"] = "@local/ollama-quota";
				style.textContent = CSS;
				document.head.appendChild(style);
				return () => {
					style.remove();
				};
			}, "ollama-quota: chip styles");
			ctx.effect(() => {
				const disposeJa = ctx.locale.register(NS, "ja", ja);
				const disposeEn = ctx.locale.register(NS, "en", en);
				return () => {
					disposeEn();
					disposeJa();
				};
			}, "ollama-quota: dictionaries");
			ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
				name: "conversation.composer.dock",
				id: "ollama-balance",
				order: 20,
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