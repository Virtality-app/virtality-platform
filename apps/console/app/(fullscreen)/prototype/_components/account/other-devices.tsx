// PROTOTYPE: throwaway. Really signs out.
/* eslint-disable i18next/no-literal-string */
import { format } from 'date-fns'
import { Button } from '@virtality/ui/components/button'
import { authClient } from '@/auth-client'
import AskFirst from '../shared/ask-first'
import { deviceName } from './device-name'

type SignIn = {
  id: string
  token: string
  createdAt: string | Date
  userAgent?: string | null
}

const OtherDevices = ({
  others,
  onChanged,
}: {
  others: SignIn[]
  onChanged: () => void
}) => {
  const reload = { onSuccess: onChanged }
  return (
    <>
      {others.length > 1 ? (
        <AskFirst
          className='-ml-3'
          label='Sign out of all of them'
          question={`Sign out on ${others.length} other devices?`}
          confirm='Sign out'
          onConfirm={() => authClient.revokeOtherSessions(undefined, reload)}
        />
      ) : null}
      <ul>
        {others.map((session) => (
          <li
            key={session.id}
            className='flex min-h-14 items-center justify-between gap-4'
          >
            <span>
              {deviceName(session.userAgent)}{' '}
              <span className='text-muted-foreground'>
                since {format(new Date(session.createdAt), 'd MMMM')}
              </span>
            </span>
            <Button
              variant='outline'
              className='h-11 text-base'
              onClick={() =>
                authClient.revokeSession({
                  token: session.token,
                  fetchOptions: reload,
                })
              }
            >
              Sign out
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}

export default OtherDevices
