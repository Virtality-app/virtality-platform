'use client'

import Image from 'next/image'
import Link from 'next/link'
import { shouldBypassVercelImageOptimization } from '@virtality/shared/utils'
import { captureWebsiteEvent } from '@/lib/analytics-contract'
import { cn } from '@/lib/utils'
import type { PhotoTileItem, PhotoTileTracking } from './photo-tile-item'

type PhotoTileProps = {
  item: PhotoTileItem
  sizes: string
  /** The lead tile: bigger title plus the Excerpt, from `sm` up. */
  large?: boolean
  /** Set on home strips so clicks send `home_latest_item_clicked`. */
  tracking?: PhotoTileTracking
  className?: string
}

/** The Cover fills the tile; date and title sit on a dark gradient. */
const PhotoTile = ({
  item,
  sizes,
  large,
  tracking,
  className,
}: PhotoTileProps) => {
  const coverFocusY = Math.min(100, Math.max(0, item.coverFocusY ?? 50))

  return (
    <Link
      href={item.href}
      onClick={
        tracking
          ? () =>
              captureWebsiteEvent('home_latest_item_clicked', {
                ...tracking,
                slug: item.slug,
              })
          : undefined
      }
      className={cn(
        'group relative block overflow-hidden rounded-xl bg-slate-200 shadow-sm dark:bg-zinc-800',
        className,
      )}
    >
      <Image
        src={item.cover}
        alt=''
        fill
        unoptimized={shouldBypassVercelImageOptimization(item.cover)}
        sizes={sizes}
        className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
        style={{ objectPosition: `center ${coverFocusY}%` }}
      />
      <div className='absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/40 to-transparent' />
      {item.place ? (
        <span
          className={cn(
            'absolute top-3 left-3 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-slate-900 backdrop-blur-sm',
            large && 'sm:top-4 sm:left-4 sm:px-3 sm:py-1 sm:text-xs',
          )}
        >
          {item.place}
        </span>
      ) : null}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 p-4 text-white',
          large && 'sm:p-5 md:p-6',
        )}
      >
        <p className='font-mono text-[11px] tracking-[0.18em] text-white/70 uppercase'>
          {item.dateLabel}
        </p>
        <h3
          className={cn(
            'mt-1 line-clamp-2 text-base font-semibold text-balance',
            large && 'sm:line-clamp-none sm:text-2xl md:text-3xl',
          )}
        >
          {item.title}
        </h3>
        {large && item.excerpt ? (
          <p className='mt-2 line-clamp-2 hidden max-w-xl text-pretty text-white/80 sm:block'>
            {item.excerpt}
          </p>
        ) : null}
      </div>
    </Link>
  )
}

export default PhotoTile
