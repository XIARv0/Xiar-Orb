import { cssVar } from '../styles/cssVar'

/** The five neon accent colours, resolved from tokens (order matters: scenes cycle through it). */
export function neonPalette(): string[] {
  return ['--neon-gold', '--neon-pink', '--neon-cyan', '--neon-violet', '--neon-mint'].map(cssVar)
}

/** Resolves a token name (such as `--neon-pink`) to its current colour. */
export function token(name: string): string {
  return cssVar(name)
}
