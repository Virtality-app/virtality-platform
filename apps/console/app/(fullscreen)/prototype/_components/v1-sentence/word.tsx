// PROTOTYPE: throwaway. A part of the sentence you can change.

import { cn } from '@/lib/utils'

const Word = ({
  children,
  open,
  sensitive,
  onClick,
}: {
  children: React.ReactNode
  open: boolean
  sensitive?: boolean
  onClick: () => void
}) => (
  <button
    type='button'
    aria-expanded={open}
    onClick={onClick}
    className={cn(
      'decoration-muted-foreground/40 hover:bg-muted focus-visible:ring-ring/50 inline cursor-pointer rounded-lg box-decoration-clone px-2 text-left font-semibold wrap-anywhere underline decoration-2 underline-offset-8 outline-none focus-visible:ring-[3px]',
      open && 'bg-foreground text-background hover:bg-foreground no-underline',
      sensitive && 'ph-sensitive',
    )}
  >
    {children}
  </button>
)

export default Word
