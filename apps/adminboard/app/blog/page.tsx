import PageContainer from '@/components/layout/page-container'
import PageHeader from '@/components/layout/page-header'
import { BlogPostsDashboard } from '@/components/blog/blog-posts-dashboard'

export const dynamic = 'force-dynamic'

const BlogPage = () => {
  return (
    <PageContainer>
      <PageHeader
        title='Blog & News'
        description='Posts and News for the website. Publishing makes a draft live on the website.'
      />
      <BlogPostsDashboard />
    </PageContainer>
  )
}

export default BlogPage
