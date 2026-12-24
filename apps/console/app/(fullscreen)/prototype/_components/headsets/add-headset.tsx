// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useState, type FormEvent } from 'react'
import { v4 as uuid } from 'uuid'
import { Button } from '@virtality/ui/components/button'
import { Input } from '@virtality/ui/components/input'
import { useDeviceContext } from '@/context/device-context'

const AddHeadset = ({
  first,
  onAdded,
}: {
  first: boolean
  onAdded: (id: string) => void
}) => {
  const { createDevice } = useDeviceContext()
  const [name, setName] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    const id = uuid()
    createDevice.mutate(
      {
        id,
        deviceId: null,
        name: name.trim(),
        // The only model the app supports, so it isn't asked.
        model: 'Meta Quest 3S',
        lastUsed: new Date(),
        createdAt: new Date(),
        deletedAt: null,
      },
      {
        onSuccess: () => {
          setName('')
          onAdded(id)
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className='flex max-w-xl flex-col gap-3'>
      <label htmlFor='headset-name' className='text-xl font-semibold'>
        {first ? 'Name' : 'Add another'}
      </label>
      <div className='flex flex-wrap gap-2'>
        <Input
          id='headset-name'
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder='For example, Room 2'
          autoComplete='off'
          className='h-12 min-w-56 flex-1 text-base md:text-base'
        />
        <Button
          type='submit'
          variant='primary'
          className='h-12 px-6 text-base'
          disabled={!name.trim() || createDevice.isPending}
        >
          {createDevice.isPending ? 'Adding' : 'Add and get a code'}
        </Button>
      </div>
      {createDevice.isError ? (
        <p role='alert' className='text-destructive'>
          It wasn’t added. Try again.
        </p>
      ) : null}
    </form>
  )
}

export default AddHeadset
