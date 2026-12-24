// PROTOTYPE: throwaway. One line that says what to do next. The light rests
// here when there is nothing to point at.
/* eslint-disable i18next/no-literal-string */
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@virtality/ui/components/button'
import { HINTS, type Hint } from './next-hint'

const GuideLine = ({ hint, onSkip }: { hint: Hint; onSkip: () => void }) => {
  const still = useReducedMotion()
  return (
    <div className='bg-background fixed inset-x-0 top-0 z-30 flex min-h-24 items-center gap-4 border-b px-6 py-2 md:px-10'>
      <span
        aria-hidden
        data-tour='guide-home'
        className='size-16 shrink-0 max-sm:hidden'
      />
      <p aria-live='polite' className='min-w-0 flex-1 text-lg md:text-xl'>
        <motion.span
          key={hint.text}
          initial={still ? false : { opacity: 0, filter: 'blur(6px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.35 }}
          className='block font-medium text-pretty'
        >
          {hint.text}
        </motion.span>
        <span className='text-muted-foreground block text-sm tabular-nums'>
          Practice, step {hint.step} of {HINTS}
        </span>
      </p>
      <Button variant='ghost' className='h-11 text-base' onClick={onSkip}>
        Skip
      </Button>
    </div>
  )
}

export default GuideLine
