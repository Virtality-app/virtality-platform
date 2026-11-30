import type { useBlogPosts } from '@virtality/react-query'

/** One post as the Blog & News list shows it. */
export type BlogPostListItem = NonNullable<
  ReturnType<typeof useBlogPosts>['data']
>[number]
