import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import EmptyState from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { SearchX } from 'lucide-react'
import Link from 'next/link'

const NotFound = () => (
  <PageContainer>
    <PageHeader title='Page not found' />
    <EmptyState
      icon={SearchX}
      title='There is no page at this address.'
      description='It may have moved, or the link may be wrong. Use the sidebar to find what you need.'
      action={
        <Button asChild variant='outline'>
          <Link href='/'>Go to Dashboard</Link>
        </Button>
      }
    />
  </PageContainer>
)

export default NotFound
