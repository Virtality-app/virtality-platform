import { Suspense } from 'react'
import { DashboardWorkspace } from '@/components/dashboard/dashboard-workspace'
import PageContainer from '@/components/layout/page-container'

const StartPage = () => (
  <PageContainer>
    <Suspense
      fallback={<p className='text-muted-foreground'>Loading dashboard…</p>}
    >
      <DashboardWorkspace />
    </Suspense>
  </PageContainer>
)

export default StartPage
