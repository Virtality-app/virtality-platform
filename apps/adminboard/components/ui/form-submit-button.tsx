'use client'

import type { ComponentProps, ReactNode } from 'react'
import { useFormState } from 'react-hook-form'

import { Button } from '@/components/ui/button'
import { Spinner } from '@virtality/ui/components/spinner'

type FormSubmitButtonProps = Omit<ComponentProps<typeof Button>, 'type'> & {
  /** Busy for work the form doesn't await, such as a mutation started with `mutate`. */
  pending?: boolean
  /** Label while saving, such as "Saving…". Defaults to the normal label. */
  pendingLabel?: ReactNode
}

/**
 * A form's submit button. It disables and shows a spinner while the form
 * submits, so a second click can't send the same change twice.
 */
export function FormSubmitButton({
  pending,
  pendingLabel,
  disabled,
  children,
  variant = 'primary',
  ...props
}: FormSubmitButtonProps) {
  const { isSubmitting } = useFormState()
  const busy = pending || isSubmitting

  return (
    <Button
      type='submit'
      variant={variant}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy ? <Spinner aria-hidden='true' /> : null}
      {busy && pendingLabel ? pendingLabel : children}
    </Button>
  )
}
