// PROTOTYPE: throwaway. What is in the program, in the order it is done.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { useExerciseLibraryList } from '@/components/exercise-library/use-exercise-library-list'
import Section from '../shared/section'
import ProgramExercise from './program-exercise'

const ProgramExercises = () => {
  const list = useExerciseLibraryList()
  const [playing, setPlaying] = useState<string | null>(null)
  const { rows } = list

  return (
    <Section
      title={
        rows.length === 0
          ? 'No exercises yet'
          : rows.length === 1
            ? '1 exercise'
            : `${rows.length} exercises`
      }
    >
      {rows.map((row, index) => (
        <ProgramExercise
          key={row.key}
          row={row}
          list={list}
          index={index}
          playing={playing === row.key}
          onPlaying={(on) => setPlaying(on ? row.key : null)}
        />
      ))}
      {rows.length === 0 ? (
        <p className='text-muted-foreground px-2 py-6'>
          Tap an exercise in the list and it appears here, set to 3 sets of 10.
        </p>
      ) : null}
    </Section>
  )
}

export default ProgramExercises
