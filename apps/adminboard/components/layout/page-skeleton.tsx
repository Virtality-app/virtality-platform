import PageContainer from '@/components/layout/page-container'
import PageHeaderSkeleton from '@/components/layout/page-header-skeleton'
import ContentSkeleton, {
  type ContentSkeletonVariant,
} from '@/components/shared/content-skeleton'

type PageSkeletonProps = {
  variant?: ContentSkeletonVariant
  width?: 'full' | 'narrow'
}

/** A whole page while its route loads: header, then content of the given shape. */
const PageSkeleton = ({ variant = 'list', width }: PageSkeletonProps) => (
  <PageContainer width={width}>
    <PageHeaderSkeleton />
    <ContentSkeleton variant={variant} />
  </PageContainer>
)

export default PageSkeleton
