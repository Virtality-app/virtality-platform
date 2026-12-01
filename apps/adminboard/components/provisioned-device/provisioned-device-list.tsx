'use client'

import EmptyState from '@/components/shared/empty-state'
import type { ProvisionedDeviceListItem } from '@virtality/react-query'
import {
  DataTableBody,
  DataTableFooter,
  DataTableHeader,
} from '@virtality/ui/components/data-table'
import { useResourceTable } from '@virtality/ui/lib/use-resource-table'
import { createProvisionedDeviceColumns } from './provisioned-device-columns'

type ProvisionedDeviceListProps = {
  devices: ProvisionedDeviceListItem[]
  emptyTitle: string
  emptyDescription?: string
  onPair: (device: ProvisionedDeviceListItem) => void
  onMove: (device: ProvisionedDeviceListItem) => void
  /**
   * The list is inside one code's headsets dialog: the code column is
   * left out, and the actions menu is modal (see ProvisionedDeviceActions).
   * A code holds a few headsets, so the dialog shows no search box.
   */
  inDialog?: boolean
}

export function ProvisionedDeviceList({
  devices,
  emptyTitle,
  emptyDescription,
  onPair,
  onMove,
  inDialog = false,
}: ProvisionedDeviceListProps) {
  const columns = createProvisionedDeviceColumns({ onPair, onMove, inDialog })
  const { table, globalFilter, setGlobalFilter } = useResourceTable({
    tableId: 'provisioned-devices',
    data: devices,
    columns,
    getRowId: (device) => device.id,
  })

  return (
    <div>
      {inDialog ? null : (
        <DataTableHeader
          table={table}
          globalFilter={globalFilter}
          setGlobalFilter={setGlobalFilter}
        />
      )}
      <DataTableBody
        table={table}
        columns={columns}
        emptyState={
          devices.length === 0 ? (
            <EmptyState
              className='rounded-none border-0'
              title={emptyTitle}
              description={emptyDescription}
            />
          ) : (
            <EmptyState
              className='rounded-none border-0'
              title='No headsets match your search.'
            />
          )
        }
      />
      <DataTableFooter table={table} />
    </div>
  )
}
