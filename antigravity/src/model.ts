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
export function splitModel(
  model: string,
  families: readonly string[],
  efforts: readonly string[],
): { model?: string; effort?: string } {
  if (families.includes(model)) return { model }
  for (const effort of efforts) {
    const suffix = `-${effort}`
    if (!model.endsWith(suffix)) continue
    const family = model.slice(0, -suffix.length)
    if (families.includes(family)) return { model: family, effort }
  }
  // Unknown id: hand it to agy unchanged so its own error message names the
  // rejected value instead of the client inventing one.
  return { model }
}
