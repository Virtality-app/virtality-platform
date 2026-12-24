// PROTOTYPE: throwaway. Big enough to read with a headset in your hand.
/* eslint-disable i18next/no-literal-string */
import { useEffect, useState } from 'react'
import { Button } from '@virtality/ui/components/button'
import { clock } from '../shared/session-clock'

const left = (until: string) =>
  Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 1000))

const PairingCode = ({
  code,
  expiresAt,
  onCancel,
}: {
  code: string
  expiresAt: string
  onCancel: () => void
}) => {
  const [seconds, setSeconds] = useState(() => left(expiresAt))
  useEffect(() => {
    const timer = setInterval(() => setSeconds(left(expiresAt)), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])

  return (
    <div className='mt-5 flex flex-col items-start gap-3'>
      <p className='text-lg'>
        Put the headset on, open Virtality and type this code.
      </p>
      <p
        aria-label={`Code ${code.split('').join(' ')}`}
        className='font-mono text-6xl font-semibold tracking-[0.15em] tabular-nums md:text-7xl'
      >
        {code}
      </p>
      <p className='text-muted-foreground tabular-nums'>
        Works for {clock(seconds)} more. This page notices when it’s done.
      </p>
      <Button variant='outline' className='h-11 text-base' onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}

export default PairingCode
