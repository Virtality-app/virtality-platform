// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useEffect } from 'react'
import Image from 'next/image'
import { Button } from '@virtality/ui/components/button'
import { useDeviceContext } from '@/context/device-context'
import useDeviceCardState from '@/hooks/use-device-card-state'
import MetaQuest3s from '@/public/meta_quest_3s.webp'
import type { VRDevice } from '@/types/models'
import AskFirst from '../shared/ask-first'
import PairingCode from './pairing-code'

const HeadsetRow = ({
  device,
  on,
  pairNow,
  onPairing,
}: {
  device: VRDevice
  on: boolean
  /** Just added, so its code is what comes next. */
  pairNow: boolean
  /** The code is asked for once, not again after a cancel. */
  onPairing: () => void
}) => {
  const { removeDevice } = useDeviceContext()
  const { state, isStarting, handler } = useDeviceCardState({ device })
  const { startPairing } = handler
  const paired = Boolean(device.data.deviceId) || state.status === 'paired'

  useEffect(() => {
    if (!pairNow) return
    onPairing()
    void startPairing()
  }, [pairNow, onPairing, startPairing])

  return (
    <div className='px-2 py-4'>
      <div className='flex flex-wrap items-center gap-x-5 gap-y-3'>
        <span className='relative h-16 w-24 shrink-0 rounded-lg bg-white'>
          <Image
            src={MetaQuest3s}
            alt=''
            fill
            sizes='96px'
            className='object-contain p-1'
          />
        </span>
        <div className='min-w-40 flex-1'>
          <p className='text-lg font-medium break-words'>{device.data.name}</p>
          <p className='text-muted-foreground flex items-center gap-2'>
            {paired && on ? (
              <span
                className='size-2 rounded-full bg-green-600 dark:bg-green-400'
                aria-hidden
              />
            ) : null}
            {paired ? (on ? 'On' : 'Off') : 'Not paired yet'}
          </p>
        </div>
        {paired || state.isCodeFieldOpen ? null : (
          <Button
            variant='outline'
            className='h-11 text-base'
            disabled={isStarting}
            onClick={() => void startPairing()}
          >
            {isStarting ? 'Getting a code' : 'Get a code'}
          </Button>
        )}
        <AskFirst
          label='Remove'
          question={`Remove ${device.data.name}? To use it again you’ll have to pair it again.`}
          confirm='Remove'
          disabled={removeDevice.isPending}
          onConfirm={() => {
            handler.resetState()
            device.socket.disconnect()
            removeDevice.mutate({ id: device.data.id })
          }}
        />
      </div>
      {state.isCodeFieldOpen ? (
        <PairingCode
          code={state.verificationCode}
          expiresAt={state.expiresAt}
          onCancel={() => void handler.cancelPairing()}
        />
      ) : null}
      {state.error ? (
        <p role='alert' className='text-destructive mt-3'>
          {state.error}
        </p>
      ) : null}
    </div>
  )
}

export default HeadsetRow
