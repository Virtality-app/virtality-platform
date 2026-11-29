import { describe, expect, it } from 'vitest'
import { buildNoindexHeaders, buildRobots, buildSitemap } from './seo'

const SITE = 'https://www.virtality.app'

describe('buildSitemap', () => {
  it('lists the fixed pages and one entry per Post with publishedAt', () => {
    const sitemap = buildSitemap(SITE, [
      { slug: 'first-post', publishedAt: '2026-10-01T09:00:00.000Z' },
      { slug: 'second', publishedAt: '2026-11-02T09:00:00.000Z' },
    ])

    expect(sitemap.map((entry) => entry.url)).toEqual([
      'https://www.virtality.app',
      'https://www.virtality.app/blog',
      'https://www.virtality.app/news',
      'https://www.virtality.app/contact',
      'https://www.virtality.app/waitlist',
      'https://www.virtality.app/privacy',
      'https://www.virtality.app/terms',
      'https://www.virtality.app/blog/first-post',
      'https://www.virtality.app/blog/second',
    ])
    expect(sitemap.at(-2)?.lastModified).toBe('2026-10-01T09:00:00.000Z')
  })

  it('lists News under /news', () => {
    const sitemap = buildSitemap(SITE, [
      { slug: 'an-article', publishedAt: '2026-10-01', kind: 'post' },
      { slug: 'beyond-expo', publishedAt: '2026-06-20', kind: 'news' },
    ])

    expect(sitemap.slice(-2).map((entry) => entry.url)).toEqual([
      'https://www.virtality.app/blog/an-article',
      'https://www.virtality.app/news/beyond-expo',
    ])
  })

  it('does not double the slash when the site URL ends with one', () => {
    const sitemap = buildSitemap(`${SITE}/`, [])
    expect(sitemap[0]?.url).toBe(SITE)
    expect(sitemap[1]?.url).toBe(`${SITE}/blog`)
  })
})

describe('buildRobots', () => {
  it('allows crawling on production, minus private paths, and links the sitemap', () => {
    expect(buildRobots(SITE, 'production')).toEqual({
      rules: {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/thank-you', '/email-preferences'],
      },
      sitemap: 'https://www.virtality.app/sitemap.xml',
    })
  })

  it.each(['preview', 'development', undefined])(
    'allows crawling with no sitemap when the env is %s, so the noindex header is seen',
    (env) => {
      expect(buildRobots(SITE, env)).toEqual({
        rules: { userAgent: '*', allow: '/' },
      })
    },
  )
})

describe('buildNoindexHeaders', () => {
  it('sends no robots header on production', () => {
    expect(buildNoindexHeaders('production')).toEqual([])
  })

  it.each(['preview', 'development', undefined])(
    'sends noindex, nofollow on every path when the env is %s',
    (env) => {
      expect(buildNoindexHeaders(env)).toEqual([
        {
          source: '/:path*',
          headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
        },
      ])
    },
  )
})
