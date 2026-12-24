// PROTOTYPE: throwaway.
import { cn } from '@/lib/utils'

type Chip = { label: string; on: boolean; toggle: () => void }

const FilterChips = ({
  label,
  options,
  selected,
  labelFor,
  onToggle,
  first,
}: {
  label: string
  options: string[]
  selected: string[]
  labelFor: (key: string) => string
  onToggle: (key: string) => void
  first?: Chip
}) => {
  const chips: Chip[] = [
    ...(first ? [first] : []),
    ...options.map((key) => ({
      label: labelFor(key),
      on: selected.includes(key),
      toggle: () => onToggle(key),
    })),
  ]
  return (
    <div
      role='group'
      aria-label={label}
      className='-mx-1 flex shrink-0 gap-2 overflow-x-auto p-1 [scrollbar-width:none]'
    >
      {chips.map((chip) => (
        <button
          key={chip.label}
          type='button'
          aria-pressed={chip.on}
          onClick={chip.toggle}
          className={cn(
            'focus-visible:ring-ring/50 h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm whitespace-nowrap outline-none focus-visible:ring-[3px]',
            chip.on ? 'bg-foreground text-background' : 'hover:bg-muted',
          )}
        >
          {chip.label}
        </button>
      ))}
    </div>
  )
}

export default FilterChips
