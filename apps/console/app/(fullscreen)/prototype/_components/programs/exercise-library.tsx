// PROTOTYPE: throwaway. Every exercise. Tap to put it in, tap again to take it out.
/* eslint-disable i18next/no-literal-string */
import { Input } from '@virtality/ui/components/input'
import { Skeleton } from '@virtality/ui/components/skeleton'
import {
  familyMembersForLibrarySelection,
  libraryFamilySelectionState,
} from '@virtality/shared/utils'
import { useExercise } from '@virtality/react-query'
import { useExerciseGrid } from '@/components/exercise-library/use-exercise-grid'
import { useClientT } from '@/i18n/use-client-t'
import {
  bodyPartChipLabel,
  equipmentChipLabel,
} from '@/lib/exercise-filter-labels'
import FilterChips from './filter-chips'
import LibraryTile from './library-tile'

const ExerciseLibrary = () => {
  const { t } = useClientT('shared')
  const grid = useExerciseGrid()
  const { data: exercises } = useExercise()

  return (
    <section
      aria-label='All exercises'
      className='flex min-w-0 flex-col gap-3 md:sticky md:top-24 md:max-h-[calc(100svh-7rem)]'
    >
      <h2 className='text-xl font-semibold'>Add exercises</h2>
      <Input
        value={grid.searchTerm}
        onChange={(event) => grid.setSearchTerm(event.target.value)}
        placeholder='Find an exercise'
        aria-label='Find an exercise'
        className='h-12 shrink-0 text-base md:text-base'
      />
      <FilterChips
        label='Body part'
        options={grid.categories ?? []}
        selected={grid.selectedBodyParts}
        labelFor={(key) => bodyPartChipLabel(t, key)}
        onToggle={grid.toggleBodyPart}
      />
      <FilterChips
        label='Equipment'
        options={grid.equipmentKeys ?? []}
        selected={grid.selectedEquipmentKeys}
        labelFor={(key) => equipmentChipLabel(t, key)}
        onToggle={grid.toggleEquipment}
        first={
          grid.favoriteRowIdByExerciseId.size
            ? {
                label: 'Favourites',
                on: grid.favoritesOnly,
                toggle: grid.toggleFavoritesOnly,
              }
            : undefined
        }
      />
      {grid.isLoading ? <Skeleton className='h-96' /> : null}
      <div className='-m-1 grid auto-rows-max grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3'>
        {grid.displayedFamilies?.map((family) => {
          const members = familyMembersForLibrarySelection(family)
          const exercise = exercises?.find((e) => e.id === members[0]?.id)
          return exercise ? (
            <LibraryTile
              key={exercise.id}
              exercise={exercise}
              added={
                libraryFamilySelectionState(members, grid.isSelected) !== 'none'
              }
              onToggle={() => grid.toggleFamily(family)}
            />
          ) : null
        })}
      </div>
      {grid.showEmptyState ? (
        <p className='text-muted-foreground py-6'>
          No exercise matches. Try another word, or take off a filter.
        </p>
      ) : null}
    </section>
  )
}

export default ExerciseLibrary
