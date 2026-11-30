import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import ExerciseTable from '@/components/resources/exercises/exercise-table'

export const dynamic = 'force-dynamic'

const ExercisePage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Exercises'
        description='The exercise catalog. Enabled exercises are visible to every clinician in the Console.'
      />
      <ExerciseTable />
    </PageContainer>
  )
}

export default ExercisePage
