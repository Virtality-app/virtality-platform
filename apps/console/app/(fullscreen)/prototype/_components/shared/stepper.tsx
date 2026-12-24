// PROTOTYPE: throwaway. A number you change with one finger.
import { Minus, Plus } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'

const Stepper = ({
  label,
  value,
  unit = '',
  min = 0,
  max = 99,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  unit?: string
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}) => {
  const move = (by: number) =>
    onChange(Math.min(max, Math.max(min, Number((value + by).toFixed(1)))))

  return (
    <div role='group' aria-label={label} className='flex items-center'>
      <Button
        type='button'
        variant='outline'
        size='icon'
        className='size-11'
        aria-label={`Less ${label}`}
        disabled={value <= min}
        onClick={() => move(-step)}
      >
        <Minus />
      </Button>
      <span
        aria-live='polite'
        className='min-w-20 px-2 text-center tabular-nums'
      >
        <span className='font-semibold'>
          {value}
          {unit}
        </span>{' '}
        <span className='text-muted-foreground text-sm'>{label}</span>
      </span>
      <Button
        type='button'
        variant='outline'
        size='icon'
        className='size-11'
        aria-label={`More ${label}`}
        disabled={value >= max}
        onClick={() => move(step)}
      >
        <Plus />
      </Button>
    </div>
  )
}

export default Stepper
