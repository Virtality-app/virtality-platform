// PROTOTYPE: throwaway. Sets and reps are always there; the rest is one tap away.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import type { SegmentRow } from '@/components/exercise-library/exercise-library-list-segments'
import ExerciseVideoThumbnail from '@/components/exercise-library/exercise-video-thumbnail'
import type { ExerciseLibraryListState } from '@/components/exercise-library/use-exercise-library-list'
import Stepper from '../shared/stepper'
import SideChoice from './side-choice'

const ProgramExercise = ({
  row,
  list,
  index,
  playing,
  onPlaying,
}: {
  row: SegmentRow
  list: ExerciseLibraryListState
  index: number
  playing: boolean
  onPlaying: (on: boolean) => void
}) => {
  const [more, setMore] = useState(false)
  const { primary, title, previewExercise } = row
  const set =
    (field: 'sets' | 'reps' | 'restTime' | 'holdTime' | 'speed') =>
    (value: number) =>
      list.updateExercises(
        list.exerciseList.map((ex) =>
          row.memberIds.includes(ex.id) ? { ...ex, [field]: value } : ex,
        ),
      )
  const remove = () =>
    list.updateExercises(
      list.exerciseList.filter((ex) => !row.memberIds.includes(ex.id)),
    )

  return (
    <div className='flex gap-4 px-2 py-4'>
      {previewExercise ? (
        <ExerciseVideoThumbnail
          exercise={previewExercise}
          isPlaying={playing}
          onPlayingChange={onPlaying}
        />
      ) : null}
      <div className='flex min-w-0 flex-1 flex-col gap-3'>
        <div>
          <p className='text-lg leading-snug font-medium break-words'>
            {title}
          </p>
        </div>
        {row.showDirectionToggles ? <SideChoice row={row} list={list} /> : null}
        <div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
          <Stepper
            label='sets'
            min={1}
            value={primary.sets}
            onChange={set('sets')}
          />
          <Stepper
            label='reps'
            min={1}
            value={primary.reps}
            onChange={set('reps')}
          />
          {more ? (
            <>
              <Stepper
                label='rest'
                unit=' s'
                step={5}
                max={3600}
                value={primary.restTime}
                onChange={set('restTime')}
              />
              <Stepper
                label='hold'
                unit=' s'
                value={primary.holdTime}
                onChange={set('holdTime')}
              />
              <Stepper
                label='speed'
                unit='×'
                step={0.1}
                min={0.1}
                max={2}
                value={primary.speed}
                onChange={set('speed')}
              />
            </>
          ) : null}
        </div>
        <div className='-ml-3 flex flex-wrap items-center'>
          <Button
            type='button'
            variant='ghost'
            aria-expanded={more}
            className='text-muted-foreground h-11 px-3'
            onClick={() => setMore(!more)}
          >
            {more ? 'Less' : 'Rest, hold and speed'}
          </Button>
          <span className='ml-auto flex'>
            {(
              [
                [
                  'Move up',
                  ArrowUp,
                  () => list.moveRow(index, -1),
                  index === 0,
                ],
                [
                  'Move down',
                  ArrowDown,
                  () => list.moveRow(index, 1),
                  index === list.rows.length - 1,
                ],
                ['Remove', X, remove, false],
              ] as const
            ).map(([label, Icon, act, disabled]) => (
              <Button
                key={label}
                type='button'
                variant='ghost'
                size='icon'
                className='text-muted-foreground size-11'
                aria-label={`${label}: ${title}`}
                title={label}
                disabled={disabled}
                onClick={act}
              >
                <Icon className='size-5' />
              </Button>
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}

export default ProgramExercise
