import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import { AddressablesCatalogCard } from '@/components/resources/immersive-videos/addressables-catalog-card'
import ImmersiveVideoTable from '@/components/resources/immersive-videos/immersive-video-table'

export const dynamic = 'force-dynamic'

const ImmersiveVideosPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Immersive Videos'
        description='180° clips physios push to headsets from the Console. Uploading a catalog .hash makes a headset release live.'
      />
      <AddressablesCatalogCard />
      <ImmersiveVideoTable />
    </PageContainer>
  )
}

export default ImmersiveVideosPage
