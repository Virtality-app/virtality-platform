'use client'

import { GameIdField } from '@/components/resources/games/game-id-field'
import { GameThumbnailField } from '@/components/resources/games/game-thumbnail-field'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Form, FormInput, FormSwitch, FormTextarea } from '@/components/ui/form'
import { useZodForm } from '@/components/ui/use-zod-form'
import type { GameAdminRow } from '@/lib/game-admin-row'
import { gameErrorCode, gameErrorMessage } from '@/lib/game-errors'
import {
  GAME_FORM_DEFAULTS,
  gameFormSchema,
  gameFormValuesOf,
} from '@/lib/game-forms'
import type { GameFormValues } from '@/lib/game-forms'
import { notify } from '@/lib/notify'
import {
  useCreateGame,
  useSetGameThumbnail,
  useUpdateGame,
} from '@virtality/react-query'
import { Spinner } from '@virtality/ui/components/spinner'
import { useEffect } from 'react'

const GAME_ID_ERROR_CODES = [
  'INVALID_GAME_ID',
  'GAME_ID_TAKEN',
  'GAME_ID_FIXED',
]

/** Whether the typed details differ from what is saved. */
function detailsDiffer(values: GameFormValues, row: GameAdminRow): boolean {
  return (
    values.gameKey.trim() !== row.gameKey ||
    values.title.trim() !== row.title ||
    (values.description.trim() || null) !== row.description ||
    values.needsRoomScan !== row.needsRoomScan
  )
}

/**
 * Details of one Game. Without a `row` it creates a Draft; with one it saves
 * changes. Key it by the row's id.
 */
export function GameForm({
  row,
  onDone,
  onCancel,
  onCreated,
  awaitingRow = false,
  extraAction,
}: {
  row: GameAdminRow | null
  onDone: () => void
  onCancel: () => void
  /** The game now exists: the dialog should show it as an edit. */
  onCreated?: (row: GameAdminRow) => void
  /** The game was just created and its row has not arrived: hold Save. */
  awaitingRow?: boolean
  /** Sits beside Save, such as Publish. `dirty` is true while edits are unsaved. */
  extraAction?: (state: { dirty: boolean }) => React.ReactNode
}) {
  const createGame = useCreateGame()
  const updateGame = useUpdateGame()
  const setThumbnail = useSetGameThumbnail()
  const form = useZodForm(gameFormSchema, {
    defaultValues: row ? gameFormValuesOf(row) : GAME_FORM_DEFAULTS,
  })
  const locked = row?.gameIdFixed ?? false
  const saving = form.formState.isSubmitting
  // A picked file stays pending after the form re-baselines to a new row, so
  // read the value, not the dirty flag.
  const thumbnailPending = form.watch('thumbnail') !== undefined
  const detailsDirty = row ? detailsDiffer(form.watch(), row) : false

  // Follow server changes (such as a publish) while keeping what is typed.
  useEffect(() => {
    if (row) form.reset(gameFormValuesOf(row), { keepDirtyValues: true })
  }, [row?.title, row?.description, row?.needsRoomScan, row?.gameKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (values: GameFormValues) => {
    const description = values.description.trim() || null
    let savedId = row?.id ?? null
    try {
      if (row && thumbnailPending && !detailsDiffer(values, row)) {
        // Details are already saved; only the upload is left to retry.
      } else if (row) {
        await updateGame.mutateAsync({
          id: row.id,
          ...(locked ? {} : { gameKey: values.gameKey.trim() }),
          title: values.title.trim(),
          description,
          needsRoomScan: values.needsRoomScan,
        })
      } else {
        const created = await createGame.mutateAsync({
          gameKey: values.gameKey.trim(),
          title: values.title.trim(),
          description,
          needsRoomScan: values.needsRoomScan,
        })
        savedId = created.id
        // From here a retry must save, not create again.
        if (values.thumbnail) onCreated?.(created)
      }
    } catch (error) {
      const code = gameErrorCode(error)
      if (code && GAME_ID_ERROR_CODES.includes(code)) {
        form.setError('gameKey', { message: gameErrorMessage(error) })
      } else {
        notify.error(
          row ? 'Failed to save game' : 'Failed to create game',
          gameErrorMessage(error),
        )
      }
      return
    }

    if (values.thumbnail && savedId) {
      try {
        await setThumbnail.mutateAsync({ id: savedId, file: values.thumbnail })
      } catch (error) {
        notify.error(
          'Game saved, but the thumbnail failed',
          gameErrorMessage(error),
        )
        return
      }
    }
    notify.success(row ? 'Game saved' : 'Game created')
    onDone()
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='space-y-4'>
      <GameIdField currentId={row?.gameKey ?? ''} locked={locked} />
      <FormInput
        control={form.control}
        name='title'
        label='Title'
        required
        autoComplete='off'
      />
      <FormTextarea
        control={form.control}
        name='description'
        label='Description'
      />
      <FormSwitch
        control={form.control}
        name='needsRoomScan'
        label='Needs a room scan'
        description='Physios scan the room with the headset before this game loads.'
      />
      <GameThumbnailField thumbnailUrl={row?.thumbnailUrl ?? null} />
      <DialogFooter>
        <Button
          type='button'
          variant='outline'
          onClick={onCancel}
          disabled={saving}
        >
          {row || awaitingRow ? 'Close' : 'Cancel'}
        </Button>
        {extraAction?.({
          dirty:
            (row ? detailsDirty : form.formState.isDirty) || thumbnailPending,
        })}
        <Button
          type='submit'
          variant='primary'
          disabled={saving || awaitingRow}
        >
          {saving ? <Spinner className='mr-2 size-4' /> : null}
          {row || awaitingRow ? 'Save' : 'Create game'}
        </Button>
      </DialogFooter>
    </Form>
  )
}
