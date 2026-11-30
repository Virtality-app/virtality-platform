import { cn } from '@/lib/utils'

export type ConfirmTarget = {
  /** The thing's name as people know it: a Coupon name, a video title. */
  name: string
  /** An identifier to match against, such as an object key or code. */
  detail?: string
  /** Set the name in mono when it is itself a code. */
  mono?: boolean
}

/** The thing a confirmation acts on, named so it can't be mistaken. */
export function ConfirmDialogTarget({ name, detail, mono }: ConfirmTarget) {
  return (
    <div className='bg-muted flex flex-col gap-0.5 rounded-lg border px-3 py-2'>
      <p className={cn('text-sm font-medium break-words', mono && 'font-mono')}>
        {name}
      </p>
      {detail ? (
        <p className='text-muted-foreground font-mono text-xs break-all'>
          {detail}
        </p>
      ) : null}
    </div>
  )
}
