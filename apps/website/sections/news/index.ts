export { getNews } from './news'
export { default as NewsIndex } from './components/news-index'
export { default as LatestNews } from './components/latest-news'
// News pages share the Post page layout, which adds the event details.
export {
  BlogPostView as NewsItemView,
  getPostBySlug as getNewsItemBySlug,
} from '@/sections/blog'
