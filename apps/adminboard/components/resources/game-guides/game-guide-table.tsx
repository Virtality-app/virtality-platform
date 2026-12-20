'use client'

import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { Button } from '@/components/ui/button'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { useGameGuides } from '@virtality/react-query'
import { Film, PlusSquare } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AssignGameGuideDialog } from './assign-game-guide-dialog'
import { ClearGameGuideDialog } from './clear-game-guide-dialog'
import {
  createGameGuideColumns,
  toGameGuideRows,
  type GameGuideRow,
} from './game-guide-columns'
import { GameGuidePlayerDialog } from './game-guide-player-dialog'

type DialogTarget =
  | { kind: 'add' }
  | { kind: 'change' | 'remove' | 'play'; row: GameGuideRow }

/** Guides that have a video, with Add video for the ones that don't. */
export default function GameGuideTable() {
  const guides = useGameGuides()
  const [dialog, setDialog] = useState<DialogTarget | null>(null)

  const data = useMemo(() => toGameGuideRows(guides.data ?? []), [guides.data])
  const freeSlots = useMemo(
    () =>
      (guides.data ?? [])
        .filter((guide) => !guide.objectKey)
        .map((guide) => guide.slot),
    [guides.data],
  )

  const columns = useMemo(
    () =>
      createGameGuideColumns({
        onPlay: (row) => setDialog({ kind: 'play', row }),
        onChange: (row) => setDialog({ kind: 'change', row }),
        onRemove: (row) => setDialog({ kind: 'remove', row }),
      }),
    [],
  )

  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'game-guides',
    data,
    columns,
    getRowId: (row) => row.slot,
  })

  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null)
  }
  const target = dialog && dialog.kind !== 'add' ? dialog.row : null
  const allHaveVideo = !guides.isPending && freeSlots.length === 0

  return (
    <div>
      <DataTableHeader
        table={table}
        globalFilter={globalFilter}
        setGlobalFilter={setGlobalFilter}
      >
        <Button
          variant='primary'
          className='ml-auto flex items-center'
          disabled={guides.isPending || allHaveVideo}
          title={allHaveVideo ? 'Every guide has a video.' : undefined}
          onClick={() => setDialog({ kind: 'add' })}
        >
          <PlusSquare />
          Add video
        </Button>
      </DataTableHeader>
      <DataTableBody
        table={table}
        columns={columns}
        isLoading={guides.isPending}
        errorState={
          guides.isError ? (
            <ErrorState
              className='rounded-none border-0'
              title="Couldn't load the game guides."
              error={guides.error}
              onRetry={() => void guides.refetch()}
              isRetrying={guides.isRefetching}
            />
          ) : undefined
        }
        emptyState={
          data.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              icon={Film}
              title='No guide videos yet.'
              description='Add a video to a guide and the console plays it there. Until then the console shows the guide without a video.'
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No guides match your search.'
            />
          )
        }
      />
      <DataTableFooter table={table} />

      <AssignGameGuideDialog
        open={dialog?.kind === 'add' || dialog?.kind === 'change'}
        onOpenChange={closeDialog}
        slot={dialog?.kind === 'change' ? dialog.row.slot : undefined}
        freeSlots={freeSlots}
      />
      {target ? (
        <>
          <ClearGameGuideDialog
            guide={target}
            title={target.title}
            open={dialog?.kind === 'remove'}
            onOpenChange={closeDialog}
          />
          <GameGuidePlayerDialog
            title={target.title}
            objectKey={target.objectKey}
            src={target.cdnUrl}
            open={dialog?.kind === 'play'}
            onOpenChange={closeDialog}
          />
        </>
      ) : null}
    </div>
  )
}
