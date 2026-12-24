// PROTOTYPE: throwaway. One pen stroke under whatever comes next. It is drawn
// from left to right and leaves the same way.
import { useMemo } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useTourTarget } from '@/components/guided-tour/use-tour-target'
import type { TourStep } from '@/lib/guided-tour'

const EASE = [0.22, 1, 0.36, 1] as const
/** Text has its underline inside its box, a button has it below. */
const TEXT = ['guide-mark', 'guide-who', 'guide-what', 'guide-where']

const GuideStroke = ({ target }: { target?: string }) => {
  const still = useReducedMotion()
  const steps = useMemo<TourStep[] | null>(
    () => (target ? [{ target, advance: { on: 'event' } }] : null),
    [target],
  )
  const rect = useTourTarget(steps, 0)?.rect
  const inset = target && TEXT.includes(target) ? 8 : 0

  return (
    <AnimatePresence>
      {rect && target ? (
        <motion.span
          key={target}
          aria-hidden
          data-testid='guide-stroke'
          initial={{ scaleX: still ? 1 : 0, originX: 0 }}
          animate={{ scaleX: 1, originX: 0 }}
          exit={{
            scaleX: 0,
            originX: 1,
            transition: { duration: still ? 0 : 0.25, ease: EASE },
          }}
          transition={{ duration: 0.6, delay: still ? 0 : 0.25, ease: EASE }}
          style={{
            left: rect.left + inset,
            width: rect.width - inset * 2,
            top: rect.top + rect.height + (inset ? -3 : 8),
          }}
          className='bg-vital-blue-700 dark:bg-vital-blue-100 pointer-events-none fixed z-40 h-1 rounded-full'
        />
      ) : null}
    </AnimatePresence>
  )
}

export default GuideStroke
