// PROTOTYPE: throwaway. A few options, all visible, one tap.
import { cn } from '@/lib/utils'

const Choices = <T extends string>({
  options,
  value,
  onPick,
  label,
  className,
}: {
  options: { value: T; label: string }[]
  value?: T
  onPick: (value: T) => void
  label: string
  className?: string
}) => (
  <div
    role='group'
    aria-label={label}
    className={cn('flex flex-wrap gap-2', className)}
  >
    {options.map((option) => (
      <button
        key={option.value}
        type='button'
        aria-pressed={option.value === value}
        onClick={() => onPick(option.value)}
        className={cn(
          'hover:bg-muted focus-visible:ring-ring/50 min-h-11 min-w-11 cursor-pointer rounded-lg border px-4 py-2 text-left text-base outline-none focus-visible:ring-[3px]',
          option.value === value && 'border-foreground bg-muted font-medium',
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
)

export default Choices
