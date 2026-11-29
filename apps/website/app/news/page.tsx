import { getNews, NewsIndex } from '@/sections/news'
import { buildPageMetadata } from '@/lib/page-metadata'

export const dynamic = 'force-dynamic'

export const metadata = buildPageMetadata({
  title: 'News',
  description:
    'Conferences, showcases and announcements from Virtality, the VR rehabilitation platform for physiotherapists.',
  path: '/news',
})

const NewsPage = async () => {
  const news = await getNews()

  return <NewsIndex news={news} />
}

export default NewsPage
