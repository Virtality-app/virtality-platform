'use client'

import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  useMoveProvisionedDevice,
  useTrialRedeemCodes,
  type ProvisionedDeviceListItem,
} from '@virtality/react-query'
import { z } from 'zod/v4'

const moveHeadsetFormSchema = z.object({
  accessCodeId: z.string().min(1, { error: 'Pick an unused Access Code' }),
})

type MoveHeadsetStepProps = {
  device: ProvisionedDeviceListItem
  onDone: () => void
}

/** Moves a Device with no owner onto another unused Access Code. */
export function MoveHeadsetStep({ device, onDone }: MoveHeadsetStepProps) {
  const codes = useTrialRedeemCodes(['unused'])
  const { mutateAsync: move } = useMoveProvisionedDevice()
  const form = useZodForm(moveHeadsetFormSchema, {
    defaultValues: { accessCodeId: '' },
  })
  const options = (codes.data ?? []).filter(
    (code) => code.id !== device.accessCodeId,
  )

  const onSubmit = async ({ accessCodeId }: { accessCodeId: string }) => {
    const target = options.find((code) => String(code.id) === accessCodeId)
    try {
      const { name } = await move({
        deviceRecordId: device.id,
        accessCodeId: Number(accessCodeId),
      })
      // Headsets are numbered per code, so a move can rename it.
      notify.success(`${device.name} moved to ${target?.code} as ${name}`)
      onDone()
    } catch (error) {
      notify.error('Failed to move headset', error)
    }
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='grid gap-4'>
      <FormSelect
        control={form.control}
        name='accessCodeId'
        label='Unused Access Code'
        placeholder={
          codes.isPending
            ? 'Loading codes…'
            : options.length === 0
              ? 'No unused codes'
              : 'Pick a code'
        }
        required
      >
        {options.map((code) => (
          <SelectItem key={code.id} value={String(code.id)}>
            {code.code}
            {code.note ? ` · ${code.note}` : ''}
          </SelectItem>
        ))}
      </FormSelect>
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          onClick={onDone}
          disabled={form.formState.isSubmitting}
        >
          Back
        </Button>
        <FormSubmitButton pendingLabel='Moving…'>Move</FormSubmitButton>
      </DialogFooter>
    </Form>
  )
}
