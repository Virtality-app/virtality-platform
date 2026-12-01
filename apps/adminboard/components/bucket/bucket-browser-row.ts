import type { BucketFolderRow, BucketObjectRow } from '@virtality/shared/utils'

/** One row of the Bucket browser: a folder or a bucket object. */
export type BucketBrowserRow =
  | { kind: 'folder'; id: string; folder: BucketFolderRow }
  | { kind: 'object'; id: string; object: BucketObjectRow }

/** Folders first, then objects, each in the order the bucket listed them. */
export function toBucketBrowserRows(
  folders: BucketFolderRow[],
  objects: BucketObjectRow[],
): BucketBrowserRow[] {
  return [
    ...folders.map((folder) => ({
      kind: 'folder' as const,
      id: `folder:${folder.prefix}`,
      folder,
    })),
    ...objects.map((object) => ({
      kind: 'object' as const,
      id: `object:${object.objectKey}`,
      object,
    })),
  ]
}

export function bucketRowName(row: BucketBrowserRow): string {
  return row.kind === 'folder' ? row.folder.name : row.object.name
}

export function bucketRowKey(row: BucketBrowserRow): string {
  return row.kind === 'folder' ? row.folder.prefix : row.object.objectKey
}
