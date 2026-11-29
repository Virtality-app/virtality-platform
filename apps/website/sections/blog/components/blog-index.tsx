import type { ResolvedPost } from '../types'
import BlogEmpty from './blog-empty'
import PostIndex from './post-index'

type BlogIndexProps = {
  posts: ResolvedPost[]
  featured: ResolvedPost | undefined
}

const BlogIndex = ({ posts, featured }: BlogIndexProps) => (
  <PostIndex
    title='Stories and updates from the team'
    posts={posts}
    featured={featured}
    empty={<BlogEmpty />}
  />
)

export default BlogIndex
