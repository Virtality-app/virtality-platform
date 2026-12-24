// PROTOTYPE: throwaway. How far along, and the way out.
/* eslint-disable i18next/no-literal-string */
import { Button } from '@virtality/ui/components/button'
import { HINTS } from './next-hint'

const GuideSteps = ({ step, onSkip }: { step: number; onSkip: () => void }) => (
  <div className='fixed top-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 md:top-10'>
    <span className='text-foreground/80 text-base tabular-nums'>
      Practice, {step} of {HINTS}
    </span>
    <Button variant='ghost' className='h-11 text-base' onClick={onSkip}>
      Skip
    </Button>
  </div>
)

export default GuideSteps
