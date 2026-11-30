import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import TesterCodeTable from '@/components/tester-code/tester-code-table'

export const dynamic = 'force-dynamic'

const TesterCodesPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Tester Codes'
        description='One-time TE- codes that give tester access at sign-up. Copy one and send it to the tester.'
      />
      <TesterCodeTable />
    </PageContainer>
  )
}

export default TesterCodesPage
