// PROTOTYPE: throwaway. One video, one state, the one or two things to do.
/* eslint-disable i18next/no-literal-string */
import { cn } from '@/lib/utils'
import {
  formatActivityLabel,
  formatByteSize,
  formatDurationLabel,
} from '@/lib/headset-library-format'
import type { HeadsetLibraryRow } from '@/lib/headset-library-rows'
import { useClientT } from '@/i18n/use-client-t'
import { videoDownloadFailureCopy } from '@/lib/video-download-failure-copy'
import type { Translate } from '@/i18n/translate'
import VideoActions, { type VideoCommands } from './video-actions'

function stateOf(cell: HeadsetLibraryRow['cell'], t: Translate): string {
  switch (cell.type) {
    case 'on-headset':
    case 'offline-on-headset':
      return 'On the headset'
    case 'requested':
      return 'Starting'
    case 'offline-requested':
      return 'Starts when the headset is on'
    case 'downloading':
    case 'offline-downloading':
      return `${cell.percent}%${cell.stalled ? ', not moving' : ''}`
    case 'paused':
    case 'offline-paused':
      return `Paused at ${formatByteSize(cell.bytesDownloaded)}`
    case 'failed':
    case 'offline-failed':
      return (
        videoDownloadFailureCopy(cell.reason, t).copy ?? 'It didn’t download'
      )
    case 'not-in-catalog':
      return 'No longer offered'
    case 'absent':
      return ''
    case 'offline-absent':
      return 'Not on the headset'
  }
}

const VideoRow = ({
  row,
  ...commands
}: { row: HeadsetLibraryRow } & VideoCommands) => {
  const { t } = useClientT('vr-video')
  const { cell } = row
  const here = cell.type === 'on-headset' || cell.type === 'offline-on-headset'
  const percent =
    cell.type === 'downloading' || cell.type === 'offline-downloading'
      ? cell.percent
      : null
  const about = [
    formatActivityLabel(row.activity),
    formatDurationLabel(row.durationSec),
    here || !row.sizeBytes ? null : formatByteSize(row.sizeBytes),
  ].filter(Boolean)

  return (
    <div className='flex flex-wrap items-center gap-x-4 gap-y-3 px-2 py-3'>
      <span
        style={
          row.thumbnailUrl
            ? { backgroundImage: `url("${row.thumbnailUrl}")` }
            : undefined
        }
        className='bg-muted h-14 w-24 shrink-0 rounded-md bg-cover bg-center'
      />
      <div className='min-w-40 flex-1'>
        <p className='text-lg font-medium break-words'>
          {row.inCatalog ? row.title : 'An older video'}
        </p>
        <p className='text-muted-foreground tabular-nums'>{about.join(', ')}</p>
        {percent === null ? null : (
          <div
            role='progressbar'
            aria-label={`Downloading ${row.title}`}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className='bg-muted mt-2 h-1.5 max-w-80 overflow-hidden rounded-full'
          >
            <div
              className='bg-foreground h-full origin-left transition-transform duration-300'
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>
        )}
      </div>
      <p
        className={cn(
          'max-w-64 tabular-nums',
          !here && 'text-muted-foreground',
        )}
      >
        {stateOf(cell, t)}
      </p>
      <VideoActions row={row} {...commands} />
    </div>
  )
}

export default VideoRow
