import PhotoTile from './photo-tile'
import SeeAllLink from './see-all-link'
import type { PhotoTileItem, PhotoTileTracking } from './photo-tile-item'

type PhotoStripProps = {
  heading: string
  /** The first three are shown. */
  items: PhotoTileItem[]
  seeAllHref: string
  seeAllLabel: string
  /** Names the strip in `home_latest_item_clicked`. */
  section: PhotoTileTracking['section']
}

const POSITIONS = [1, 2, 3] as const

/** Home "latest 3" strip: three landscape photo tiles and a "see all" link. */
const PhotoStrip = ({
  heading,
  items,
  seeAllHref,
  seeAllLabel,
  section,
}: PhotoStripProps) => {
  const shown = items.slice(0, POSITIONS.length)
  if (shown.length === 0) return null

  return (
    <section className='bg-slate-50 dark:bg-zinc-950'>
      <div className='container mx-auto px-4 py-14 md:px-8 md:py-20'>
        <h2 className='text-center text-3xl font-bold tracking-tight md:text-4xl'>
          {heading}
        </h2>
        <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {shown.map((item, index) => (
            <PhotoTile
              key={item.slug}
              item={item}
              tracking={{ section, position: POSITIONS[index] }}
              sizes='(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) 50vw, 33vw'
              className='aspect-[8/5]'
            />
          ))}
        </div>
        <div className='mt-8 text-center'>
          <SeeAllLink href={seeAllHref} label={seeAllLabel} />
        </div>
      </div>
    </section>
  )
}

export default PhotoStrip
