// PROTOTYPE: throwaway. Says what to do right next to where to do it: words,
// an arrow from them, and a loop around the thing to tap.
import { motion, useReducedMotion } from 'motion/react'
import GuideShade from './guide-shade'
import { layout, loop } from './hand'
import type { Hint } from './next-hint'
import Pen from './pen'
import { useBox } from './use-box'

const GuidePointer = ({
  hint,
  nudges,
}: {
  hint: Hint
  /** Taps on something else. Each one draws the loop again. */
  nudges: number
}) => {
  const still = useReducedMotion()
  const box = useBox(hint.target)
  const lit = useBox(hint.within ?? hint.target)
  const sentence = useBox('guide-sentence')
  if (!box) return null
  const { words, arrow } = layout(hint.place, box, sentence)

  return (
    <>
      <GuideShade box={lit ?? box} />
      <svg
        key={hint.text}
        aria-hidden
        data-testid='guide-pointer'
        className='pointer-events-none fixed inset-0 z-40 size-full'
      >
        <Pen d={arrow.line} after={0.3} takes={0.4} />
        <Pen d={arrow.head} after={0.7} takes={0.15} />
        {hint.place === 'list' ? null : (
          <Pen
            key={nudges}
            d={loop(box)}
            after={nudges ? 0 : 0.8}
            takes={0.6}
          />
        )}
      </svg>
      <p
        aria-live='polite'
        style={words}
        className='pointer-events-none fixed z-40 text-2xl leading-8 font-medium text-balance'
      >
        <motion.span
          key={hint.text}
          initial={still ? false : { opacity: 0, filter: 'blur(6px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.35 }}
          className='block'
        >
          {hint.text}
        </motion.span>
      </p>
    </>
  )
}

export default GuidePointer
