import Link from 'next/link'
import { LineChart } from 'lucide-react'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { EFFECTIVENESS_REPORT_COPY } from '@/lib/effectiveness-report-copy'

export function DashboardHeader() {
  return (
    <PageHeader
      title='Dashboard'
      description='Patient sessions across every clinician, excluding internal and test accounts.'
      actions={
        <Button asChild variant='outline'>
          <Link href='/effectiveness' className='flex items-center gap-2'>
            <LineChart className='size-4' />
            {EFFECTIVENESS_REPORT_COPY.dashboardLinkLabel}
          </Link>
        </Button>
      }
    />
  )
}
