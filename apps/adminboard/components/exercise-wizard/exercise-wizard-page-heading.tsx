import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { EXERCISE_WIZARD_EXERCISES_PATH } from '@/lib/exercise-wizard-constants'

type ExerciseWizardPageHeadingProps = {
  title: string
  onCancel: () => void
}

export function ExerciseWizardPageHeading({
  title,
  onCancel,
}: ExerciseWizardPageHeadingProps) {
  return (
    <PageHeader
      breadcrumbs={[
        { label: 'Exercises', href: EXERCISE_WIZARD_EXERCISES_PATH },
      ]}
      title={title}
      actions={
        <Button type='button' variant='outline' onClick={onCancel}>
          Cancel
        </Button>
      }
    />
  )
}
