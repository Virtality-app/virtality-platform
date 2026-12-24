// PROTOTYPE: throwaway.

import { cn } from '@/lib/utils'
import { clock } from './session-clock'
import type { Session } from './types'

const PHASE = {
  scan: 'Scanning the room',
  'scan-lost': 'Room scan not saved',
  scanned: 'Room scanned',
  download: 'Downloading',
  waiting: 'Waiting for headset',
  running: 'In session',
  paused: 'Paused',
  done: 'Finished',
}

/** Sessions going on elsewhere. Nothing is shown when there are none. */
const LiveStrip = ({
  sessions,
  onOpen,
}: {
  sessions: Session[]
  onOpen: (id: string) => void
}) =>
  sessions.length ? (
    <div className='flex flex-wrap gap-2'>
      {sessions.map((session) => (
        <button
          key={session.id}
          type='button'
          onClick={() => onOpen(session.id)}
          className='hover:bg-muted focus-visible:ring-ring/50 flex h-11 cursor-pointer items-center gap-2 rounded-full border border-emerald-500/40 px-4 text-sm outline-none focus-visible:ring-[3px]'
        >
          <span
            className={cn(
              'size-2 rounded-full',
              session.phase === 'running'
                ? 'bg-green-600 dark:bg-green-400'
                : 'bg-muted-foreground/60',
            )}
            aria-hidden
          />
          <span className='ph-sensitive font-medium'>
            {session.patient.name}
          </span>
          <span className='text-muted-foreground tabular-nums'>
            {PHASE[session.phase]} {clock(session.elapsed)}
          </span>
        </button>
      ))}
    </div>
  ) : null

export default LiveStrip
