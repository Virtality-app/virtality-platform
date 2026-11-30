import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/get-error-message'
import { cn } from '@/lib/utils'
import { AlertTriangle, RotateCw } from 'lucide-react'

type ErrorStateProps = {
  /** What failed, e.g. "Couldn't load Access Codes." */
  title: string
  /** The underlying error; its message is shown under the title. */
  error?: unknown
  /** Called by Try again. Without it, no button shows. */
  onRetry?: () => void
  isRetrying?: boolean
  className?: string
}

/** A request that failed, with a way to try again. */
const ErrorState = ({
  title,
  error,
  onRetry,
  isRetrying = false,
  className,
}: ErrorStateProps) => {
  const detail = error ? getErrorMessage(error, '') : ''

  return (
    <div
      role='alert'
      className={cn(
        'border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center gap-3 rounded-xl border px-6 py-10 text-center',
        className,
      )}
    >
      <div className='bg-destructive/10 text-destructive flex size-10 items-center justify-center rounded-full'>
        <AlertTriangle className='size-5' aria-hidden='true' />
      </div>
      <div className='flex max-w-md flex-col gap-1'>
        <p className='text-sm font-medium'>{title}</p>
        {detail ? (
          <p className='text-muted-foreground text-sm text-pretty break-words'>
            {detail}
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={onRetry}
          disabled={isRetrying}
        >
          <RotateCw className={cn('size-4', isRetrying && 'animate-spin')} />
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export default ErrorState
