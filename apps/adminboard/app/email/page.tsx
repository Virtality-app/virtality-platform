import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import EmailsDashboard from '@/components/email/emails-dashboard'

const EmailPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Email'
        description='Admin-authored Email you compose and send to an Audience, and the code-owned System Emails.'
      />
      <EmailsDashboard />
    </PageContainer>
  )
}

export default EmailPage
