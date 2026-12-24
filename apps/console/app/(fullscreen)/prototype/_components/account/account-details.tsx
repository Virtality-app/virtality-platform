// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import {
  useActivePendingPasswordChange,
  useHasPassword,
  useListAccounts,
} from '@virtality/react-query'
import { FormInput } from '@/components/ui/form'
import { PasswordCardBody } from '@/app/(app)/user/[id]/profile/_components/profile-password-card-body'
import { SignInMethods } from '@/app/(app)/user/[id]/profile/_components/profile-sign-in-methods'
import type { SessionUser } from '@/app/(app)/user/[id]/profile/_components/profile-info-form'
import { useProfileInfo } from '@/app/(app)/user/[id]/profile/_components/use-profile-info'
import { NavigationGuardDialog } from '@/components/dialogs/navigation-guard-dialog'
import useNavigationGuard from '@/hooks/use-navigation-guard'
import OpenRow from '../shared/open-row'
import SaveCancel from '../shared/save-cancel'
import Section from '../shared/section'
import PhotoRow from './photo-row'

const AccountDetails = ({ user }: { user: SessionUser }) => {
  const [row, setRow] = useState<string | null>(null)
  const password = useHasPassword()
  const pending = useActivePendingPasswordChange()
  const social = (useListAccounts().data ?? []).filter(
    (a) => a.providerId !== 'credential',
  )
  const info = useProfileInfo(user)
  const dirty =
    info.basicInfoForm.formState.isDirty || info.emailForm.formState.isDirty
  const { guard } = useNavigationGuard(dirty)
  const close = () => {
    info.basicInfoForm.reset()
    info.emailForm.reset()
    setRow(null)
  }
  const bind = (name: string) => ({
    open: row === name,
    onToggle: () => {
      // Save or Cancel first, so nothing typed is lost by a stray tap.
      if (dirty) return
      close()
      if (row !== name) setRow(name)
    },
  })
  const saveInfo = info.basicInfoForm.handleSubmit((values) => {
    info.onSubmitBasicInfo(values)
    setRow(null)
  })

  return (
    <Section title='You'>
      <PhotoRow
        user={user}
        form={info.basicInfoForm}
        saving={info.isUpdatingUser}
        onSave={saveInfo}
        onCancel={close}
        {...bind('photo')}
      />
      {(
        [
          ['name', 'Name', user.name],
          ['phoneNumber', 'Phone', user.phoneNumber],
        ] as const
      ).map(([name, label, value]) => (
        <OpenRow
          key={name}
          label={label}
          value={value}
          sensitive
          {...bind(name)}
        >
          <FormInput
            control={info.basicInfoForm.control}
            name={name}
            label={label}
          />
          <SaveCancel
            onSave={saveInfo}
            onCancel={close}
            saving={info.isUpdatingUser}
          />
        </OpenRow>
      ))}
      <OpenRow label='Email' value={user.email} sensitive {...bind('email')}>
        <FormInput
          control={info.emailForm.control}
          name='email'
          label='Email'
        />
        <p className='text-muted-foreground mt-2'>
          We send a link to the new address. It changes once you open it.
        </p>
        <SaveCancel
          label='Send the link'
          onSave={info.emailForm.handleSubmit(async (values) => {
            await info.onSubmitEmail(values)
            setRow(null)
          })}
          onCancel={close}
          saving={info.isUpdatingEmail}
        />
      </OpenRow>
      <OpenRow
        label='Password'
        value={
          pending.data
            ? 'Waiting for you to approve the change by email'
            : password.data
              ? 'Set'
              : ''
        }
        empty='Not set'
        {...bind('password')}
      >
        <div className='max-w-lg [&_[data-slot=card-content]]:px-0 [&_[data-slot=card-footer]]:border-0 [&_[data-slot=card-footer]]:p-0 [&_[data-slot=card-footer]_button]:ml-0'>
          <PasswordCardBody
            isLoading={password.isLoading || pending.isLoading}
            hasPassword={password.data}
            activePendingPasswordChange={pending.data}
          />
        </div>
      </OpenRow>
      {social.length ? (
        <OpenRow
          label='Signs in with'
          value={social
            .map((a) => a.providerId[0]?.toUpperCase() + a.providerId.slice(1))
            .join(', ')}
          {...bind('social')}
        >
          <SignInMethods />
        </OpenRow>
      ) : null}
      <NavigationGuardDialog
        {...guard}
        title='Leave without saving?'
        description='What you just changed will be lost.'
      />
    </Section>
  )
}

export default AccountDetails
