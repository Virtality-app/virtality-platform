'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/auth-client'
import { FieldError } from '@/components/ui/field'
import { Form, FormInput } from '@/components/ui/form'
import { FormSubmitButton } from '@/components/ui/form-submit-button'
import { useZodForm } from '@/components/ui/use-zod-form'
import { LoginFormSchema } from '@/types/definitions'
import type { LoginForm } from '@/types/models'

const LogIn = () => {
  const router = useRouter()
  const [loginError, setLoginError] = useState<string | null>(null)

  const form = useZodForm(LoginFormSchema, {
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: LoginForm) => {
    setLoginError(null)
    const { error } = await authClient.signIn.email(values)

    if (error) {
      setLoginError(error.message ?? 'Sign-in failed. Try again.')
      return
    }

    router.push('/')
  }

  return (
    <div className='flex h-svh flex-col items-center justify-center gap-4'>
      <h1 className='text-3xl font-bold'>Adminboard</h1>
      <div className='flex w-full max-w-lg flex-col gap-4 rounded-lg p-8'>
        <Form form={form} onSubmit={onSubmit}>
          <hr />
          <div className='mt-4 flex flex-col gap-4'>
            <FormInput
              control={form.control}
              name='email'
              label='Email'
              type='email'
              autoComplete='email'
              required
            />
            <FormInput
              control={form.control}
              name='password'
              label='Password'
              type='password'
              autoComplete='current-password'
              required
            />
            <FieldError>{loginError}</FieldError>
            <FormSubmitButton variant='default' pendingLabel='Signing in…'>
              Sign in
            </FormSubmitButton>
          </div>
        </Form>
      </div>
    </div>
  )
}

export default LogIn
