// PROTOTYPE: throwaway. Your programs, then ready-made ones to start from. The
// "from scratch or template?" step is gone: tapping one is the choice.
/* eslint-disable i18next/no-literal-string */
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Plus } from 'lucide-react'
import {
  useExercise,
  useReusablePrograms,
  useStarterTemplates,
} from '@virtality/react-query'
import { Button } from '@virtality/ui/components/button'
import { Input } from '@virtality/ui/components/input'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { filterProgramsBySearch } from '@/lib/program-library'
import PageFrame from '../shared/page-frame'
import Section from '../shared/section'
import ProgramRow from './program-row'

const ProgramsPage = () => {
  const [query, setQuery] = useState('')
  const programs = useReusablePrograms()
  const templates = useStarterTemplates()
  const { data: exercises } = useExercise()
  const mine = filterProgramsBySearch(programs.data ?? [], query)
  const ready = filterProgramsBySearch(templates.data ?? [], query)
  const total = (programs.data?.length ?? 0) + (templates.data?.length ?? 0)

  return (
    <PageFrame
      title='Programs'
      lead='The exercises a patient does in one session, in order.'
      action={
        <Button asChild variant='primary' className='h-11 px-6 text-base'>
          <Link href='/prototype/programs/new'>
            <Plus /> New program
          </Link>
        </Button>
      }
    >
      {total > 8 ? (
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Find a program'
          aria-label='Find a program'
          className='-mb-4 h-12 text-base md:text-base'
        />
      ) : null}
      {programs.isPending ? (
        <Skeleton className='h-96' />
      ) : (
        <Section title='Yours'>
          {mine.map((program) => (
            <ProgramRow
              key={program.id}
              href={`/prototype/programs/${program.id}`}
              name={program.name}
              rows={program.exercises}
              catalog={exercises}
              when={`changed ${formatDistanceToNow(new Date(program.updatedAt), { addSuffix: true })}`}
            />
          ))}
          {mine.length ? null : (
            <p className='text-muted-foreground px-2 py-6'>
              {query
                ? `No program of yours is called “${query}”.`
                : 'None yet. Open a ready-made one below, or start a new one.'}
            </p>
          )}
        </Section>
      )}
      {ready.length ? (
        <Section
          title='Ready-made'
          lead='Open one, change what you like and save it as yours.'
        >
          {ready.map((program) => (
            <ProgramRow
              key={program.id}
              href={`/prototype/programs/new?from=${program.id}`}
              name={program.name}
              rows={program.exercises}
              catalog={exercises}
            />
          ))}
        </Section>
      ) : null}
    </PageFrame>
  )
}

export default ProgramsPage
