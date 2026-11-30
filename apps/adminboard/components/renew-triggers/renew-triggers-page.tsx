import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import { RenewTriggerChannelEditor } from '@/components/renew-triggers/renew-trigger-channel-editor'

export function RenewTriggersPage() {
  return (
    <PageContainer>
      <PageHeader
        title='Renew triggers'
        description='When clinicians are reminded to renew before their access ends, by email and in the Console. A channel with no active rows sends nothing.'
      />
      <div className='grid gap-10 lg:grid-cols-2'>
        <RenewTriggerChannelEditor channel='email' />
        <RenewTriggerChannelEditor channel='in_app' />
      </div>
    </PageContainer>
  )
}
