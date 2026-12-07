/** Helpers for reading design tokens from JavaScript (scenes and animation libraries). */

const root = () => document.documentElement

/** Raw value of a CSS custom property, trimmed. */
export function cssVar(name: string): string {
  return getComputedStyle(root()).getPropertyValue(name).trim()
}

/** A unitless numeric token such as `2.4`. */
export function cssNumber(name: string, fallback = 0): number {
  const value = Number.parseFloat(cssVar(name))
  return Number.isNaN(value) ? fallback : value
}

/** A token holding a time such as `0.35s` or `120ms`, as seconds. */
export function cssSeconds(name: string, fallback = 0): number {
  const raw = cssVar(name)
  const value = Number.parseFloat(raw)
  if (Number.isNaN(value)) return fallback
  return raw.endsWith('ms') ? value / 1000 : value
}
