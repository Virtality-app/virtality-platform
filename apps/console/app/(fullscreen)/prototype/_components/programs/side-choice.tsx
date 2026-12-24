// PROTOTYPE: throwaway. Left, right or both, as three plain options.
import {
  programMemberForDirection,
  type SegmentRow,
} from '@/components/exercise-library/exercise-library-list-segments'
import type { ExerciseLibraryListState } from '@/components/exercise-library/use-exercise-library-list'
import Choices from '../shared/choices'

const OPTIONS = [
  { value: 'both', label: 'Both sides' },
  { value: 'Left', label: 'Left' },
  { value: 'Right', label: 'Right' },
] as const
type Side = (typeof OPTIONS)[number]['value']

const SideChoice = ({
  row,
  list,
}: {
  row: SegmentRow
  list: ExerciseLibraryListState
}) => {
  const on = (side: 'Left' | 'Right') => {
    const member = programMemberForDirection(row.members, side)
    return Boolean(member && !list.deferredRemoval.has(member.id))
  }
  const value: Side =
    on('Left') && on('Right') ? 'both' : on('Left') ? 'Left' : 'Right'

  return (
    <Choices
      label={`Side: ${row.title}`}
      options={[...OPTIONS]}
      value={value}
      className='[&_button]:text-sm'
      onPick={(next) => {
        for (const side of ['Left', 'Right'] as const) {
          const want = next === 'both' || next === side
          if (want !== on(side)) list.toggleDirection(row, side)
        }
      }}
    />
  )
}

export default SideChoice
