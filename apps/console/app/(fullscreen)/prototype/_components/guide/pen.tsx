// PROTOTYPE: throwaway. One stroke that draws itself.
import { motion, useReducedMotion } from 'motion/react'

const Pen = ({
  d,
  after = 0,
  takes,
}: {
  d: string
  /** Seconds before the pen touches the page. */
  after?: number
  takes: number
}) => {
  const still = useReducedMotion()
  return (
    <motion.path
      d={d}
      initial={still ? false : { pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{
        pathLength: { delay: after, duration: takes, ease: [0.45, 0, 0.2, 1] },
        // Or a round cap shows as a dot before the stroke begins.
        opacity: { delay: after, duration: 0.01 },
      }}
      fill='none'
      strokeWidth={3.5}
      strokeLinecap='round'
      strokeLinejoin='round'
      className='stroke-vital-blue-700 dark:stroke-vital-blue-100'
    />
  )
}

export default Pen
