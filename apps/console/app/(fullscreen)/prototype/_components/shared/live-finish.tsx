// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { Button } from '@virtality/ui/components/button'
import { Textarea } from '@virtality/ui/components/textarea'
import { clock } from './session-clock'
import type { Session } from './types'

const LiveFinish = ({
  session,
  onDone,
}: {
  session: Session
  onDone: (note: string) => void
}) => {
  const [note, setNote] = useState('')

  return (
    <div
      data-tour='guide-finish'
      className='flex w-full max-w-xl flex-col gap-4'
    >
      <p className='text-muted-foreground text-base tabular-nums'>
        {session.activity.title}, {clock(session.elapsed)} on{' '}
        {session.headsetName}
      </p>
      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder='Note for next time (optional)'
        aria-label='Note for next time (optional)'
        className='min-h-20 text-base md:text-base'
      />
      <Button
        data-tour='guide-done'
        variant='primary'
        className='h-14 self-start px-10 text-base'
        onClick={() => onDone(note.trim())}
      >
        Done
      </Button>
    </div>
  )
}

export default LiveFinish
