// PROTOTYPE: throwaway. The crystal from the thank-you page. It opens the guide
// at full size, then shrinks and flies to whatever comes next.
'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import { motion, useReducedMotion } from 'motion/react'
import { useTourTarget } from '@/components/guided-tour/use-tour-target'
import type { TourStep } from '@/lib/guided-tour'

const GuideCrystal = dynamic(() => import('./guide-crystal'), { ssr: false })

/** Drawn once at this size and scaled, so moving it never redraws it. */
const SIZE = 480
const SMALL = 84

const GuideLight = ({ target }: { target: string }) => {
  const still = useReducedMotion()
  const steps = useMemo<TourStep[]>(
    () => [{ target, advance: { on: 'event' } }],
    [target],
  )
  const rect = useTourTarget(steps, 0)?.rect
  if (!rect) return null

  const stage = target === 'guide-stage'
  const home = target === 'guide-home'
  // Big in the middle of the stage, small in its own place next to the words,
  // and just above the corner of anything to tap, clear of the labels.
  const size = stage ? Math.min(rect.height, rect.width) : SMALL
  const x =
    stage || home
      ? rect.left + rect.width / 2
      : Math.min(rect.left + rect.width - 6, window.innerWidth - SMALL / 2)
  const y = stage || home ? rect.top + rect.height / 2 : rect.top - 20

  return (
    <motion.div
      aria-hidden
      data-testid='guide-light'
      initial={{ opacity: 0, x: x - SIZE / 2, y: y - SIZE / 2, scale: 0.4 }}
      animate={{
        opacity: 1,
        x: x - SIZE / 2,
        y: y - SIZE / 2,
        scale: size / SIZE,
      }}
      transition={
        still
          ? { duration: 0 }
          : { type: 'spring', stiffness: 90, damping: 17, mass: 0.9 }
      }
      style={{ width: SIZE, height: SIZE }}
      className='pointer-events-none fixed top-0 left-0 z-40'
    >
      <GuideCrystal />
    </motion.div>
  )
}

export default GuideLight
