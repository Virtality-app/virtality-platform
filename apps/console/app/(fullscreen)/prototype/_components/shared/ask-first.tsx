// PROTOTYPE: throwaway. Asks where you tapped, so there is no dialog to read.
/* eslint-disable i18next/no-literal-string */
import { useState, type ReactNode } from 'react'
import { Button } from '@virtality/ui/components/button'
import { cn } from '@/lib/utils'

const AskFirst = ({
  label,
  question,
  confirm,
  disabled,
  onConfirm,
  className,
}: {
  label: ReactNode
  question: ReactNode
  confirm: string
  disabled?: boolean
  onConfirm: () => void
  className?: string
}) => {
  const [asking, setAsking] = useState(false)

  if (!asking) {
    return (
      <Button
        type='button'
        variant='ghost'
        disabled={disabled}
        onClick={() => setAsking(true)}
        className={cn(
          'text-destructive hover:text-destructive h-11 px-3 text-base',
          className,
        )}
      >
        {label}
      </Button>
    )
  }
  return (
    <div role='alert' className='flex flex-wrap items-center gap-x-4 gap-y-2'>
      <span className='max-w-[52ch]'>{question}</span>
      <span className='flex gap-2'>
        <Button
          type='button'
          variant='destructive'
          disabled={disabled}
          className='h-11 text-base'
          onClick={() => {
            setAsking(false)
            onConfirm()
          }}
        >
          {confirm}
        </Button>
        <Button
          type='button'
          variant='outline'
          autoFocus
          className='h-11 text-base'
          onClick={() => setAsking(false)}
        >
          Keep
        </Button>
      </span>
    </div>
  )
}

export default AskFirst
