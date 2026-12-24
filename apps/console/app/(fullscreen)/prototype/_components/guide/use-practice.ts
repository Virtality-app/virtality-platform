// PROTOTYPE: throwaway. A made-up clinic to try a session in. Same shape as the
// real one, so the guide runs on the real screens.
import { useState } from 'react'
import { useExercise } from '@virtality/react-query'
import type { Activity, Person } from '../shared/types'
import type { Clinic } from '../shared/use-clinic'
import { useSessions } from '../shared/use-sessions'

// "new-" means no profile to open.
const PEOPLE: Person[] = ['Eleni', 'Marcus', 'Sofia', 'Jonas'].map((name) => ({
  id: `new-practice-${name}`,
  name,
  image: null,
  facts: [],
}))

const HEADSET = {
  id: 'practice',
  name: 'Practice headset',
  online: true,
  example: true,
}

const MOVES = ['Arm Circles External', 'Assisted Abduction to 180°']

export function usePractice(clinic: Clinic): Clinic {
  const sessions = useSessions([HEADSET])
  const exercises = useExercise()
  const [added, setAdded] = useState<Person[]>([])
  const program: Activity = {
    kind: 'exercise',
    id: 'practice-program',
    title: 'Shoulder warm-up',
    meta: '2 exercises',
    thumbnailUrl: null,
    ready: true,
    steps: MOVES.map((name) => ({
      name,
      sets: 2,
      reps: 8,
      image: exercises.data?.find((e) => e.displayName === name)?.image,
    })),
  }

  return {
    ...sessions,
    isLoading: false,
    people: [...added, ...PEOPLE],
    byKind: {
      exercise: [program],
      // Nothing to download or scan in a practice.
      video: clinic.byKind.video.map((v) => ({ ...v, ready: true })),
      game: clinic.byKind.game.map((g) => ({ ...g, needsRoomScan: false })),
    },
    history: [],
    finished: [],
    historyOf: () => [],
    suggest: () => program,
    addPerson: (name) => {
      const person = { id: `new-${Date.now()}`, name, image: null, facts: [] }
      setAdded((all) => [person, ...all])
      return person
    },
    finish: (id) => sessions.remove(id),
  }
}
