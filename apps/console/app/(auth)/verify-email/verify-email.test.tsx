import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import VerifyEmail from './verify-email'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  search: 'email=ana%40clinic.test',
  sendVerificationEmail: vi.fn(),
}))

vi.mock('@/i18n/use-client-t', async () =>
  (await import('@/i18n/test-t')).useClientTMock(),
)

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(mocks.search),
}))

vi.mock('posthog-js', () => ({ default: { reloadFeatureFlags: vi.fn() } }))

vi.mock('@/auth-client', () => ({
  authClient: { sendVerificationEmail: mocks.sendVerificationEmail },
}))

vi.mock('@virtality/react-query', () => ({
  useIsUserVerified: () => ({ data: false }),
  useEntitlementStanding: () => ({ refetch: vi.fn() }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  mocks.search = 'email=ana%40clinic.test'
})

const sendButton = () =>
  screen.getByRole('button', { name: /verification email/ })

describe('VerifyEmail', () => {
  it('says the email was sent after a normal sign-up', () => {
    render(<VerifyEmail />)

    expect(screen.getByText('Check your email')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Resend in/ })).toBeDisabled()
  })

  it('says the email was not sent, and offers Send straight away', () => {
    mocks.search = 'email=ana%40clinic.test&not_sent=1'
    render(<VerifyEmail />)

    expect(screen.getByText('Email not sent')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your account is created',
    )
    expect(sendButton()).toHaveTextContent('Send verification email')
    expect(sendButton()).toBeEnabled()
  })

  it('shows the failure when Resend fails', async () => {
    mocks.sendVerificationEmail.mockResolvedValue({
      data: null,
      error: { code: 'VERIFICATION_EMAIL_NOT_SENT', status: 502 },
    })
    render(<VerifyEmail remainingTime={0} />)

    fireEvent.click(sendButton())

    expect(await screen.findByText('Email not sent')).toBeInTheDocument()
    expect(sendButton()).toBeEnabled()
  })

  it('returns to "Check your email" once sending works', async () => {
    mocks.search = 'email=ana%40clinic.test&not_sent=1'
    mocks.sendVerificationEmail.mockResolvedValue({
      data: { status: true },
      error: null,
    })
    render(<VerifyEmail />)

    fireEvent.click(sendButton())

    expect(await screen.findByText('Check your email')).toBeInTheDocument()
    expect(mocks.replace).toHaveBeenCalledWith(
      '/verify-email?email=ana%40clinic.test',
    )
    expect(screen.getByRole('button', { name: /Resend in/ })).toBeDisabled()
  })
})
