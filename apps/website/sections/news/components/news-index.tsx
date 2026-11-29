import { PostIndex, type ResolvedPost } from '@/sections/blog'
import NewsEmpty from './news-empty'

type NewsIndexProps = {
  news: ResolvedPost[]
}

/** The /blog list layout, for News. */
const NewsIndex = ({ news }: NewsIndexProps) => (
  <PostIndex title='News' posts={news} empty={<NewsEmpty />} />
)

export default NewsIndex
