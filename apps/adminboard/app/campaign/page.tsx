import { CampaignWindowPage } from '@/components/campaign-window/campaign-window-page'
import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'

export const dynamic = 'force-dynamic'

const CampaignWindowRoutePage = () => {
  return (
    <PageContainer width='narrow'>
      <PageHeader
        title='Campaign Window'
        description='While a window is live, Subscribe Checkout attaches its Coupon for clinicians who have never paid. Renew Checkout is excluded. Closing the window keeps Discounts already applied.'
      />
      <CampaignWindowPage />
    </PageContainer>
  )
}

export default CampaignWindowRoutePage
