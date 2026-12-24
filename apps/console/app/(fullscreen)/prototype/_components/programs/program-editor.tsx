// PROTOTYPE: throwaway. One screen instead of a wizard: the program on the left,
// every exercise on the right. Tap to add.
/* eslint-disable i18next/no-literal-string */
'use client'

import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { NavigationGuardDialog } from '@/components/dialogs/navigation-guard-dialog'
import useNavigationGuard from '@/hooks/use-navigation-guard'
import PageFrame from '../shared/page-frame'
import ExerciseLibrary from './exercise-library'
import ProgramExercises from './program-exercises'
import ProgramMore from './program-more'
import { useProgramEditor } from './use-program-editor'

const HINT = { name: 'Give it a name to save', exercises: 'Add an exercise' }

const ProgramEditor = (source: { programId?: string; templateId?: string }) => {
  const editor = useProgramEditor(source)
  const { guard } = useNavigationGuard(editor.dirty && !editor.saving)
  const canSave = !editor.missing && (editor.dirty || editor.isNew)

  return (
    <PageFrame
      wide
      backHref='/prototype/programs'
      backLabel='Programs'
      action={
        <>
          <span role='status' className='text-muted-foreground max-sm:hidden'>
            {editor.failed
              ? 'It didn’t save. Try again.'
              : editor.missing && editor.ready
                ? HINT[editor.missing]
                : editor.dirty
                  ? 'Not saved yet'
                  : ''}
          </span>
          <Button
            variant='primary'
            className='h-11 px-6 text-base'
            disabled={!canSave || editor.saving}
            onClick={editor.save}
          >
            {editor.saving ? 'Saving' : 'Save'}
          </Button>
        </>
      }
      title={
        <input
          value={editor.name}
          onChange={(event) => editor.setName(event.target.value)}
          placeholder='Name this program'
          aria-label='Program name'
          className='placeholder:text-muted-foreground decoration-muted-foreground/40 focus-visible:border-foreground w-full border-b-2 border-transparent bg-transparent pb-1 underline decoration-2 underline-offset-8 outline-none placeholder:underline focus-visible:no-underline'
        />
      }
    >
      {editor.ready ? (
        <div className='grid items-start gap-8 md:grid-cols-2 lg:gap-12'>
          <div className='flex min-w-0 flex-col gap-8'>
            <ProgramExercises />
            {source.programId ? (
              <ProgramMore programId={source.programId} name={editor.name} />
            ) : null}
          </div>
          <ExerciseLibrary />
        </div>
      ) : (
        <Skeleton className='h-96' />
      )}
      <NavigationGuardDialog
        {...guard}
        title='Leave without saving?'
        description='Your changes to this program will be lost.'
      />
    </PageFrame>
  )
}

export default ProgramEditor
