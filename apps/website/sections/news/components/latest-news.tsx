import PhotoStrip from '@/components/shared/photo-strip'
import { getNews, toNewsTile } from '../news'

/** Home section: the three newest News items. Renders nothing without News. */
const LatestNews = async () => {
  // The home page must render even when the blog API is down.
  const news = await getNews().catch(() => [])

  return (
    <PhotoStrip
      heading='Latest news'
      section='news'
      seeAllHref='/news'
      seeAllLabel='See all news'
      items={news.slice(0, 3).map(toNewsTile)}
    />
  )
}

export default LatestNews
