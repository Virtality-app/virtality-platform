import ContentSkeleton from '@/components/shared/content-skeleton'
import { Suspense } from 'react'
import { DashboardWorkspace } from '@/components/dashboard/dashboard-workspace'
import PageContainer from '@/components/layout/page-container'

const StartPage = () => (
  <PageContainer>
    <Suspense fallback={<ContentSkeleton variant='cards' />}>
      <DashboardWorkspace />
    </Suspense>
  </PageContainer>
)

export default StartPage
