// PROTOTYPE: throwaway. The one thing to do now, worked out from what is on
// screen and what was already done.
import type { Session } from '../shared/types'
import type { Place, Slot } from './types'

export const HINTS = 6

export type Hint = {
  step: number
  text: string
  /** `data-tour` of the only thing that can be used now. */
  target: string
  /** Where the words go. `list` is above something too big to circle. */
  place: Place
  /** `data-tour` of a bigger part to light and allow, around the target. */
  within?: string
}

/** Null while there is nothing to do but wait for the headset. */
export function nextHint({
  slot,
  picked,
  session,
  casting,
}: {
  slot: Slot | null
  picked: Slot[]
  session?: Session
  casting: boolean
}): Hint | null {
  if (session) {
    const { name } = session.patient
    if (session.phase === 'done')
      return {
        step: 6,
        text: 'Add a note if you like, then press Done.',
        target: 'guide-done',
        place: 'right',
        within: 'guide-finish',
      }
    if (session.phase !== 'running' && session.phase !== 'paused') return null
    return casting
      ? {
          step: 5,
          text: `When ${name} is done, end the session.`,
          target: 'guide-end',
          place: 'above-left',
        }
      : {
          step: 4,
          text: `Press Cast to see what ${name} sees.`,
          target: 'guide-cast',
          place: 'above',
        }
  }
  if (slot)
    return {
      step: slot === 'who' ? 1 : 2,
      text:
        slot === 'who'
          ? 'Pick anyone. These people are made up.'
          : 'Exercises, a video or a game. Pick one.',
      target: 'guide-picker',
      place: 'list',
    }
  if (!picked.includes('who'))
    return {
      step: 1,
      text: 'Start with who it’s for. Tap the name.',
      target: 'guide-who',
      place: 'above',
    }
  if (!picked.includes('what'))
    return {
      step: 2,
      text: 'Then what they’ll do. Tap it.',
      target: 'guide-what',
      place: 'above',
    }
  return {
    step: 3,
    text: 'That’s the whole setup. Press Start.',
    target: 'guide-start',
    place: 'right',
  }
}
