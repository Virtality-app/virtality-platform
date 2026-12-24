// PROTOTYPE: throwaway. Really copies and deletes.
/* eslint-disable i18next/no-literal-string */
import { useRouter } from 'next/navigation'
import {
  getQueryClient,
  useCopyReusableProgram,
  useORPC,
  useRetireReusableProgram,
} from '@virtality/react-query'
import { Button } from '@virtality/ui/components/button'
import AskFirst from '../shared/ask-first'

const ProgramMore = ({
  programId,
  name,
}: {
  programId: string
  name: string
}) => {
  const router = useRouter()
  const queryClient = getQueryClient()
  const orpc = useORPC()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: orpc.reusableProgram.list.key() })
  const copy = useCopyReusableProgram({
    onSuccess: (made) => {
      void refresh()
      router.push(`/prototype/programs/${made.id}`)
    },
  })
  const retire = useRetireReusableProgram({
    onSuccess: () => {
      void refresh()
      router.push('/prototype/programs')
    },
  })

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Button
        variant='ghost'
        className='h-11 px-2 text-base'
        disabled={copy.isPending}
        onClick={() => copy.mutate({ id: programId })}
      >
        Make a copy
      </Button>
      <AskFirst
        label='Delete'
        question={`Delete “${name}”? Past sessions keep their results.`}
        confirm='Delete'
        disabled={retire.isPending}
        onConfirm={() => retire.mutate({ id: programId })}
      />
    </div>
  )
}

export default ProgramMore
