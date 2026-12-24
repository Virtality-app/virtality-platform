// PROTOTYPE: throwaway. What to say next, worked out from what is on screen and
// what was already done. There is no script to fall out of.
import type { Session } from '../shared/types'
import type { Slot } from './types'

export const HINTS = 6

export type Hint = {
  step: number
  text: string
  /** `data-tour` of what to tap. Without one the light waits by the text. */
  target?: string
}

export function nextHint({
  slot,
  picked,
  session,
  casting,
  watching,
}: {
  slot: Slot | null
  picked: Slot[]
  session?: Session
  casting: boolean
  /** The session is on screen. */
  watching: boolean
}): Hint {
  if (session) {
    const { name } = session.patient
    if (!watching)
      return {
        step: 4,
        text: `${name}’s session keeps running. Tap it to go back.`,
        target: 'guide-strip',
      }
    if (session.phase === 'done')
      return {
        step: 6,
        text: 'Leave yourself a note for next time, or don’t. Press Done.',
        target: 'guide-done',
      }
    if (session.phase !== 'running' && session.phase !== 'paused')
      return { step: 3, text: 'It goes to the headset by itself.' }
    return casting
      ? {
          step: 5,
          text: `You can pause or change things at any time. When ${name} is done, end the session.`,
          target: 'guide-end',
        }
      : {
          step: 4,
          text: `${name} is moving, and this follows along. Press Cast to see what ${name} sees.`,
          target: 'guide-cast',
        }
  }
  if (slot === 'who')
    return {
      step: 1,
      text: 'Who is in front of you? These people are made up.',
    }
  if (slot === 'what')
    return { step: 2, text: 'Exercises, a video or a game. Pick one.' }
  if (slot === 'where')
    return { step: 3, text: 'This is the headset they will wear.' }
  if (!picked.includes('who'))
    return {
      step: 1,
      text: 'Every session is one sentence. Tap the name to change who it’s for.',
      target: 'guide-who',
    }
  if (!picked.includes('what'))
    return {
      step: 2,
      text: 'Now tap what they will do.',
      target: 'guide-what',
    }
  return {
    step: 3,
    text: 'That’s all there is to set up. Press Start.',
    target: 'guide-start',
  }
}
