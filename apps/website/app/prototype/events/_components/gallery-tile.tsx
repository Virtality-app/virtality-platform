import Link from 'next/link'
import { cn } from '@/lib/utils'
import PrototypeCover from './prototype-cover'
import {
  formatItemDate,
  placeLabel,
  type PrototypeItem,
} from './prototype-items'

type GalleryTileProps = {
  item: PrototypeItem
  sizes: string
  large?: boolean
  className?: string
}

/** B: the Cover fills the tile; title and place sit on a dark scrim. */
const GalleryTile = ({ item, sizes, large, className }: GalleryTileProps) => {
  const place = placeLabel(item)

  return (
    <Link
      href={item.href}
      className={cn(
        'group relative block overflow-hidden rounded-xl shadow-sm',
        className,
      )}
    >
      <PrototypeCover item={item} sizes={sizes} className='absolute inset-0' />
      <div className='absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/40 to-transparent' />
      {place ? (
        <span
          className={cn(
            'absolute rounded-full bg-white/85 font-semibold text-slate-900 backdrop-blur-sm',
            large
              ? 'top-3 left-3 px-2.5 py-0.5 text-[11px] sm:top-4 sm:left-4 sm:px-3 sm:py-1 sm:text-xs'
              : 'top-3 left-3 px-2.5 py-0.5 text-[11px]',
          )}
        >
          {place}
        </span>
      ) : null}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 text-white',
          large ? 'p-4 sm:p-5 md:p-6' : 'p-4',
        )}
      >
        <p className='font-mono text-[11px] tracking-[0.18em] text-white/70 uppercase'>
          {formatItemDate(item)}
        </p>
        <h3
          className={cn(
            'mt-1 font-semibold text-balance',
            large
              ? 'line-clamp-2 text-base sm:line-clamp-none sm:text-2xl md:text-3xl'
              : 'line-clamp-2 text-base',
          )}
        >
          {item.title}
        </h3>
        {large ? (
          <p className='mt-2 line-clamp-2 hidden max-w-xl text-pretty text-white/80 sm:block'>
            {item.excerpt}
          </p>
        ) : null}
      </div>
    </Link>
  )
}

export default GalleryTile
