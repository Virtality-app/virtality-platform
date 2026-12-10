'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { createGameColumns } from '@/components/resources/games/columns'
import { GameDialog } from '@/components/resources/games/game-dialog'
import FilterBadge from '@/components/ui/filter-badge'
import { Button } from '@/components/ui/button'
import {
  GAME_CATALOG_STATES,
  gamePublishPreconditionLabel,
} from '@/lib/game-admin-row'
import { gameErrorMessage } from '@/lib/game-errors'
import { notify } from '@/lib/notify'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { useGameCatalog, usePublishGame } from '@virtality/react-query'
import { PlusSquare } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

type DialogTarget =
  | { kind: 'create' }
  // `row` is the game just created: it stands in until the catalog has it.
  | { kind: 'edit'; id: string; row?: GameAdminRow }

export default function GameTable() {
  const catalog = useGameCatalog()
  const { mutate: publishGame } = usePublishGame()
  const [dialog, setDialog] = useState<DialogTarget | null>(null)

  const data = useMemo(() => catalog.data ?? [], [catalog.data])
  const dialogRow =
    dialog?.kind === 'edit'
      ? (data.find((row) => row.id === dialog.id) ?? dialog.row ?? null)
      : null

  // The catalog is still loading or refreshing: an edit target may not be in
  // the list yet. Once it has settled, a missing row means the game is gone.
  const catalogSettling =
    catalog.isPending || catalog.isFetching || catalog.isError
  const editTargetMissing =
    dialog?.kind === 'edit' && dialogRow == null && !catalogSettling
  useEffect(() => {
    if (!editTargetMissing) return
    setDialog(null)
    notify.warning('That game is no longer in the catalog.')
  }, [editTargetMissing])

  const columns = useMemo(
    () =>
      createGameColumns({
        onEdit: (row) => setDialog({ kind: 'edit', id: row.id }),
        onPublish: (row) => {
          const reason = gamePublishPreconditionLabel(row)
          if (reason) {
            notify.error(reason)
            return
          }
          publishGame(
            { id: row.id },
            {
              onSuccess: () => notify.success(`Published ${row.title}`),
              onError: (error) =>
                notify.error('Failed to publish game', gameErrorMessage(error)),
            },
          )
        },
      }),
    [publishGame],
  )

  const { table, globalFilter, setGlobalFilter, setColumnFilters } =
    useResourceTable({
      tableId: 'games',
      data,
      columns,
      enableColumnFilters: true,
      getRowId: (row) => row.id,
    })

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
        filters={
          <div className='flex flex-wrap gap-2'>
            {GAME_CATALOG_STATES.map((state) => (
              <FilterBadge
                key={state}
                name={state}
                onClick={() => {
                  setColumnFilters((current) => {
                    const existing = current.find(
                      (filter) => filter.id === 'state',
                    )
                    const selected = new Set(
                      Array.isArray(existing?.value)
                        ? (existing.value as string[])
                        : [],
                    )
                    if (selected.has(state)) selected.delete(state)
                    else selected.add(state)
                    return [
                      ...current.filter((filter) => filter.id !== 'state'),
                      { id: 'state', value: [...selected] },
                    ]
                  })
                }}
              />
            ))}
          </div>
        }
      >
        <Button
          variant='primary'
          className='ml-auto flex items-center'
          onClick={() => setDialog({ kind: 'create' })}
        >
          <PlusSquare />
          Create
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={catalog.isPending}
        rowNavigation={(id) => setDialog({ kind: 'edit', id })}
        errorState={
          catalog.isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load Games."
              error={catalog.error}
              onRetry={() => void catalog.refetch()}
              isRetrying={catalog.isRefetching}
            />
          ) : undefined
        }
        emptyState={
          data.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title='No Games yet.'
              description='Create one with the Game ID the headset build uses. Physios see it in the Console once it is published.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No Games match your search or filters.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
      <GameDialog
        open={dialog != null && !editTargetMissing}
        awaitingRow={
          dialog?.kind === 'edit' && dialogRow == null && catalogSettling
        }
        row={dialogRow}
        onCreated={(row) => setDialog({ kind: 'edit', id: row.id, row })}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
      />
    </div>
  )
}
