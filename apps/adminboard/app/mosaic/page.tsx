import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import MosaicDashboard from '@/components/mosaic/mosaic-dashboard'

export const dynamic = 'force-dynamic'

const MosaicPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Mosaic'
        description='The photo and video grid on the website landing page. A saved board shows on the website only when it is complete.'
      />
      <MosaicDashboard />
    </PageContainer>
  )
}

export default MosaicPage
