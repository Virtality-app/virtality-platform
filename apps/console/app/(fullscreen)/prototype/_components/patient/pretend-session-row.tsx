// PROTOTYPE: throwaway. A session finished in the prototype. Never saved.
/* eslint-disable i18next/no-literal-string */
import KindIcon from '../shared/kind-icon'
import type { HistoryRow } from '../shared/types'

const PretendSessionRow = ({ row }: { row: HistoryRow }) => (
  <div className='flex gap-4 px-2 py-3'>
    <KindIcon kind={row.kind} className='text-muted-foreground mt-1 size-5' />
    <div className='min-w-0'>
      <p className='font-medium'>{row.title}</p>
      <p className='text-muted-foreground text-sm'>
        Just now, in the prototype only
      </p>
      {row.note ? <p className='ph-sensitive mt-2'>{row.note}</p> : null}
    </div>
  </div>
)

export default PretendSessionRow
