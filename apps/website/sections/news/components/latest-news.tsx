import PhotoStrip from '@/components/shared/photo-strip'
import { pickHomeItems } from '@/sections/blog'
import { getNews, toNewsTile } from '../news'

/**
 * Home section: the News picked in Adminboard, topped up with the newest.
 * Renders nothing without News.
 */
const LatestNews = async () => {
  // The home page must render even when the blog API is down.
  const news = await getNews().catch(() => [])

  return (
    <PhotoStrip
      heading='Latest news'
      section='news'
      seeAllHref='/news'
      seeAllLabel='See all news'
      items={pickHomeItems(news).map(toNewsTile)}
    />
  )
}

export default LatestNews
