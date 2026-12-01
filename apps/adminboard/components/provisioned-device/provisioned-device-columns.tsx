'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import { provisionedDeviceStatusLabel } from '@/lib/provisioned-device-display'
import type { ColumnDef } from '@tanstack/react-table'
import type { ProvisionedDeviceListItem } from '@virtality/react-query'
import { Badge } from '@virtality/ui/components/badge'
import { AccessCodeLink } from './access-code-link'
import { DeviceOwnerLink } from './device-owner-link'
import { ProvisionedDeviceActions } from './provisioned-device-actions'

type ProvisionedDeviceColumnOptions = {
  onPair: (device: ProvisionedDeviceListItem) => void
  onMove: (device: ProvisionedDeviceListItem) => void
  /** Inside one code's headsets dialog: no code column, modal actions menu. */
  inDialog: boolean
}

export const createProvisionedDeviceColumns = ({
  onPair,
  onMove,
  inDialog,
}: ProvisionedDeviceColumnOptions): ColumnDef<ProvisionedDeviceListItem>[] => [
  {
    accessorKey: 'name',
    header: ({ column }) => <ColumnHeader column={column} title='Name' />,
    meta: { cellClassName: 'font-medium' },
  },
  {
    id: 'status',
    accessorFn: provisionedDeviceStatusLabel,
    header: ({ column }) => <ColumnHeader column={column} title='Status' />,
    cell: ({ row, getValue }) => (
      <Badge variant={row.original.paired ? 'secondary' : 'outline'}>
        {getValue<string>()}
      </Badge>
    ),
  },
  ...(inDialog
    ? []
    : [
        {
          id: 'accessCode',
          accessorFn: (device) => device.accessCode ?? '',
          header: ({ column }) => (
            <ColumnHeader column={column} title='Access Code' />
          ),
          cell: ({ row }) => <AccessCodeLink code={row.original.accessCode} />,
        } satisfies ColumnDef<ProvisionedDeviceListItem>,
      ]),
  {
    id: 'customer',
    accessorFn: (device) => device.owner?.name ?? '',
    header: ({ column }) => <ColumnHeader column={column} title='Customer' />,
    cell: ({ row }) => <DeviceOwnerLink owner={row.original.owner} />,
  },
  {
    id: 'headset',
    accessorFn: (device) => device.deviceId ?? '—',
    header: 'Headset',
    enableSorting: false,
    meta: { cellClassName: 'font-mono text-xs' },
  },
  {
    id: 'actions',
    header: () => <span className='sr-only'>Actions</span>,
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => (
      <ProvisionedDeviceActions
        device={row.original}
        onPair={onPair}
        onMove={onMove}
        inDialog={inDialog}
      />
    ),
    meta: { headerClassName: 'w-8' },
  },
]
