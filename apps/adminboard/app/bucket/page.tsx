import BucketBrowser from '@/components/bucket/bucket-browser'
import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'

export const dynamic = 'force-dynamic'

const BucketPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Bucket'
        description='Files in the media bucket, served through the Virtality CDN. Replacing a file creates a new object, so links to the old one keep working.'
      />
      <BucketBrowser />
    </PageContainer>
  )
}

export default BucketPage
