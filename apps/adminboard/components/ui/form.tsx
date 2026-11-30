'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import {
  Controller,
  FormProvider,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from 'react-hook-form'

import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Input } from '@virtality/ui/components/input'
import { Textarea } from '@virtality/ui/components/textarea'

/**
 * The adminboard's form set. Build a form with `useZodForm`, wrap it in
 * `Form`, render fields with the `Form*` helpers and finish with
 * `FormSubmitButton`. Every field shows its label, a required marker,
 * an optional description and its error under the control.
 */

type FormProps<TFieldValues extends FieldValues, TTransformed> = Omit<
  ComponentProps<'form'>,
  'onSubmit'
> & {
  form: UseFormReturn<TFieldValues, unknown, TTransformed>
  onSubmit: SubmitHandler<TTransformed>
}

/** A `<form>` wired to react-hook-form. Validation runs before `onSubmit`. */
export function Form<TFieldValues extends FieldValues, TTransformed>({
  form,
  onSubmit,
  children,
  ...props
}: FormProps<TFieldValues, TTransformed>) {
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} {...props}>
        {children}
      </form>
    </FormProvider>
  )
}

type FieldBaseProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformed,
> = {
  control: ControllerProps<TFieldValues, TName, TTransformed>['control']
  name: TName
  label: ReactNode
  description?: ReactNode
  /** Shows the required marker. The schema still decides what is valid. */
  required?: boolean
  /** Disables the control. The value is still validated and submitted. */
  disabled?: boolean
  className?: string
}

type RenderedField<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformed,
> = Parameters<
  ControllerProps<TFieldValues, TName, TTransformed>['render']
>[0]['field'] & {
  id: string
  'aria-invalid': boolean
  'aria-required': boolean | undefined
}

type FormFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformed,
> = FieldBaseProps<TFieldValues, TName, TTransformed> & {
  /** Control before the label, on one row: checkboxes and switches. */
  inline?: boolean
  children: (
    field: RenderedField<TFieldValues, TName, TTransformed>,
  ) => ReactNode
}

/** Label, control and error for one field. Use it for controls without a `Form*` helper. */
export function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>({
  control,
  name,
  label,
  description,
  required,
  disabled,
  inline,
  className,
  children,
}: FormFieldProps<TFieldValues, TName, TTransformed>) {
  // Unique per field instance: two forms on one page can share field names.
  const instanceId = useId()

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `${instanceId}-${field.name}`
        // Disabled here, not on the Controller: react-hook-form drops a
        // disabled field's value from the submit, which the schema then sees
        // as missing.
        const fieldDisabled = disabled || field.disabled
        const controlElement = children({
          ...field,
          disabled: fieldDisabled,
          id,
          'aria-invalid': fieldState.invalid,
          'aria-required': required || undefined,
        })
        const labelElement = (
          <FieldLabel htmlFor={id} required={required}>
            {label}
          </FieldLabel>
        )
        const descriptionElement = description ? (
          <FieldDescription>{description}</FieldDescription>
        ) : null
        const errorElement = (
          <FieldError>{fieldState.error?.message}</FieldError>
        )

        return (
          <Field
            data-invalid={fieldState.invalid}
            data-disabled={fieldDisabled}
            orientation={inline ? 'horizontal' : 'vertical'}
            className={className}
          >
            {inline ? (
              <>
                <div className='pt-0.5'>{controlElement}</div>
                <FieldContent>
                  {labelElement}
                  {descriptionElement}
                  {errorElement}
                </FieldContent>
              </>
            ) : (
              <>
                {labelElement}
                {controlElement}
                {descriptionElement}
                {errorElement}
              </>
            )}
          </Field>
        )
      }}
    />
  )
}

type HelperProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformed,
> = FieldBaseProps<TFieldValues, TName, TTransformed>

type NativeControlled =
  | 'name'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onBlur'
  | 'id'
  | 'className'
  | 'disabled'
  | 'required'

export function FormInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>({
  control,
  name,
  label,
  description,
  required,
  disabled,
  className,
  inputClassName,
  ...inputProps
}: HelperProps<TFieldValues, TName, TTransformed> &
  Omit<ComponentProps<'input'>, NativeControlled> & {
    inputClassName?: string
  }) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      description={description}
      required={required}
      disabled={disabled}
      className={className}
    >
      {(field) => (
        <Input
          {...inputProps}
          {...field}
          value={field.value ?? ''}
          className={inputClassName}
        />
      )}
    </FormField>
  )
}

export function FormTextarea<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>({
  control,
  name,
  label,
  description,
  required,
  disabled,
  className,
  textareaClassName,
  ...textareaProps
}: HelperProps<TFieldValues, TName, TTransformed> &
  Omit<ComponentProps<'textarea'>, NativeControlled> & {
    textareaClassName?: string
  }) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      description={description}
      required={required}
      disabled={disabled}
      className={className}
    >
      {(field) => (
        <Textarea
          {...textareaProps}
          {...field}
          value={field.value ?? ''}
          className={textareaClassName}
        />
      )}
    </FormField>
  )
}

export function FormSelect<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>({
  children,
  placeholder,
  triggerClassName,
  ...props
}: HelperProps<TFieldValues, TName, TTransformed> & {
  children: ReactNode
  placeholder?: string
  triggerClassName?: string
}) {
  return (
    <FormField {...props}>
      {({ onChange, onBlur, value, ref, ...field }) => (
        <Select
          name={field.name}
          disabled={field.disabled}
          value={value ?? ''}
          onValueChange={(next) => {
            // Radix's hidden native select reports '' while the form resets.
            if (next) onChange(next)
          }}
        >
          <SelectTrigger
            id={field.id}
            ref={ref}
            onBlur={onBlur}
            aria-invalid={field['aria-invalid']}
            aria-required={field['aria-required']}
            className={triggerClassName}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>{children}</SelectContent>
        </Select>
      )}
    </FormField>
  )
}

export function FormCheckbox<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>(props: HelperProps<TFieldValues, TName, TTransformed>) {
  return (
    <FormField {...props} inline>
      {({ onChange, value, ...field }) => (
        <Checkbox
          {...field}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked === true)}
        />
      )}
    </FormField>
  )
}

export function FormSwitch<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>(props: HelperProps<TFieldValues, TName, TTransformed>) {
  return (
    <FormField {...props} inline>
      {({ onChange, value, ...field }) => (
        <Switch
          {...field}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
      )}
    </FormField>
  )
}

/** A file picker. The field holds the chosen `File`, or undefined. */
export function FormFileInput<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformed = TFieldValues,
>({
  accept,
  ...props
}: HelperProps<TFieldValues, TName, TTransformed> & { accept?: string }) {
  return (
    <FormField {...props}>
      {(field) => (
        <Input
          id={field.id}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          disabled={field.disabled}
          aria-invalid={field['aria-invalid']}
          aria-required={field['aria-required']}
          type='file'
          accept={accept}
          onChange={(event) =>
            field.onChange(event.target.files?.[0] ?? undefined)
          }
        />
      )}
    </FormField>
  )
}
