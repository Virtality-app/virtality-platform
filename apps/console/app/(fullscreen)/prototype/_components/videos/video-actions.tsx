// PROTOTYPE: throwaway. Nothing to press while the headset is off.
/* eslint-disable i18next/no-literal-string */
import { Button } from '@virtality/ui/components/button'
import { needsStorageWarning } from '@/app/(app)/vr-video/_components/storage-warning-dialog'
import { formatByteSize } from '@/lib/headset-library-format'
import type { HeadsetLibraryRow } from '@/lib/headset-library-rows'
import AskFirst from '../shared/ask-first'

export type VideoCommands = {
  connected: boolean
  freeBytes: number | null
  onDownload: () => void
  onPause: () => void
  onCancel: () => void
  onDelete: () => void
}

const VideoActions = ({
  row,
  connected,
  freeBytes,
  onDownload,
  onPause,
  onCancel,
  onDelete,
}: { row: HeadsetLibraryRow } & VideoCommands) => {
  if (!connected) return null
  const { cell, sizeBytes } = row
  const button = (label: string, act: () => void) => (
    <Button
      type='button'
      variant='outline'
      className='h-11 text-base'
      aria-label={`${label}: ${row.title}`}
      onClick={act}
    >
      {label}
    </Button>
  )
  const download = (label: string) =>
    needsStorageWarning(sizeBytes, freeBytes) ? (
      <span className='text-muted-foreground max-w-56'>
        Needs {formatByteSize(sizeBytes)}. Remove a video to make room.
      </span>
    ) : (
      button(label, onDownload)
    )

  switch (cell.type) {
    case 'on-headset':
    case 'not-in-catalog':
      return (
        <AskFirst
          className='text-muted-foreground'
          label='Remove'
          question='Remove it from the headset? You can download it again.'
          confirm='Remove'
          onConfirm={onDelete}
        />
      )
    case 'absent':
      return download('Download')
    case 'failed':
      return cell.reason === 'unavailable' ? null : download('Try again')
    case 'requested':
      return button('Cancel', onCancel)
    // Cancel is never where Download was, so a double tap can't undo it.
    case 'downloading':
      return (
        <span className='flex gap-2'>
          {button('Cancel', onCancel)}
          {button('Pause', onPause)}
        </span>
      )
    case 'paused':
      return (
        <span className='flex gap-2'>
          {button('Cancel', onCancel)}
          {button('Continue', onDownload)}
        </span>
      )
    default:
      return null
  }
}

export default VideoActions
