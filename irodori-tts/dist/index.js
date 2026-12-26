import { spawn } from "node:child_process";
// irodori-tts/src/config.ts
/**
* Row config → one resolved option set.
*
* The Loader hands the row's `config` through unchanged, so every field is
* untrusted. Strings are trimmed, numeric fields are coerced and floored, and
* the Python paths stay empty unless a profile supplies them. Nothing here
* throws: a broken value keeps the documented default instead of losing the
* provider.
*
* @module @local/irodori-tts/config
*/
/** Documented defaults for every row key. */
const DEFAULTS = Object.freeze({
	endpoint: "http://127.0.0.1:8117",
	workingDirectory: "",
	python: "",
	serverScript: "",
	sampleRate: 48e3,
	maxCharacters: 900,
	startupSeconds: 180
});
/**
* Narrow an untrusted value to a plain record.
* @param value - candidate.
* @returns the record, or undefined.
*/
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
* Trim to a non-empty string, or undefined.
* @param value - candidate.
* @returns the trimmed text, or undefined when empty or not a string.
*/
function nonEmpty(value) {
	if (typeof value !== "string") return void 0;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : void 0;
}
/**
* Coerce one config value to a finite number the way `Number()` does.
* @param value - candidate.
* @returns the number, or undefined for NaN/Infinity and symbols.
*/
function finiteNumber(value) {
	if (typeof value === "symbol") return void 0;
	const converted = Number(value);
	return Number.isFinite(converted) ? converted : void 0;
}
/**
* Coerce to a positive integer, or the fallback.
* @param value - candidate.
* @param fallback - value used when the candidate is missing or unusable.
* @returns the positive integer.
*/
function positiveInteger(value, fallback) {
	const parsed = finiteNumber(value);
	if (parsed === void 0) return fallback;
	return Math.max(1, Math.round(parsed));
}
/**
* Resolve one row's config.
* @param raw - the Loader row's `config`, of unknown shape.
* @returns the resolved options.
*/
function resolveConfig(raw) {
	const options = isRecord(raw) ? raw : {};
	return {
		endpoint: (nonEmpty(options["endpoint"]) ?? DEFAULTS.endpoint).replace(/\/+$/, ""),
		workingDirectory: nonEmpty(options["workingDirectory"]) ?? DEFAULTS.workingDirectory,
		python: nonEmpty(options["python"]) ?? DEFAULTS.python,
		serverScript: nonEmpty(options["serverScript"]) ?? DEFAULTS.serverScript,
		sampleRate: positiveInteger(options["sampleRate"], DEFAULTS.sampleRate),
		maxCharacters: positiveInteger(options["maxCharacters"], DEFAULTS.maxCharacters),
		startupSeconds: positiveInteger(options["startupSeconds"], DEFAULTS.startupSeconds)
	};
}
// irodori-tts/src/index.ts
/**
* Local Irodori-TTS provider for the read-aloud service.
*
* The model runs in a separate Python service (by default `E:\AI\Irodori-TTS\tts_server.py`)
* that streams 48 kHz signed 16-bit little-endian mono PCM for one fixed voice (Matsuri).
* The service can be stopped at any time (for example while a game runs): a read-aloud
* request starts it again and waits for its health endpoint when the profile supplies
* the Python paths. The service itself is not part of this package.
*
* @module @local/irodori-tts
*/
/** Required service: the Host speech-synthesis provider registry. */
const inject = ["textToSpeech"];
/** Provider id the read-aloud selection uses. */
const PROVIDER_ID = "irodori";
/** Fixed voice the Python service speaks with. */
const VOICE = "matsuri";
/**
* Same shape as the Host's SpeechSynthesisError, so the UI still reports the
* failure class without importing the Host package at runtime.
*/
var IrodoriSynthesisError = class extends Error {
	code;
	name = "SpeechSynthesisError";
	constructor(code, message, options) {
		super(message, options);
		this.code = code;
	}
};
/**
* Host plugin body.
* @param ctx - owning plugin context.
* @param config - endpoint, optional Python auto-start paths, and synthesis limits.
*/
async function apply(ctx, config) {
	const settings = resolveConfig(config);
	const endpoint = settings.endpoint;
	let starting = null;
	/**
	* Whether the local service answers its health endpoint.
	* @param signal - caller cancellation; a hung health read is bounded on its own too.
	* @returns true for a 2xx answer.
	*/
	async function healthy(signal) {
		try {
			return (await fetch(`${endpoint}/health`, { signal: AbortSignal.any([signal, AbortSignal.timeout(2e3)]) })).ok;
		} catch {
			return false;
		}
	}
	/**
	* Wait for the service, starting the configured Python process when needed.
	* Auto-start is skipped when any of the three paths is empty.
	* @param signal - caller cancellation.
	* @returns true when the service is healthy.
	*/
	async function ensureServer(signal) {
		if (await healthy(signal)) return true;
		if (settings.python === "" || settings.serverScript === "" || settings.workingDirectory === "") return false;
		if (starting === null) starting = (async () => {
			try {
				spawn(settings.python, [settings.serverScript], {
					cwd: settings.workingDirectory,
					detached: true,
					stdio: "ignore",
					windowsHide: true
				}).unref();
			} catch {
				return false;
			}
			const deadline = Date.now() + settings.startupSeconds * 1e3;
			while (Date.now() < deadline) {
				await new Promise((resolve) => setTimeout(resolve, 500));
				if (signal.aborted) return false;
				if (await healthy(signal)) return true;
			}
			return false;
		})();
		try {
			return await starting;
		} finally {
			starting = null;
		}
	}
	/**
	* Speak one text by streaming PCM from the local service.
	* @param input - text and voice; the service only speaks the fixed Matsuri voice.
	* @param signal - caller cancellation.
	* @returns PCM chunks in playback order.
	*/
	async function* synthesize(input, signal) {
		const speak = async () => fetch(`${endpoint}/synthesize`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				text: input.text,
				voice: input.voice
			}),
			signal
		});
		let response;
		try {
			response = await speak();
		} catch (error) {
			if (signal.aborted) throw new IrodoriSynthesisError("timeout", "Irodori TTS request was cancelled", { cause: error });
			if (!await ensureServer(signal)) throw new IrodoriSynthesisError("service-unavailable", `Irodori TTS did not start at ${endpoint}`, { cause: error });
			try {
				response = await speak();
			} catch (retryError) {
				throw new IrodoriSynthesisError("service-unavailable", `Irodori TTS is not answering at ${endpoint}`, { cause: retryError });
			}
		}
		if (!response.ok) throw new IrodoriSynthesisError("service-error", `Irodori TTS answered HTTP ${response.status}`);
		if (response.body === null) throw new IrodoriSynthesisError("service-error", "Irodori TTS returned no audio body");
		const reader = response.body.getReader();
		let finished = false;
		try {
			while (true) {
				const { done, value } = await reader.read();
				if (done) {
					finished = true;
					return;
				}
				if (signal.aborted) return;
				yield value;
			}
		} catch (error) {
			if (signal.aborted) return;
			throw new IrodoriSynthesisError("service-error", "Irodori TTS stream failed", { cause: error });
		} finally {
			if (!finished) await reader.cancel().catch(() => {});
			reader.releaseLock();
		}
	}
	const provider = {
		info: {
			id: PROVIDER_ID,
			name: "Irodori-TTS（ローカル）",
			location: "host-local",
			audio: {
				encoding: "pcm-s16le",
				sampleRate: settings.sampleRate
			},
			maxCharacters: settings.maxCharacters,
			voices: [VOICE]
		},
		synthesize
	};
	ctx.effect(() => ctx.textToSpeech.register(provider), "irodori-tts: provider");
}
export { apply, inject };

//# sourceMappingURL=index.js.map