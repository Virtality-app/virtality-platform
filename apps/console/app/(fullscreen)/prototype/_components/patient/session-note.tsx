// PROTOTYPE: throwaway. Really saved.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import {
  getQueryClient,
  useORPC,
  useUpdatePatientSession,
} from '@virtality/react-query'
import { Textarea } from '@virtality/ui/components/textarea'
import type { ExtendedPatientSession } from '@/types/models'
import SaveCancel from '../shared/save-cancel'

const SessionNote = ({
  session,
  patientId,
}: {
  session: ExtendedPatientSession
  patientId: string
}) => {
  const queryClient = getQueryClient()
  const orpc = useORPC()
  const saved = session.notes ?? ''
  const [note, setNote] = useState(saved)
  const { mutate, isPending } = useUpdatePatientSession({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: orpc.patientSession.list.key({ input: { patientId } }),
      }),
  })

  return (
    <div>
      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder='Add a note about this session'
        aria-label='Note about this session'
        className='ph-sensitive min-h-20 text-base md:text-base'
      />
      {note !== saved ? (
        <SaveCancel
          saving={isPending}
          onSave={() => mutate({ id: session.id, notes: note })}
          onCancel={() => setNote(saved)}
        />
      ) : null}
    </div>
  )
}

export default SessionNote
