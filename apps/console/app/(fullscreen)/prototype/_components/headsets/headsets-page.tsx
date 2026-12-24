// PROTOTYPE: throwaway. Adding a headset is one step: name it and the code is
// there. Really adds, pairs and removes.
/* eslint-disable i18next/no-literal-string */
'use client'

import { useMemo, useState } from 'react'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { useDeviceContext } from '@/context/device-context'
import { useVrPresencePolling } from '@/hooks/use-vr-presence-polling'
import PageFrame from '../shared/page-frame'
import Section from '../shared/section'
import AddHeadset from './add-headset'
import HeadsetRow from './headset-row'

const HeadsetsPage = () => {
  const { devices, isLoading } = useDeviceContext()
  const [newId, setNewId] = useState<string | null>(null)
  const presence = useVrPresencePolling({
    enabled: true,
    devices: useMemo(() => devices.map((d) => d.data), [devices]),
  })
  const on = devices.filter((d) => presence[d.data.id] === 'online').length

  if (isLoading) {
    return (
      <PageFrame title='Headsets'>
        <Skeleton className='h-96 w-full' />
      </PageFrame>
    )
  }
  return (
    <PageFrame
      title={
        devices.length === 0
          ? 'Add your first headset'
          : devices.length === 1
            ? '1 headset'
            : `${devices.length} headsets`
      }
      lead={
        devices.length === 0
          ? 'Give it a name you’ll recognise. You’ll get a code to type in the headset.'
          : devices.length === 1
            ? `It’s ${on ? 'on' : 'off'} right now.`
            : on === 0
              ? 'All of them are off right now.'
              : `${on} on right now.`
      }
    >
      {devices.length ? (
        <Section title='Yours'>
          {devices.map((device) => (
            <HeadsetRow
              key={device.data.id}
              device={device}
              on={presence[device.data.id] === 'online'}
              pairNow={device.data.id === newId}
              onPairing={() => setNewId(null)}
            />
          ))}
        </Section>
      ) : null}
      <AddHeadset first={devices.length === 0} onAdded={setNewId} />
    </PageFrame>
  )
}

export default HeadsetsPage
