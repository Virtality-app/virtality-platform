// PROTOTYPE: throwaway. One line that says what to do next.
/* eslint-disable i18next/no-literal-string */
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@virtality/ui/components/button'
import { HINTS, type Hint } from './next-hint'

const GuideLine = ({ hint, onSkip }: { hint: Hint; onSkip: () => void }) => {
  const still = useReducedMotion()
  return (
    <div className='bg-background fixed inset-x-0 top-0 z-30 px-6 pt-6 pb-2 md:px-10'>
      <div className='mx-auto flex min-h-16 max-w-5xl items-start justify-between gap-6'>
        <p aria-live='polite' className='min-w-0'>
          <motion.span
            key={hint.text}
            initial={still ? false : { opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.4 }}
            className='block text-xl font-medium text-balance md:text-2xl'
          >
            {hint.text}
          </motion.span>
          <span className='text-muted-foreground block text-sm tabular-nums'>
            Practice, {hint.step} of {HINTS}
          </span>
        </p>
        <Button
          variant='ghost'
          className='-mr-4 h-11 text-base'
          onClick={onSkip}
        >
          Skip
        </Button>
      </div>
    </div>
  )
}

export default GuideLine
