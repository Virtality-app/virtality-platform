// PROTOTYPE: throwaway.

/** Why the guide is on screen. Decides the first words, not the steps. */
export type Audience =
  /** Just paid, never used the app. */
  | 'paid'
  /** On a trial: can use everything, hasn't paid. */
  | 'trial'
  /** Paid after a trial: knows the app, so only the thank-you. */
  | 'upgraded'
  /** Asked for it again from the account menu. */
  | 'again'

export type Slot = 'who' | 'what' | 'where'

/** What happened in the sentence, for the guide to follow. */
export type SentenceEvent = {
  slot?: Slot | null
  picked?: Slot
  /** The running session is on screen, or was left running. */
  watching?: boolean
}
