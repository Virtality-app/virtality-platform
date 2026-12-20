import { parseBooleanFlag } from '@/lib/env-flag'

/**
 * Whether Games are offered: the Games tab of the home "Start session" picker
 * and Game in the patient dashboard's mode selector. Defaults to off until the
 * VR build that plays them ships; `NEXT_PUBLIC_GAMES_ENABLED=true` turns them
 * on. Inlined at build time.
 */
export function resolveGamesEnabled(
  flag: string | undefined = process.env.NEXT_PUBLIC_GAMES_ENABLED,
): boolean {
  return parseBooleanFlag(flag) ?? false
}
