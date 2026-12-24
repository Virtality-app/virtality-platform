// PROTOTYPE: throwaway. Loads and saves one program. Really saves.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  getQueryClient,
  useCreateReusableProgram,
  useCreateReusableProgramExercises,
  useExercise,
  useORPC,
  useReusableProgram,
  useStarterTemplates,
  useUpdateReusableProgram,
  useUpdateReusableProgramExercises,
} from '@virtality/react-query'
import { generateUUID } from '@virtality/shared/utils'
import { useExerciseLibrary } from '@/context/exercise-library-context'
import {
  canSubmitReusableProgram,
  reusableProgramExercisesForCreateSubmit,
  reusableProgramExercisesForEditSubmit,
} from '@/lib/program-library-submit'
import { reusableProgramExercisesForCatalogSeed } from '@/lib/reusable-program-edit-seed'
import {
  starterTemplateCatalogSelection,
  suggestedProgramNameFromTemplate,
} from '@/lib/starter-template-create'
import { withRom } from '@/lib/with-rom'

type Source = { programId?: string; templateId?: string }

export function useProgramEditor({ programId, templateId }: Source) {
  const router = useRouter()
  const queryClient = getQueryClient()
  const orpc = useORPC()
  const { state, handler } = useExerciseLibrary()
  const { selectedExercises: rows, deferredRemovalIds: off } = state
  const { data: catalog } = useExercise()
  const { data: program } = useReusableProgram({ id: programId ?? '' })
  const { data: templates } = useStarterTemplates()
  const template = templates?.find((item) => item.id === templateId)
  const [name, setName] = useState('')
  const [saved, setSaved] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  const createProgram = useCreateReusableProgram({})
  const createRows = useCreateReusableProgramExercises({})
  const updateProgram = useUpdateReusableProgram({})
  const updateRows = useUpdateReusableProgramExercises({})

  const source = programId ? program : templateId ? template : 'empty'
  const ready = Boolean(catalog && source)
  const now = JSON.stringify([
    name,
    off,
    rows.map((r) => [
      r.exerciseId,
      r.sets,
      r.reps,
      r.restTime,
      r.holdTime,
      r.speed,
    ]),
  ])

  // Fill in once. A refetch must not undo what was typed since.
  const [seeded, setSeeded] = useState(false)
  useEffect(() => {
    if (!catalog || !source || seeded) return
    if (source !== 'empty') {
      setName(
        programId
          ? source.name.trim()
          : suggestedProgramNameFromTemplate(source.name),
      )
      handler.updateExercises(
        withRom(
          programId
            ? reusableProgramExercisesForCatalogSeed(source.exercises, catalog)
            : starterTemplateCatalogSelection(
                source.exercises,
                catalog,
                generateUUID,
              ).selectedExercises,
        ),
      )
    }
    setSeeded(true)
  }, [catalog, source, seeded, programId, handler])
  useEffect(() => {
    if (seeded && saved === null) setSaved(now)
  }, [seeded, saved, now])

  const check = canSubmitReusableProgram(name, rows, off)
  const save = async () => {
    setSaving(true)
    setFailed(false)
    try {
      if (programId) {
        await updateProgram.mutateAsync({ id: programId, name: name.trim() })
        await updateRows.mutateAsync({
          reusableProgramId: programId,
          exercises: reusableProgramExercisesForEditSubmit(
            rows,
            off,
            programId,
          ),
        })
      } else {
        const made = await createProgram.mutateAsync({ name: name.trim() })
        await createRows.mutateAsync({
          reusableProgramId: made.id,
          exercises: reusableProgramExercisesForCreateSubmit(
            rows,
            off,
            made.id,
            generateUUID,
          ),
        })
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: orpc.reusableProgram.list.key(),
        }),
        queryClient.invalidateQueries({
          queryKey: orpc.reusableProgram.find.key(),
        }),
      ])
      setSaved(now)
      router.push('/prototype/programs')
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return {
    ready: ready && seeded,
    missing: check.ok ? null : check.reason,
    name,
    setName,
    dirty: saved !== null && saved !== now,
    isNew: !programId,
    save,
    saving,
    failed,
  }
}
