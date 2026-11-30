'use client'

import { ExerciseWizardCancelDialog } from '@/components/exercise-wizard/exercise-wizard-cancel-dialog'
import { ExerciseWizardEnableDialog } from '@/components/exercise-wizard/exercise-wizard-enable-dialog'
import { ExerciseWizardClassificationStep } from '@/components/exercise-wizard/exercise-wizard-classification-step'
import { ExerciseWizardFooter } from '@/components/exercise-wizard/exercise-wizard-footer'
import { ExerciseWizardIdentityStep } from '@/components/exercise-wizard/exercise-wizard-identity-step'
import { ExerciseWizardMediaStep } from '@/components/exercise-wizard/exercise-wizard-media-step'
import { ExerciseWizardPageHeading } from '@/components/exercise-wizard/exercise-wizard-page-heading'
import { ExerciseWizardReviewStep } from '@/components/exercise-wizard/exercise-wizard-review-step'
import { ExerciseWizardStepper } from '@/components/exercise-wizard/exercise-wizard-stepper'
import { ExerciseWizardSuccessPanel } from '@/components/exercise-wizard/exercise-wizard-success-panel'
import { useExerciseWizardForm } from '@/components/exercise-wizard/use-exercise-wizard-form'
import { useExerciseWizardOccupancy } from '@/components/exercise-wizard/use-exercise-wizard-occupancy'
import { Button } from '@/components/ui/button'
import {
  EXERCISE_WIZARD_CREATE_PATH,
  EXERCISE_WIZARD_EXERCISES_PATH,
  EXERCISE_WIZARD_PAGE_TITLE,
} from '@/lib/exercise-wizard-constants'
import {
  collectExerciseWizardClassificationErrors,
  collectExerciseWizardEnableIssues,
  collectExerciseWizardIdentityErrors,
  hasExerciseWizardErrors,
} from '@/lib/exercise-wizard-validation'
import { isExerciseWizardSittingDirty } from '@/lib/exercise-wizard-dirty'
import { exerciseDraftToSaveInput } from '@/lib/exercise-wizard-save'
import { useExerciseWizardNavigation } from '@/lib/use-exercise-wizard-navigation'
import {
  useExerciseDraft,
  useExerciseDraftClassificationVocabulary,
  usePromoteExerciseDraft,
  useSaveExerciseDraft,
} from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { notify } from '@/lib/notify'

type ExerciseWizardWorkspaceProps = {
  draftId: string
}

type SuccessState = {
  displayName: string
  rowCount: number
}

