'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import EmptyState from '@/components/shared/empty-state'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import { useProvisionedDevices } from '@virtality/react-query'
import { PlusSquare } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
} from '@/components/ui/dialog'
import {
  headsetStepHeading,
  type HeadsetStep,
} from '@/lib/provisioned-device-display'
import { HeadsetStepBody } from './headset-step-body'
import { HeadsetStepTitle } from './headset-step-title'
import { ProvisionedDeviceList } from './provisioned-device-list'

type InventoryStep = Exclude<HeadsetStep, { kind: 'list' }>

/**
 * Every Provisioned Device: spares with no code, headsets waiting on an
 * Access Code, and those a customer received by redeeming one. The list is
 * the page; Add, Pair and Move each open one dialog.
 */
export function HeadsetInventory() {
  const [step, setStep] = useState<InventoryStep | null>(null)
  const devicesQuery = useProvisionedDevices()
  const { data, isPending } = devicesQuery
  const failure = toQueryFailure(devicesQuery)
  const heading = step ? headsetStepHeading(step, null) : null

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Headset inventory'
        description='Every headset staff have added. Spares wait in inventory; the rest link to their Access Code and, once redeemed, to the customer.'
        actions={
          <Button
            variant='primary'
            className='flex items-center'
            onClick={() => setStep({ kind: 'add' })}
          >
            <PlusSquare />
            Add headset
          </Button>
        }
      />
      {isPending ? (
        <ContentSkeleton variant='list' count={4} />
      ) : failure ? (
        <ErrorState
          title="Couldn't load headsets."
          error={failure.error}
          onRetry={failure.retry}
          isRetrying={failure.isRetrying}
        />
      ) : !data?.length ? (
        <EmptyState
          title='No headsets yet.'
          description='Add a headset to pair it, then attach it to an Access Code or keep it as a spare.'
        />
      ) : (
        <ProvisionedDeviceList
          devices={data ?? []}
          emptyMessage='No headsets yet.'
          onPair={(device) => setStep({ kind: 'pair', device })}
          onMove={(device) => setStep({ kind: 'move', device })}
        />
      )}
      <Dialog
        open={step != null}
        onOpenChange={(open) => !open && setStep(null)}
      >
        <DialogContent>
          <DialogHeader>
            <HeadsetStepTitle
              step={step ?? { kind: 'list' }}
              title={heading?.title ?? ''}
            />
            <DialogDescription>{heading?.description}</DialogDescription>
          </DialogHeader>
          {step ? (
            <HeadsetStepBody
              step={step}
              accessCodeId={null}
              onStep={(next) => next.kind !== 'list' && setStep(next)}
              onFinished={() => setStep(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
