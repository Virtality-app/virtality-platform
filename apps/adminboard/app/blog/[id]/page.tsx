import PageContainer from '@/components/layout/page-container'
import { BlogPostEditorPage } from '@/components/blog/blog-post-editor-page'

export const dynamic = 'force-dynamic'

type BlogEditorRouteProps = {
  params: Promise<{ id: string }>
}

const BlogEditorRoute = async ({ params }: BlogEditorRouteProps) => {
  const { id } = await params
  return (
    <PageContainer>
      <BlogPostEditorPage postId={id} />
    </PageContainer>
  )
}

export default BlogEditorRoute
