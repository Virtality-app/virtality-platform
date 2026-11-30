'use client'

import { AccessCodeHeadsetsCell } from '@/components/provisioned-device/access-code-headsets-cell'
import DateCell from '@/components/tables/date-cell'
import { ColumnHeader } from '@/components/tables/header-cell'
import { TrialRedeemCodeRowActions } from '@/components/trial-redeem-code/trial-redeem-code-row-actions'
import { Checkbox } from '@/components/ui/checkbox'
import {
  humanizePlanVariantName,
  TRIAL_REDEEM_CODE_MODE_LABELS,
  TRIAL_REDEEM_DISPLAY_STATUS_LABELS,
  type TrialRedeemCodeListItem,
} from '@virtality/shared/utils'
import { ColumnDef } from '@tanstack/react-table'
import startCase from 'lodash.startcase'

export const columns: ColumnDef<TrialRedeemCodeListItem>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label='Select all'
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label='Select row'
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: '#',
    cell: ({ cell }) => <div>{cell.row.index + 1}</div>,
    enableHiding: false,
  },
  {
    accessorKey: 'id',
    cell({ row }) {
      return <div>{String(row.getValue('id'))}</div>
    },
  },
  {
    accessorKey: 'code',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
  },
  {
    accessorKey: 'mode',
    header: ({ column }) => <ColumnHeader column={column} title='Mode' />,
    cell: ({ row }) => {
      const mode = row.original.mode
      return <div>{TRIAL_REDEEM_CODE_MODE_LABELS[mode]}</div>
    },
  },
  {
    accessorKey: 'displayStatus',
    header: ({ column }) => <ColumnHeader column={column} title='Status' />,
    cell: ({ row }) => {
      const status = row.original.displayStatus
      return <div>{TRIAL_REDEEM_DISPLAY_STATUS_LABELS[status]}</div>
    },
    filterFn: (row, _columnId, filterValue) => {
      if (!Array.isArray(filterValue) || filterValue.length === 0) return true
      return filterValue.includes(row.original.displayStatus)
    },
  },
  {
    id: 'headsets',
    header: 'Headsets',
    cell: ({ row }) => <AccessCodeHeadsetsCell accessCode={row.original} />,
    enableSorting: false,
  },
  {
    accessorKey: 'trialDays',
    header: ({ column }) => <ColumnHeader column={column} title='Trial days' />,
    cell: ({ row }) => (
      <div>
        {row.original.mode === 'free_grant' ? '-' : row.original.trialDays}
      </div>
    ),
  },
  {
    accessorKey: 'variant',
    header: ({ column }) => <ColumnHeader column={column} title='Variant' />,
    cell: ({ row }) => {
      const variant = row.getValue('variant') as string | null
      return <div>{variant ? humanizePlanVariantName(variant) : '—'}</div>
    },
  },
  {
    accessorKey: 'note',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
    cell: ({ row }) => {
      const note = row.getValue('note') as string | null
      return <div>{note || '-'}</div>
    },
  },
  {
    accessorKey: 'createdAt',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
    cell: ({ row, column }) => <DateCell row={row} id={column.id} />,
  },
  {
    accessorKey: 'usedAt',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
    cell: ({ row, column }) => <DateCell row={row} id={column.id} />,
  },
  {
    id: 'actions',
    cell: ({ row }) => (
      <TrialRedeemCodeRowActions trialRedeemCode={row.original} />
    ),
  },
]
