import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import AudiencesDashboard from '@/components/email/audiences-dashboard'

const AudiencesPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Audiences'
        description='Recipient groups for Admin-authored Email, and the Opt-outs every send respects. Recipients never see Audiences.'
      />
      <AudiencesDashboard />
    </PageContainer>
  )
}

export default AudiencesPage
