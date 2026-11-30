'use client'

import Link from 'next/link'
import { authClient } from '@/auth-client'
import { Button } from '@/components/ui/button'
import { Form, FormInput, FormSelect } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { SelectItem } from '@/components/ui/select'
import { useZodForm } from '@/components/ui/use-zod-form'
import { notify } from '@/lib/notify'
import { NewUserFormSchema } from '@/types/definitions'
import type { NewUserForm } from '@/types/models'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'

const defaultValues: NewUserForm = {
  name: '',
  email: '',
  password: '',
  passwordConf: '',
  role: 'user',
}

const UserForm = () => {
  const form = useZodForm(NewUserFormSchema, { defaultValues })

  const onSubmit = async (values: NewUserForm) => {
    const { error } = await authClient.admin.createUser({
      name: values.name,
      email: values.email,
      password: values.password,
      role: values.role,
    })

    if (error) {
      notify.error('Failed to create user', error.message)
      return
    }

    notify.success(`Created ${values.name} (${values.email})`)
    form.reset(defaultValues)
  }

  return (
    <Card className='w-full max-w-xl'>
      <CardHeader>
        <CardTitle>New user</CardTitle>
      </CardHeader>
      <CardContent>
        <Form form={form} onSubmit={onSubmit} className='flex flex-col gap-4'>
          <FormInput
            control={form.control}
            name='name'
            label='Name'
            autoComplete='off'
            required
          />
          <FormInput
            control={form.control}
            name='email'
            label='Email'
            type='email'
            autoComplete='off'
            required
          />
          <FormInput
            control={form.control}
            name='password'
            label='Password'
            type='password'
            autoComplete='new-password'
            required
          />
          <FormInput
            control={form.control}
            name='passwordConf'
            label='Repeat password'
            type='password'
            autoComplete='new-password'
            required
          />
          <FormSelect
            control={form.control}
            name='role'
            label='Role'
            description='Admin opens Adminboard. Give it to Virtality staff only.'
            triggerClassName='w-full'
            required
          >
            <SelectItem value='user'>User</SelectItem>
            <SelectItem value='admin'>Admin</SelectItem>
          </FormSelect>

          <CardFooter className='justify-end gap-2 px-0'>
            <Button asChild type='button' variant='outline'>
              <Link href='/'>Cancel</Link>
            </Button>
            <FormSubmitButton pendingLabel='Creating…'>
              Create user
            </FormSubmitButton>
          </CardFooter>
        </Form>
      </CardContent>
    </Card>
  )
}

export default UserForm
