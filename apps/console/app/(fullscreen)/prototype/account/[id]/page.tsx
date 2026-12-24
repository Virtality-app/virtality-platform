// PROTOTYPE: throwaway. Today's account page, without the sidebar. It is the
// real one: changes are saved.
import type { ComponentProps } from 'react'
import ProfilePage from '@/app/(app)/user/[id]/profile/page'
import BackBar from '../../_components/shared/back-bar'

export default function PrototypeAccountPage(
  props: ComponentProps<typeof ProfilePage>,
) {
  return (
    <main>
      <BackBar href='/prototype' />
      <ProfilePage {...props} />
    </main>
  )
}
