'use client'

import { FormInput } from '@/components/ui/form'
import { GAME_ID_HINT } from '@/lib/game-forms'
import type { GameFormValues } from '@/lib/game-forms'
import { Input } from '@virtality/ui/components/input'
import { Label } from '@virtality/ui/components/label'
import { useFormContext } from 'react-hook-form'

/** The Game ID: typed on create, locked once the game has been published. */
export function GameIdField({
  currentId,
  locked,
}: {
  currentId: string
  locked: boolean
}) {
  const { control } = useFormContext<GameFormValues>()

  if (locked) {
    return (
      <div className='space-y-2'>
        <Label htmlFor='game-id'>Game ID</Label>
        <Input
          id='game-id'
          value={currentId}
          readOnly
          className='text-muted-foreground font-mono'
        />
        <p className='text-muted-foreground text-sm'>
          Fixed: the game was published under this Game ID, and past Game
          Sessions refer to it.
        </p>
      </div>
    )
  }

  return (
    <FormInput
      control={control}
      name='gameKey'
      label='Game ID'
      description={GAME_ID_HINT}
      inputClassName='font-mono'
      autoComplete='off'
      required
    />
  )
}
