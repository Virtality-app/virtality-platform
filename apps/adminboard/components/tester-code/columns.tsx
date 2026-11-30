'use client'

import DateCell from '@/components/tables/date-cell'
import { TesterCodeRowActions } from '@/components/tester-code/tester-code-row-actions'
import { ColumnHeader } from '@/components/tables/header-cell'
import { Checkbox } from '@/components/ui/checkbox'
import { TesterCode } from '@virtality/db'
import { ColumnDef } from '@tanstack/react-table'
import startCase from 'lodash.startcase'

export const columns: ColumnDef<TesterCode>[] = [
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
      const id = row.getValue('id') as number | string
      return <div>{typeof id === 'string' ? id.split('-')[0] : String(id)}</div>
    },
  },
  {
    accessorKey: 'code',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
  },
  {
    accessorKey: 'usedAt',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
    cell: ({ row, column }) => <DateCell row={row} id={column.id} />,
  },
  {
    accessorKey: 'usedBy',
    header: ({ column, header }) => (
      <ColumnHeader column={column} title={startCase(header.id)} />
    ),
    cell: ({ row }) => {
      const usedBy = row.getValue('usedBy') as string | null
      return <div>{usedBy || '-'}</div>
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => <TesterCodeRowActions testerCode={row.original} />,
  },
]
