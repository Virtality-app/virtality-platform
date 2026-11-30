import type { ReactNode } from 'react'

/** What the billing action will do, worked out before it runs. */
export function BillingActionPreview({
  message,
  detail,
}: {
  message: ReactNode
  detail?: ReactNode
}) {
  return (
    <div className='bg-muted rounded-lg p-3 text-sm'>
      <p>{message}</p>
      {detail ? <p className='text-muted-foreground mt-2'>{detail}</p> : null}
    </div>
  )
}
