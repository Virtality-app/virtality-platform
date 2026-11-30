'use client'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { notify } from '@/lib/notify'
import type { PartnerLogoListItem } from '@virtality/shared/types'
import { useRemovePartnerLogo } from '@virtality/react-query'
import { useEffect, useState } from 'react'

type RemovePartnerLogoDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  logo: PartnerLogoListItem | null
}

export function RemovePartnerLogoDialog({
  open,
  onOpenChange,
  logo,
}: RemovePartnerLogoDialogProps) {
  const [alsoDeleteBucketObject, setAlsoDeleteBucketObject] = useState(false)
  const { mutateAsync: removePartnerLogo } = useRemovePartnerLogo()

  useEffect(() => {
    if (open) setAlsoDeleteBucketObject(false)
  }, [logo, open])

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Remove partner logo'
      description='Removes this logo from the website Supported by section. The Bucket Object stays in storage unless you choose to delete it.'
      target={logo ? { name: logo.alt, detail: logo.objectKey } : undefined}
      confirmLabel={
        alsoDeleteBucketObject ? 'Remove and delete object' : 'Remove logo'
      }
      destructive
      irreversible={alsoDeleteBucketObject}
      confirmDisabled={!logo}
      failureMessage='Failed to remove partner logo'
      onConfirm={async () => {
        if (!logo) return
        await removePartnerLogo({ id: logo.id, alsoDeleteBucketObject })
        notify.success(
          alsoDeleteBucketObject
            ? `Removed ${logo.alt} and deleted its Bucket Object`
            : `Removed ${logo.alt}`,
        )
      }}
    >
      <label className='flex items-start gap-3 text-sm'>
        <Checkbox
          checked={alsoDeleteBucketObject}
          onCheckedChange={(checked) =>
            setAlsoDeleteBucketObject(checked === true)
          }
        />
        <span>Also delete the Bucket Object from storage</span>
      </label>
    </ConfirmDialog>
  )
}
