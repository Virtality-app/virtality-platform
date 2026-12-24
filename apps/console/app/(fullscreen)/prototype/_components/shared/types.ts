// PROTOTYPE: throwaway.
export type ActivityKind = 'exercise' | 'video' | 'game'

export type Step = { name: string; sets: number; reps: number }

export type Activity = {
  kind: ActivityKind
  id: string
  title: string
  meta: string
  thumbnailUrl: string | null
  /** False for a video no headset has downloaded yet. */
  ready: boolean
  /** The exercises of a program. Empty for videos and games. */
  steps: Step[]
}

export type Person = {
  id: string
  name: string
  image: string | null
  facts: string[]
}

export type HistoryRow = {
  id: string
  patientId: string
  at: Date
  title: string
  kind: ActivityKind
  /** Missing when the program was deleted since. */
  activity?: Activity
  note?: string
}

export type Phase = 'download' | 'waiting' | 'running' | 'paused' | 'done'

export type Session = {
  id: string
  patient: Person
  activity: Activity
  headsetId: string
  headsetName: string
  phase: Phase
  /** Seconds in the current phase group: total time running. */
  elapsed: number
  stepIndex: number
  stepElapsed: number
  download: number
}

export type SessionAction = 'pause' | 'next' | 'previous' | 'end' | 'cancel'

export type Headset = {
  id: string
  name: string
  online: boolean
  example: boolean
  session: Session | null
}

export const KINDS: ActivityKind[] = ['exercise', 'video', 'game']
export const KIND_LABEL: Record<ActivityKind, string> = {
  exercise: 'Exercises',
  video: 'Video',
  game: 'Game',
}
