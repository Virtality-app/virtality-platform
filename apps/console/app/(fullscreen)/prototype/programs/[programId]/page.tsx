// PROTOTYPE: throwaway. Change a program.
import { ExerciseLibraryProvider } from '@/context/exercise-library-context'
import ProgramEditor from '../../_components/programs/program-editor'

export default async function Page({
  params,
}: {
  params: Promise<{ programId: string }>
}) {
  const { programId } = await params
  return (
    <ExerciseLibraryProvider key={programId}>
      <ProgramEditor programId={programId} />
    </ExerciseLibraryProvider>
  )
}
