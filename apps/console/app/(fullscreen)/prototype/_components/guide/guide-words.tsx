// PROTOTYPE: throwaway. Words that arrive one after the other, as if said.
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export type Said = { text: string; mark?: boolean; sensitive?: boolean }

const GuideWords = ({ said }: { said: Said[] }) => {
  const still = useReducedMotion()
  const before = said.map((_, i) =>
    said.slice(0, i).reduce((n, s) => n + s.text.split(' ').length, 0),
  )

  return said.map(({ text, mark, sensitive }, i) => (
    <span key={text}>
      <span
        data-tour={mark ? 'guide-mark' : undefined}
        className={cn(mark && '-mx-2 px-2', sensitive && 'ph-sensitive')}
      >
        {text.split(' ').map((word, j) => (
          <motion.span
            key={j}
            initial={still ? false : { opacity: 0, filter: 'blur(8px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, delay: (before[i]! + j) * 0.07 }}
          >
            {j ? ' ' : ''}
            {word}
          </motion.span>
        ))}
      </span>{' '}
    </span>
  ))
}

export default GuideWords
