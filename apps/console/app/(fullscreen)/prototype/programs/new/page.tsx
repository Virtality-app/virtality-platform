// PROTOTYPE: throwaway. A new program, empty or from a ready-made one.
import { ExerciseLibraryProvider } from '@/context/exercise-library-context'
import ProgramEditor from '../../_components/programs/program-editor'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>
}) {
  return (
    <ExerciseLibraryProvider>
      <ProgramEditor templateId={(await searchParams).from} />
    </ExerciseLibraryProvider>
  )
}
