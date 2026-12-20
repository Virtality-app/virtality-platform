'use client'

import { FormSelect } from '@/components/ui/form'
import { SelectItem } from '@/components/ui/select'
import type { AssignGameGuideFormValues } from '@/lib/game-guide'
import {
  GAME_GUIDE_SLOT_TITLES,
  type GameGuideSlot,
} from '@virtality/shared/types'
import { useFormContext } from 'react-hook-form'

/** Which guide gets the video, from those that have none yet. */
export function GameGuideSlotField({
  slots,
}: {
  slots: readonly GameGuideSlot[]
}) {
  const { control } = useFormContext<AssignGameGuideFormValues>()

  return (
    <FormSelect
      control={control}
      name='slot'
      label='Guide'
      placeholder='Choose a guide'
      required
    >
      {slots.map((slot) => (
        <SelectItem key={slot} value={slot}>
          {GAME_GUIDE_SLOT_TITLES[slot]}
        </SelectItem>
      ))}
    </FormSelect>
  )
}
