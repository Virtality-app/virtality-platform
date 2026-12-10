/** One labelled number in the best-of row. */
export function GameFigure({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex flex-col'>
      <dt className='text-muted-foreground text-xs'>{label}</dt>
      <dd className='text-lg font-semibold tabular-nums'>{value}</dd>
    </div>
  )
}
