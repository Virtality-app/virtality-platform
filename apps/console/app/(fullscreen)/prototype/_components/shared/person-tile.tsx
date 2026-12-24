// PROTOTYPE: throwaway. Tap the name to pick them, the icon for their profile.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { FileUser } from 'lucide-react'
import { cn } from '@/lib/utils'
import Face from './face'
import type { Person } from './types'

const PersonTile = ({
  person,
  selected,
  onPick,
}: {
  person: Person
  selected: boolean
  onPick: () => void
}) => (
  <div
    className={cn(
      'flex min-h-14 min-w-0 items-stretch overflow-hidden rounded-lg border',
      selected && 'border-foreground bg-muted',
    )}
  >
    <button
      type='button'
      aria-pressed={selected}
      onClick={onPick}
      className='hover:bg-muted focus-visible:ring-ring/50 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset'
    >
      <Face person={person} />
      <span className='ph-sensitive line-clamp-2 text-sm font-medium'>
        {person.name}
      </span>
    </button>
    {/* A patient added in the prototype is not saved, so has no profile. */}
    {person.id.startsWith('new-') ? null : (
      <Link
        href={`/prototype/patient/${person.id}`}
        aria-label={`Profile of ${person.name}`}
        title='Profile'
        className='ph-sensitive text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 grid w-12 shrink-0 place-items-center rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-inset'
      >
        <FileUser className='size-5' aria-hidden />
      </Link>
    )}
  </div>
)

export default PersonTile
