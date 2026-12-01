'use client'

import { ColumnHeader } from '@/components/tables/header-cell'
import { formatFileSize, formatLastModified } from '@/lib/bucket-browser-format'
import type { ColumnDef } from '@tanstack/react-table'
import type { BucketFolderRow, BucketObjectRow } from '@virtality/shared/utils'
import {
  bucketRowKey,
  bucketRowName,
  type BucketBrowserRow,
} from './bucket-browser-row'
import { FolderActions } from './bucket-folder-actions'
import { ObjectActions } from './bucket-object-actions'
import { BucketRowNameCell } from './bucket-row-name-cell'
import { BucketRowThumbnail } from './bucket-row-thumbnail'

export type BucketBrowserActions = {
  onRenameFolder: (folder: BucketFolderRow) => void
  onMoveFolder: (folder: BucketFolderRow) => void
  onDeleteFolder: (folder: BucketFolderRow) => void
  onViewObjectDetails: (object: BucketObjectRow) => void
  onRenameObject: (object: BucketObjectRow) => void
  onMoveObject: (object: BucketObjectRow) => void
  onReplaceObject: (object: BucketObjectRow) => void
  onDeleteObject: (object: BucketObjectRow) => void
}

const keyClassName =
  'text-muted-foreground max-w-48 truncate font-mono text-xs sm:max-w-xs'

export const createBucketBrowserColumns = (
  actions: BucketBrowserActions,
): ColumnDef<BucketBrowserRow>[] => [
  {
    id: 'preview',
    header: 'Preview',
    enableSorting: false,
    cell: ({ row }) => <BucketRowThumbnail row={row.original} />,
    meta: { headerClassName: 'w-16' },
  },
  {
    id: 'name',
    accessorFn: bucketRowName,
    header: ({ column }) => <ColumnHeader column={column} title='Name' />,
    cell: ({ row }) => <BucketRowNameCell row={row.original} />,
  },
  {
    id: 'type',
    accessorFn: (row) =>
      row.kind === 'folder' ? 'Folder' : row.object.contentType,
    header: ({ column }) => <ColumnHeader column={column} title='Type' />,
  },
  {
    id: 'size',
    accessorFn: (row) => (row.kind === 'folder' ? -1 : row.object.size),
    header: ({ column }) => <ColumnHeader column={column} title='Size' />,
    enableGlobalFilter: false,
    cell: ({ row }) =>
      row.original.kind === 'folder'
        ? '—'
        : formatFileSize(row.original.object.size),
  },
  {
    id: 'lastModified',
    accessorFn: (row) =>
      row.kind === 'folder' ? '' : (row.object.lastModified ?? ''),
    header: ({ column }) => (
      <ColumnHeader column={column} title='Last modified' />
    ),
    enableGlobalFilter: false,
    cell: ({ row }) =>
      row.original.kind === 'folder'
        ? '—'
        : formatLastModified(row.original.object.lastModified),
  },
  {
    id: 'key',
    accessorFn: bucketRowKey,
    header: 'Object key',
    enableSorting: false,
    cell: ({ row }) => (
      <div className={keyClassName} title={bucketRowKey(row.original)}>
        {bucketRowKey(row.original)}
      </div>
    ),
  },
  {
    id: 'actions',
    header: 'Actions',
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) =>
      row.original.kind === 'folder' ? (
        <FolderActions
          folder={row.original.folder}
          onRename={actions.onRenameFolder}
          onMove={actions.onMoveFolder}
          onDelete={actions.onDeleteFolder}
        />
      ) : (
        <ObjectActions
          object={row.original.object}
          onViewDetails={actions.onViewObjectDetails}
          onRename={actions.onRenameObject}
          onMove={actions.onMoveObject}
          onReplace={actions.onReplaceObject}
          onDelete={actions.onDeleteObject}
        />
      ),
    meta: { headerClassName: 'w-16 text-right', cellClassName: 'text-right' },
  },
]
