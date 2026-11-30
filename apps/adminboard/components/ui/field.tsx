'use client'

import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Label } from '@virtality/ui/components/label'

const fieldVariants = cva('group/field flex w-full gap-2', {
  variants: {
    orientation: {
      vertical: 'flex-col',
      horizontal: 'flex-row items-start gap-3',
    },
  },
  defaultVariants: {
    orientation: 'vertical',
  },
})

/** One form field: label, control, description and error, stacked. */
function Field({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof fieldVariants>) {
  return (
    <div
      role='group'
      data-slot='field'
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  )
}

function FieldContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='field-content'
      className={cn('flex flex-1 flex-col gap-1 leading-snug', className)}
      {...props}
    />
  )
}

/** The field's label. `required` adds a red marker after the text. */
function FieldLabel({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<typeof Label> & { required?: boolean }) {
  return (
    <Label
      data-slot='field-label'
      className={cn(
        'w-fit gap-1 leading-snug group-data-[disabled=true]/field:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
      {required ? (
        <span aria-hidden='true' className='text-destructive'>
          *
        </span>
      ) : null}
    </Label>
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot='field-description'
      className={cn('text-muted-foreground text-sm leading-normal', className)}
      {...props}
    />
  )
}

/** The field's validation message, in red under the control. */
function FieldError({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'p'>, 'children'> & { children?: ReactNode }) {
  if (!children) {
    return null
  }

  return (
    <p
      role='alert'
      data-slot='field-error'
      className={cn('text-destructive text-sm', className)}
      {...props}
    >
      {children}
    </p>
  )
}

export { Field, FieldContent, FieldDescription, FieldError, FieldLabel }
