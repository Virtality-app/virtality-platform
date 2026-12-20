import { TriangleAlert } from 'lucide-react'

/** Amber notice on the verify-email page when the email didn't go out. */
export function EmailNotSentNotice({ message }: { message: string }) {
  return (
    <div
      role='alert'
      className='flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40'
    >
      <TriangleAlert className='mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300' />
      <p className='text-sm leading-relaxed text-amber-900 dark:text-amber-100'>
        {message}
      </p>
    </div>
  )
}
