'use client'

import { Form, FormFileInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import {
  addressablesCatalogFormSchema,
  type AddressablesCatalogFormValues,
} from '@/lib/immersive-video-forms'
import { notify } from '@/lib/notify'
import { useUploadAddressablesCatalog } from '@virtality/react-query'
import { useState } from 'react'

const EMPTY: AddressablesCatalogFormValues = {
  catalog: undefined,
  hash: undefined,
}

/**
 * Takes the `catalog_<ts>.bin` (or `.json`) and `catalog_<ts>.hash` pair from
 * the headset project's Addressables build. Uploading the `.hash` is what
 * flips headsets onto the new catalog, so every bundle it names must already
 * be published.
 */
export function AddressablesCatalogUploadForm() {
  const { mutateAsync: uploadCatalog } = useUploadAddressablesCatalog()
  const form = useZodForm(addressablesCatalogFormSchema, {
    defaultValues: EMPTY,
  })
  // Bumped after an upload so the browser's file inputs clear.
  const [resetKey, setResetKey] = useState(0)

  const onSubmit = async ({ catalog, hash }: AddressablesCatalogFormValues) => {
    if (!catalog || !hash) return
    try {
      const release = await uploadCatalog({ catalog, hash })
      notify.success(`Catalog ${release.stem} is live on the CDN`)
      form.reset(EMPTY)
      setResetKey((key) => key + 1)
    } catch (error) {
      notify.error('Failed to upload catalog', error)
    }
  }

  return (
    <Form form={form} onSubmit={onSubmit} className='space-y-3'>
      <FormFileInput
        key={`catalog-${resetKey}`}
        control={form.control}
        name='catalog'
        label='Catalog (.bin / .json)'
        accept='.bin,.json'
        required
      />
      <FormFileInput
        key={`hash-${resetKey}`}
        control={form.control}
        name='hash'
        label='Hash (.hash)'
        accept='.hash'
        required
      />
      <FormSubmitButton pendingLabel='Uploading…'>
        Upload catalog
      </FormSubmitButton>
    </Form>
  )
}
