import { PostIndex, type ResolvedPost } from '@/sections/blog'
import NewsEmpty from './news-empty'

type NewsIndexProps = {
  news: ResolvedPost[]
}

/** The meta-rail list: date and location, copy, Cover. */
const NewsIndex = ({ news }: NewsIndexProps) => (
  <PostIndex
    title='Our latest news and updates'
    posts={news}
    empty={<NewsEmpty />}
  />
)

export default NewsIndex
