import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import {
  translationEditFormSchema,
  type TranslationEditFormValues,
} from '@/lib/translation-edit-form'
import type { TranslationTableRow } from '@/lib/translation-rows'
import {
  useResetTranslation,
  useUpsertTranslation,
} from '@virtality/react-query'
import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'

export function useTranslationEditForm(
  row: TranslationTableRow,
  onDone: () => void,
) {
  const schema = useMemo(
    () => translationEditFormSchema(row.defaultEnglish),
    [row.defaultEnglish],
  )
  // Placeholder errors show while typing, as the old editor did.
  const form = useZodForm(schema, {
    defaultValues: { english: row.english, greek: row.greek },
    mode: 'onChange',
  })
  const [english, greek] = useWatch({
    control: form.control,
    name: ['english', 'greek'],
  })
  const { mutateAsync: upsert } = useUpsertTranslation()
  const resetMutation = useResetTranslation()

  const englishChanged = english !== row.english
  // Re-saving unchanged Greek approves a draft and clears an outdated flag.
  const greekChanged =
    greek.trim() !== '' && (greek !== row.greek || row.status !== 'done')

  const target = { namespace: row.namespace, key: row.key }

  const save = async (values: TranslationEditFormValues) => {
    try {
      // English first: Greek is stamped with the English it was written from.
      if (values.english !== row.english) {
        await upsert({ locale: 'en', ...target, value: values.english })
      }
      if (values.greek.trim() !== '' && (greekChanged || englishChanged)) {
        await upsert({ locale: 'el', ...target, value: values.greek })
      }
      notify.success('Translation saved')
      onDone()
    } catch (error) {
      notify.error('Failed to save translation', error)
    }
  }

  const resetEnglish = async () => {
    try {
      await resetMutation.mutateAsync({ locale: 'en', ...target })
      notify.success('English reset to default')
      onDone()
    } catch (error) {
      notify.error('Failed to reset translation', error)
    }
  }

  return {
    form,
    save,
    resetEnglish,
    changed: englishChanged || greekChanged,
    isResetting: resetMutation.isPending,
  }
}
