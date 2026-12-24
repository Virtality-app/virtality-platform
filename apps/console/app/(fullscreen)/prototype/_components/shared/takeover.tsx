// PROTOTYPE: throwaway. Gives a running session the whole screen.
/* eslint-disable i18next/no-literal-string */
import { ArrowLeft } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import LiveSession from './live-session'
import type { Clinic } from './use-clinic'
import type { Session } from './types'

const Takeover = ({
  clinic,
  session,
  onLeave,
}: {
  clinic: Clinic
  session: Session
  onLeave: () => void
}) => (
  <div className='flex flex-1 flex-col gap-6 p-6 md:p-10'>
    <Button
      variant='ghost'
      className='text-muted-foreground h-11 self-start text-base'
      onClick={onLeave}
    >
      <ArrowLeft /> Start another patient
    </Button>
    <div className='mx-auto flex w-full max-w-6xl flex-1 items-center'>
      <LiveSession clinic={clinic} session={session} onFinished={onLeave} />
    </div>
  </div>
)

export default Takeover
