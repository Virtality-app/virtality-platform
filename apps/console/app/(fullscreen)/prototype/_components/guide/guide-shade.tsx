// PROTOTYPE: throwaway. Dims the page, with a soft opening around one thing.
import { motion, useReducedMotion } from 'motion/react'
import type { Box } from './types'

const PAD = 12

const GuideShade = ({ box }: { box: Box }) => {
  const still = useReducedMotion()
  const opening = {
    x: box.left - PAD,
    y: box.top - PAD,
    width: box.width + PAD * 2,
    height: box.height + PAD * 2,
  }
  return (
    <motion.svg
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className='pointer-events-none fixed inset-0 z-30 size-full'
    >
      <defs>
        <filter id='guide-soft'>
          <feGaussianBlur stdDeviation='9' />
        </filter>
        <mask id='guide-opening'>
          <rect width='100%' height='100%' fill='white' />
          <motion.rect
            initial={false}
            animate={opening}
            transition={{
              duration: still ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            rx={20}
            fill='black'
            filter='url(#guide-soft)'
          />
        </mask>
      </defs>
      <rect
        width='100%'
        height='100%'
        mask='url(#guide-opening)'
        className='fill-zinc-950/15 dark:fill-black/50'
      />
    </motion.svg>
  )
}

export default GuideShade
