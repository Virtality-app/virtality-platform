'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { PlusSquare } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useExercise } from '@virtality/react-query'
import type { Exercise } from '@virtality/db'
import { ExerciseDraftList } from '@/components/resources/exercises/exercise-draft-list'
import { ExerciseMediaDialog } from '@/components/resources/exercises/exercise-media-dialog'
import { ExerciseTableFilters } from '@/components/resources/exercises/exercise-table-filters'
import { Button } from '@/components/ui/button'
import { createExerciseColumns } from '@/components/resources/exercises/columns'
import { EXERCISE_WIZARD_CREATE_PATH } from '@/lib/exercise-wizard-constants'
import {
  buildExerciseColumnFilters,
  EMPTY_EXERCISE_TABLE_FILTERS,
  listExerciseValues,
  type ExerciseTableFilters as Filters,
} from '@/lib/exercise-table-filters'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'

const ExerciseTable = () => {
  const { data, isPending, isError, error, refetch, isRefetching } =
    useExercise({ includeDisabled: true })
  const [filters, setFilters] = useState<Filters>(EMPTY_EXERCISE_TABLE_FILTERS)
  const [editingMedia, setEditingMedia] = useState<Exercise | null>(null)
  const columns = useMemo(
    () => createExerciseColumns({ onEditMedia: setEditingMedia }),
    [],
  )
  const { table, globalFilter, setGlobalFilter, setColumnFilters } =
    useResourceTable({
      tableId: 'exercises',
      data: data ?? [],
      columns,
      enableColumnFilters: true,
    })

  const categories = useMemo(
    () => listExerciseValues(data ?? [], 'category'),
    [data],
  )
  const directions = useMemo(
    () => listExerciseValues(data ?? [], 'direction'),
    [data],
  )

  const applyFilters = (next: Filters) => {
    setFilters(next)
    setColumnFilters(buildExerciseColumnFilters(next))
  }

  return (
    <div>
      <ExerciseDraftList />
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <ExerciseTableFilters
            categories={categories}
            directions={directions}
            value={filters}
            onChange={applyFilters}
            onReset={() => applyFilters(EMPTY_EXERCISE_TABLE_FILTERS)}
          />
        }
      >
        <Button asChild variant='primary' className='ml-auto flex items-center'>
          <Link
            href={EXERCISE_WIZARD_CREATE_PATH}
            data-testid='create-exercise-link'
          >
            <PlusSquare />
            Create exercise
          </Link>
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={isPending}
        errorState={
          isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load exercises."
              error={error}
              onRetry={() => void refetch()}
              isRetrying={isRefetching}
            />
          ) : undefined
        }
        emptyState={
          (data?.length ?? 0) === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No exercises yet.'
              description='Create one to add it to the catalog. New exercises stay hidden from clinicians until you enable them.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No exercises match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
      {editingMedia ? (
        <ExerciseMediaDialog
          key={editingMedia.id}
          exercise={editingMedia}
          onClose={() => setEditingMedia(null)}
        />
      ) : null}
    </div>
  )
}

export default ExerciseTable
