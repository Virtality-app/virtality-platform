import {
  formatExerciseDraftExerciseIdOccupancyError,
  formatExerciseDraftOccupancyError,
} from '@/lib/exercise-wizard-save'
import { useCheckExerciseDraftOccupancy } from '@virtality/react-query'
import {
  deriveExerciseIdsFromDraft,
  deriveExerciseNamesFromDraft,
} from '@virtality/shared/utils'
import { useState } from 'react'
import type { useExerciseWizardForm } from './use-exercise-wizard-form'

type ExerciseWizardForm = NonNullable<
  ReturnType<typeof useExerciseWizardForm>['form']
>

/**
 * Checks that a draft's Unity names and exercise ids are still free, and
 * holds the message to show when they aren't.
 */
export function useExerciseWizardOccupancy() {
  const occupancyMutation = useCheckExerciseDraftOccupancy()
  const [occupancyError, setOccupancyError] = useState<string | null>(null)

  /** True when every name and id is free. */
  const verifyOccupancy = async (
    form: ExerciseWizardForm,
  ): Promise<boolean> => {
    const candidateNames = deriveExerciseNamesFromDraft(form).map(
      (entry) => entry.name,
    )
    const result = await occupancyMutation.mutateAsync({
      draftId: form.id,
      candidateNames,
      candidateExerciseIds: deriveExerciseIdsFromDraft(form),
    })

    if (result.occupiedNames.length > 0) {
      setOccupancyError(formatExerciseDraftOccupancyError(result.occupiedNames))
      return false
    }

    if (result.occupiedExerciseIds.length > 0) {
      setOccupancyError(
        formatExerciseDraftExerciseIdOccupancyError(result.occupiedExerciseIds),
      )
      return false
    }

    setOccupancyError(null)
    return true
  }

  return {
    occupancyError,
    clearOccupancyError: () => setOccupancyError(null),
    verifyOccupancy,
    isChecking: occupancyMutation.isPending,
  }
}