export function ExerciseWizardWorkspace({
  draftId,
}: ExerciseWizardWorkspaceProps) {
  const router = useRouter()
  const { data: serverDraft, isPending, isError } = useExerciseDraft(draftId)
  const { data: vocabulary } = useExerciseDraftClassificationVocabulary()
  const { form, patchForm, resetStemFromDisplayName } =
    useExerciseWizardForm(serverDraft)
  const navigation = useExerciseWizardNavigation()
  const saveMutation = useSaveExerciseDraft()
  const occupancy = useExerciseWizardOccupancy()
  const promoteMutation = usePromoteExerciseDraft()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [enableConfirmOpen, setEnableConfirmOpen] = useState(false)
  const [success, setSuccess] = useState<SuccessState | null>(null)

  const isBusy =
    saveMutation.isPending || occupancy.isChecking || promoteMutation.isPending

  const identityErrors = useMemo(
    () => (form ? collectExerciseWizardIdentityErrors(form) : {}),
    [form],
  )
  const classificationErrors = useMemo(
    () => (form ? collectExerciseWizardClassificationErrors(form) : {}),
    [form],
  )
  const enableIssues = useMemo(
    () => (form ? collectExerciseWizardEnableIssues(form) : []),
    [form],
  )

  const currentStepErrors =
    navigation.currentStep === 'identity'
      ? identityErrors
      : navigation.currentStep === 'classification'
        ? classificationErrors
        : {}

  const goToStep = (step: Parameters<typeof navigation.goToStep>[0]) => {
    setShowErrors(false)
    navigation.goToStep(step)
  }

  const persistDraft = async (override?: Partial<NonNullable<typeof form>>) => {
    if (!form) {
      return
    }

    const merged = { ...form, ...override }
    await saveMutation.mutateAsync(exerciseDraftToSaveInput(merged))
  }

  const verifyOccupancy = async (): Promise<boolean> =>
    form ? occupancy.verifyOccupancy(form) : false

  const handleNext = async () => {
    if (!form) {
      return
    }

    if (hasExerciseWizardErrors(currentStepErrors)) {
      setShowErrors(true)
      return
    }

    try {
      await persistDraft()
      if (navigation.currentStep === 'identity') {
        const ok = await verifyOccupancy()
        if (!ok) {
          return
        }
      }

      setShowErrors(false)
      navigation.goNext()
    } catch (error) {
      notify.error('Could not save draft.', error)
    }
  }

  const requestEnable = () => {
    if (enableIssues.length > 0) {
      setShowErrors(true)
      return
    }
    setEnableConfirmOpen(true)
  }

  /** Saves, checks names and promotes. Rejects on failure. */
  const enable = async () => {
    if (!form) return
    await persistDraft()
    if (!(await verifyOccupancy())) return
    const rows = await promoteMutation.mutateAsync({ draftId: form.id })
    setSuccess({ displayName: form.displayName.trim(), rowCount: rows.length })
  }

  const handleSaveDraft = async () => {
    try {
      await persistDraft()
      router.push(EXERCISE_WIZARD_EXERCISES_PATH)
    } catch (error) {
      notify.error('Could not save draft.', error)
    }
  }

  const handleCancel = () => {
    if (!form || !isExerciseWizardSittingDirty(form)) {
      router.push(EXERCISE_WIZARD_EXERCISES_PATH)
      return
    }

    setCancelOpen(true)
  }

  const handleCreateAnother = () => {
    setSuccess(null)
    navigation.resetToIdentity()
    router.replace(EXERCISE_WIZARD_CREATE_PATH)
  }

  if (isPending || !form) {
    return (
      <div className='flex justify-center p-16'>
        <Spinner className='size-8' />
      </div>
    )
  }

  if (isError) {
    return (
      <div>
        <p className='text-destructive'>Exercise draft could not be loaded.</p>
        <Button asChild variant='outline' className='mt-4'>
          <Link href={EXERCISE_WIZARD_EXERCISES_PATH}>Back to exercises</Link>
        </Button>
      </div>
    )
  }

  if (success) {
    return (
      <div>
        <ExerciseWizardSuccessPanel
          displayName={success.displayName}
          rowCount={success.rowCount}
          onCreateAnother={() => void handleCreateAnother()}
          onBackToExercises={() => router.push(EXERCISE_WIZARD_EXERCISES_PATH)}
        />
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      <ExerciseWizardPageHeading
        title={EXERCISE_WIZARD_PAGE_TITLE}
        onCancel={handleCancel}
      />
      <ExerciseWizardStepper
        currentStep={navigation.currentStep}
        canJumpToStep={navigation.canJumpToStep}
        onStepClick={goToStep}
      />
      <div className='flex-1'>
        {navigation.currentStep === 'identity' ? (
          <ExerciseWizardIdentityStep
            values={form}
            errors={showErrors ? identityErrors : {}}
            occupancyError={occupancy.occupancyError}
            onChange={(patch) => {
              occupancy.clearOccupancyError()
              patchForm(patch)
            }}
            onResetStem={resetStemFromDisplayName}
          />
        ) : null}
        {navigation.currentStep === 'classification' ? (
          <ExerciseWizardClassificationStep
            category={form.category}
            item={form.item}
            categoryError={
              showErrors ? classificationErrors.category : undefined
            }
            categories={vocabulary?.categories ?? []}
            items={vocabulary?.items ?? []}
            onChange={(patch) => patchForm(patch)}
          />
        ) : null}
        {navigation.currentStep === 'media' ? (
          <ExerciseWizardMediaStep
            displayName={form.displayName}
            image={form.image}
            video={form.video}
            onChange={(patch) => {
              patchForm(patch)
              void persistDraft(patch).catch((error) =>
                notify.error('Could not save media.', error),
              )
            }}
          />
        ) : null}
        {navigation.currentStep === 'review' ? (
          <ExerciseWizardReviewStep
            draft={form}
            issues={showErrors ? enableIssues : []}
            onEditStep={goToStep}
          />
        ) : null}
      </div>
      <ExerciseWizardFooter
        currentStep={navigation.currentStep}
        showReviewActions={navigation.currentStep === 'review'}
        isBusy={isBusy}
        onBack={() => {
          setShowErrors(false)
          navigation.goBack()
        }}
        onNext={() => void handleNext()}
        onSaveDraft={() => void handleSaveDraft()}
        onEnable={requestEnable}
      />
      <ExerciseWizardEnableDialog
        open={enableConfirmOpen}
        onOpenChange={setEnableConfirmOpen}
        displayName={form?.displayName ?? ''}
        onConfirm={enable}
      />
      <ExerciseWizardCancelDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onConfirmLeave={() => router.push(EXERCISE_WIZARD_EXERCISES_PATH)}
      />
    </div>
  )
}
