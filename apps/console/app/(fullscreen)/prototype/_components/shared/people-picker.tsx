// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Input } from '@virtality/ui/components/input'
import { cn } from '@/lib/utils'
import Face from './face'
import { matches } from './find'
import type { Clinic } from './use-clinic'
import type { Person } from './types'

/** Find a patient, or add one by typing a name nobody has. */
const PeoplePicker = ({
  clinic,
  onPick,
  selectedId,
  limit = 8,
  className,
  autoFocus,
  includeLive,
}: {
  clinic: Clinic
  onPick: (person: Person) => void
  selectedId?: string
  limit?: number
  className?: string
  autoFocus?: boolean
  /** Also list patients who are in a session right now. */
  includeLive?: boolean
}) => {
  const [query, setQuery] = useState('')
  const found = clinic.people.filter(
    (p) =>
      (!query || matches(query, p.name)) &&
      (includeLive || !clinic.sessions.some((s) => s.patient.id === p.id)),
  )

  return (
    <div className='flex w-full flex-col gap-3'>
      <Input
        value={query}
        autoFocus={autoFocus}
        onChange={(event) => setQuery(event.target.value)}
        placeholder='Find or add a patient'
        aria-label='Find or add a patient'
        className='h-12 text-base md:text-base'
      />
      <div className={cn('grid grid-cols-2 gap-2 md:grid-cols-4', className)}>
        {found.slice(0, limit).map((person) => (
          <button
            key={person.id}
            type='button'
            aria-pressed={person.id === selectedId}
            onClick={() => onPick(person)}
            className={cn(
              'hover:bg-muted focus-visible:ring-ring/50 flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-left outline-none focus-visible:ring-[3px]',
              person.id === selectedId && 'border-foreground bg-muted',
            )}
          >
            <Face person={person} />
            <span className='ph-sensitive line-clamp-2 text-sm font-medium'>
              {person.name}
            </span>
          </button>
        ))}
        {query.trim() && !found.some((p) => p.name === query.trim()) ? (
          <button
            type='button'
            onClick={() => onPick(clinic.addPerson(query.trim()))}
            className='hover:bg-muted focus-visible:ring-ring/50 flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-[3px]'
          >
            <Plus className='size-5 shrink-0' aria-hidden />
            Add “{query.trim()}” as a new patient
          </button>
        ) : null}
      </div>
      {!query && found.length > limit ? (
        <p className='text-muted-foreground text-sm'>
          {found.length - limit} more. Type a name to find them.
        </p>
      ) : null}
    </div>
  )
}

export default PeoplePicker
