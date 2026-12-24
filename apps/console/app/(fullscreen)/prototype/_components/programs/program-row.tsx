// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { Exercise } from '@virtality/db'

const ProgramRow = ({
  href,
  name,
  rows,
  catalog,
  when,
}: {
  href: string
  name: string
  rows: { exerciseId: string }[]
  catalog?: Exercise[]
  when?: string
}) => {
  // Left and right of one exercise are one thing to a clinician.
  const names = [
    ...new Set(
      rows.map((r) => catalog?.find((e) => e.id === r.exerciseId)?.displayName),
    ),
  ].filter(Boolean)
  return (
    <Link
      href={href}
      className='hover:bg-muted/60 focus-visible:ring-ring/50 flex items-center gap-4 px-2 py-4 outline-none focus-visible:ring-[3px]'
    >
      <span className='min-w-0 flex-1'>
        <span className='flex flex-wrap items-baseline justify-between gap-x-4'>
          <span className='text-lg font-medium break-words'>{name}</span>
          <span className='text-muted-foreground text-sm'>{when}</span>
        </span>
        <span className='text-muted-foreground line-clamp-2'>
          {names.length ? names.join(', ') : 'No exercises'}
        </span>
      </span>
      <ChevronRight
        className='text-muted-foreground size-5 shrink-0'
        aria-hidden
      />
    </Link>
  )
}

export default ProgramRow
