/** What a photo tile shows. Posts and News both map onto it. */
export type PhotoTileItem = {
  slug: string
  href: string
  title: string
  /** Shown only on a large tile. */
  excerpt?: string
  cover: string
  coverFocusY?: number
  /** Already formatted, e.g. "June 17–19, 2026". */
  dateLabel: string
  /** Small chip in the top left, e.g. "Athens, GR". */
  place?: string
}

/** Where a tile sits on the home page, for `home_latest_item_clicked`. */
export type PhotoTileTracking = {
  section: 'posts' | 'news'
  position: 1 | 2 | 3
}
