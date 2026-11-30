import PageContainer from '@/components/layout/page-container'
import PromoVideoDashboard from '@/components/promo-video/promo-video-dashboard'

export const dynamic = 'force-dynamic'

const PromoVideoPage = () => {
  return (
    <PageContainer>
      <PromoVideoDashboard />
    </PageContainer>
  )
}

export default PromoVideoPage
