import { Item, ItemContent, ItemTitle } from '@/components/ui/item'
import ExerciseVideoThumbnail from '@/components/exercise-library/exercise-video-thumbnail'
import type { StarterTemplatePreviewExercise } from '@/lib/starter-template-create'

interface StarterTemplateExercisePreviewItemProps {
  exercise: StarterTemplatePreviewExercise
  isPlaying: boolean
  onPlayingChange: (playing: boolean) => void
}

const StarterTemplateExercisePreviewItem = ({
  exercise,
  isPlaying,
  onPlayingChange,
}: StarterTemplateExercisePreviewItemProps) => {
  return (
    <Item variant='outline' size='sm' className='gap-3'>
      <ExerciseVideoThumbnail
        exercise={exercise}
        isPlaying={isPlaying}
        onPlayingChange={onPlayingChange}
      />

      <ItemContent>
        <ItemTitle>{exercise.displayName}</ItemTitle>
      </ItemContent>
    </Item>
  )
}

export default StarterTemplateExercisePreviewItem
