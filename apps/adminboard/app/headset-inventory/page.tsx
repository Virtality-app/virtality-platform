import PageContainer from '@/components/layout/page-container'
import { HeadsetInventory } from '@/components/provisioned-device/headset-inventory'

export const dynamic = 'force-dynamic'

const HeadsetInventoryPage = () => {
  return (
    <PageContainer>
      <HeadsetInventory />
    </PageContainer>
  )
}

export default HeadsetInventoryPage
