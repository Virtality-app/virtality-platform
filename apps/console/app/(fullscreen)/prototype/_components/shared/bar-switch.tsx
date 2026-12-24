// PROTOTYPE: throwaway.
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** One thing about the world to pretend. Reads as how it is now. */
const BarSwitch = ({
  on,
  title,
  onToggle,
  children,
}: {
  on: boolean
  title: string
  onToggle: () => void
  children: ReactNode
}) => (
  <button
    type='button'
    aria-pressed={on}
    title={title}
    onClick={onToggle}
    className={cn(
      'flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-white [&_svg]:size-4',
      on ? 'bg-green-700' : 'bg-white/15 hover:bg-white/25',
    )}
  >
    {children}
  </button>
)

export default BarSwitch
