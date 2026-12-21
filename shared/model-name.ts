/**
 * Display-only shortening of provider account model ids.
 *
 * Fireworks prefixes serverless models, routers, and deployments with the
 * account and collection, for example
 * `accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`. Selectors
 * show that string as the model's name, which crowds the composer trigger.
 * The wire model id must keep the prefix, so only presentation strips it.
 *
 * @module @local/model-name
 */

/** Account prefix the Fireworks control plane puts on model ids. */
const FIREWORKS_ACCOUNT = 'accounts/fireworks/'

/** Collection segments that may follow the account prefix. */
const FIREWORKS_COLLECTIONS = ['models/', 'routers/', 'deployments/'] as const

/**
 * Strip the Fireworks account prefix from a display name.
 *
 * A known collection (`models`, `routers`, `deployments`) is removed together
 * with the account; an unknown collection keeps only its own segment. A name
 * that is exactly the prefix is returned unchanged because it names nothing.
 *
 * @param name - model id or configured display name.
 * @returns the name without the Fireworks account prefix.
 */
export function displayModelName(name: string): string {
  if (!name.startsWith(FIREWORKS_ACCOUNT)) return name
  const rest = name.slice(FIREWORKS_ACCOUNT.length)
  if (rest.length === 0) return name
  for (const collection of FIREWORKS_COLLECTIONS) {
    if (rest === collection) return name
    if (rest.startsWith(collection)) {
      return rest.slice(collection.length)
    }
  }
  return rest
}
