import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getWebsiteUrl } from '@virtality/shared/types'
import { getNewsItemBySlug, NewsItemView } from '@/sections/news'
import JsonLd from '@/components/shared/json-ld'
import { buildBlogPostingJsonLd } from '@/lib/json-ld'
import { buildPostMetadata } from '@/lib/page-metadata'

export const dynamic = 'force-dynamic'

type NewsItemPageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: NewsItemPageProps): Promise<Metadata> {
  const { slug } = await params
  const item = await getNewsItemBySlug(slug)

  // The page itself calls notFound() or redirects; keep the defaults.
  if (!item || item.kind !== 'news') return {}

  return buildPostMetadata(item)
}

const NewsItemPage = async ({ params }: NewsItemPageProps) => {
  const { slug } = await params
  const item = await getNewsItemBySlug(slug)

  if (!item) {
    notFound()
  }

  // A News item moved back to the blog keeps its link working.
  if (item.kind === 'post') {
    permanentRedirect(`/blog/${encodeURIComponent(item.slug)}`)
  }

  return (
    <>
      <JsonLd data={buildBlogPostingJsonLd(item, getWebsiteUrl())} />
      <NewsItemView post={item} />
    </>
  )
}

export default NewsItemPage
