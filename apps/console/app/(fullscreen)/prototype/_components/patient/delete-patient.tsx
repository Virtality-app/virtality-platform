// PROTOTYPE: throwaway. Really deletes.
/* eslint-disable i18next/no-literal-string */
import { useRouter } from 'next/navigation'
import type { Patient } from '@virtality/db'
import {
  getQueryClient,
  useDeletePatient,
  useORPC,
} from '@virtality/react-query'
import AskFirst from '../shared/ask-first'

const DeletePatient = ({ patient }: { patient: Patient }) => {
  const router = useRouter()
  const queryClient = getQueryClient()
  const orpc = useORPC()
  const { mutate, isPending } = useDeletePatient({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orpc.patient.list.key() })
      router.push('/prototype')
    },
  })

  return (
    <AskFirst
      className='-ml-3 self-start'
      label='Delete this patient'
      question={
        <>
          Delete <span className='ph-sensitive'>{patient.name}</span>? This
          can’t be undone.
        </>
      }
      confirm='Delete'
      disabled={isPending}
      onConfirm={() => mutate(patient)}
    />
  )
}

export default DeletePatient
