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
import type { GameGuideItem } from '@virtality/shared/types'
import { useGameGuides } from '@virtality/react-query'
import { Film, PlusSquare } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AddGameGuideDialog } from './add-game-guide-dialog'
import { ChangeGameGuideVideoDialog } from './change-game-guide-video-dialog'
import { createGameGuideColumns } from './game-guide-columns'
import { GameGuidePlayerDialog } from './game-guide-player-dialog'
import { RemoveGameGuideDialog } from './remove-game-guide-dialog'

type DialogTarget =
  | { kind: 'add' }
  | { kind: 'change' | 'remove' | 'play'; guide: GameGuideItem }

/** Every guide video, with Add video, and a player on each thumbnail. */
export default function GameGuideTable() {
  const guides = useGameGuides()
  const [dialog, setDialog] = useState<DialogTarget | null>(null)

  const data = useMemo(() => guides.data ?? [], [guides.data])
  const columns = useMemo(
    () =>
      createGameGuideColumns({
        onPlay: (guide) => setDialog({ kind: 'play', guide }),
        onChange: (guide) => setDialog({ kind: 'change', guide }),
        onRemove: (guide) => setDialog({ kind: 'remove', guide }),
      }),
    [],
  )

  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'game-guides',
    data,
    columns,
    getRowId: (guide) => guide.guideKey,
  })

  const closeDialog = (open: boolean) => {
    if (!open) setDialog(null)
  }
  const target = dialog && dialog.kind !== 'add' ? dialog.guide : null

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
              description='Add a video with the Guide ID the console asks for. Until then the console shows that step without a video.'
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

      <AddGameGuideDialog
        open={dialog?.kind === 'add'}
        onOpenChange={closeDialog}
      />
      {target ? (
        <>
          <ChangeGameGuideVideoDialog
            guide={target}
            open={dialog?.kind === 'change'}
            onOpenChange={closeDialog}
          />
          <RemoveGameGuideDialog
            guide={target}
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
