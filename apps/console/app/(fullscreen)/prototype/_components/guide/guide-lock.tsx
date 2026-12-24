// PROTOTYPE: throwaway. Only the current step can be used. Everything else is
// there to look at until its turn.
import type { ReactNode, SyntheticEvent } from 'react'
import { cn } from '@/lib/utils'
import type { Hint } from './next-hint'

/** Later parts of the sentence step back. Whole names, for Tailwind. */
const LATER: Record<string, string> = {
  'guide-who':
    '[&_[data-tour=guide-sentence]]:text-foreground/30 [&_[data-tour=guide-who]]:text-foreground',
  'guide-what':
    '[&_[data-tour=guide-sentence]]:text-foreground/30 [&_[data-tour=guide-who]]:text-foreground [&_[data-tour=guide-what]]:text-foreground',
  'guide-picker': '[&_[data-tour=guide-sentence]]:text-foreground/30',
}

const GuideLock = ({
  hint,
  onNudge,
  children,
}: {
  hint: Hint | null
  onNudge: () => void
  children: ReactNode
}) => {
  const guard = (event: SyntheticEvent) => {
    const el = event.target as Element
    const allowed =
      hint && el.closest(`[data-tour=${hint.within ?? hint.target}]`)
    if (allowed) return
    event.preventDefault()
    event.stopPropagation()
    if (event.type === 'click') onNudge()
  }

  return (
    <main
      onPointerDownCapture={guard}
      onMouseDownCapture={guard}
      onClickCapture={guard}
      onKeyDownCapture={(event) => {
        if (event.key !== 'Tab') guard(event)
      }}
      className={cn(
        'bg-background flex min-h-svh flex-col pb-16',
        // Room for the words between things.
        '[&_[data-tour=guide-picker]]:mt-12 [&_[data-tour=guide-transport]]:mt-16',
        '[&_[data-tour=guide-sentence]]:transition-colors [&_[data-tour=guide-sentence]]:duration-300',
        // Still in front of its turn.
        hint?.target !== 'guide-start' &&
          '[&_[data-tour=guide-start]]:opacity-30',
        hint && LATER[hint.target],
      )}
    >
      {children}
    </main>
  )
}

export default GuideLock
