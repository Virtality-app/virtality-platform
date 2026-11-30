import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import { CustomerWorkspace } from '@/components/customer/customer-workspace'

export const dynamic = 'force-dynamic'

const CustomersPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Customers'
        description='Clinician accounts with their access and billing. Open one to change their access or subscription.'
      />
      <CustomerWorkspace />
    </PageContainer>
  )
}

export default CustomersPage
