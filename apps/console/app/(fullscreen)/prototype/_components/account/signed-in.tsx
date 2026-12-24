// PROTOTYPE: throwaway. Where you are signed in, and closing the account.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useActivePendingAccountDeletion } from '@virtality/react-query'
import { authClient } from '@/auth-client'
import { PendingAccountDeletionState } from '@/app/(app)/user/[id]/profile/_components/profile-pending-account-deletion-state'
import AskFirst from '../shared/ask-first'
import OpenRow from '../shared/open-row'
import Section from '../shared/section'
import { deviceName } from './device-name'
import OtherDevices from './other-devices'
import { useCloseAccount } from './use-close-account'

const SignedIn = ({ currentToken }: { currentToken: string }) => {
  const [open, setOpen] = useState(false)
  const deletion = useActivePendingAccountDeletion()
  const closeAccount = useCloseAccount()
  const { data: sessions, refetch } = useQuery({
    queryKey: ['prototype-signed-in'],
    queryFn: async () => (await authClient.listSessions()).data ?? [],
  })
  const others = (sessions ?? []).filter((s) => s.token !== currentToken)
  const here = sessions?.find((s) => s.token === currentToken)

  return (
    <>
      <Section title='Where you’re signed in'>
        {here ? (
          <p className='flex min-h-14 items-center px-2 py-3'>
            {deviceName(here.userAgent)}, this one
          </p>
        ) : null}
        {others.length ? (
          <OpenRow
            label='Also on'
            value={
              others.length === 1
                ? deviceName(others[0]?.userAgent)
                : `${others.length} other devices`
            }
            open={open}
            onToggle={() => setOpen(!open)}
          >
            <OtherDevices others={others} onChanged={() => void refetch()} />
          </OpenRow>
        ) : null}
      </Section>
      {deletion.data ? (
        <div className='max-w-lg'>
          <PendingAccountDeletionState pending={deletion.data} />
        </div>
      ) : (
        <AskFirst
          className='-ml-3 self-start'
          label='Close your account'
          question='Close your account? We email you a link first, and nothing is deleted until you open it.'
          confirm='Send the email'
          disabled={closeAccount.isPending || deletion.isLoading}
          onConfirm={() => closeAccount.mutate(undefined)}
        />
      )}
    </>
  )
}

export default SignedIn
