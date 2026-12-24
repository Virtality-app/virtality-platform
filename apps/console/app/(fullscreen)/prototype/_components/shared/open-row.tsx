// PROTOTYPE: throwaway. Tap a row and it opens in place. No dialog, no page.
import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const OpenRow = ({
  label,
  value,
  empty = 'Add',
  open,
  onToggle,
  children,
  sensitive,
}: {
  label: ReactNode
  value?: ReactNode
  /** Shown when there is no value yet. */
  empty?: string
  open: boolean
  onToggle: () => void
  children: ReactNode
  sensitive?: boolean
}) => (
  <div>
    <button
      type='button'
      aria-expanded={open}
      onClick={onToggle}
      className='hover:bg-muted/60 focus-visible:ring-ring/50 flex min-h-14 w-full cursor-pointer items-center gap-4 px-2 py-3 text-left outline-none focus-visible:ring-[3px]'
    >
      <span className='text-muted-foreground w-32 shrink-0'>{label}</span>
      <span
        className={cn(
          'min-w-0 flex-1 break-words whitespace-pre-line',
          !open && 'line-clamp-3',
          !value && 'text-muted-foreground',
          sensitive && 'ph-sensitive',
        )}
      >
        {value || empty}
      </span>
      <ChevronDown
        className={cn(
          'text-muted-foreground size-5 shrink-0 transition-transform duration-200',
          open && 'rotate-180',
        )}
        aria-hidden
      />
    </button>
    {open ? <div className='px-2 pt-1 pb-6'>{children}</div> : null}
  </div>
)

export default OpenRow
