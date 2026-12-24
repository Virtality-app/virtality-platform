// PROTOTYPE: throwaway. The same request the current account page sends.
import { useQueryClient } from '@tanstack/react-query'
import { useORPC, useStartAccountDeletion } from '@virtality/react-query'
import { notify } from '@/lib/notify'
import { invalidateActivePendingAccountDeletion } from '@/app/(app)/user/[id]/profile/_components/profile-info-form'

export function useCloseAccount() {
  const orpc = useORPC()
  const queryClient = useQueryClient()
  return useStartAccountDeletion({
    onSuccess: async () => {
      await invalidateActivePendingAccountDeletion(queryClient, orpc)
      notify.success({ key: 'profile.toast.deletionStarted', ns: 'user' })
    },
    onError: () =>
      notify.error({ key: 'profile.toast.deletionStartFailed', ns: 'user' }),
  })
}
