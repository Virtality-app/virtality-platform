// PROTOTYPE: throwaway. A number, what it is, and how to read it.
import type { ReactNode } from 'react'

const Figure = ({
  label,
  value,
  unit,
  hint,
}: {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
}) => (
  <div className='min-w-0'>
    <dt className='text-muted-foreground text-sm'>{label}</dt>
    <dd>
      <span className='text-2xl font-semibold tabular-nums'>{value}</span>
      {unit ? <span className='text-muted-foreground'> {unit}</span> : null}
      {hint ? (
        <span className='text-muted-foreground block text-sm'>{hint}</span>
      ) : null}
    </dd>
  </div>
)

export default Figure
