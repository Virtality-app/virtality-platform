import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExtendedPatientSession } from '@/types/models'
import SessionCardNotes from './session-card-notes'

type Options = { onSuccess: (data: unknown, variables: unknown) => unknown }
const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  options: null as unknown,
}))

vi.mock('@/lib/notify', () => ({ notify: { success: vi.fn() } }))
vi.mock('@/lib/analytics-contract', () => ({ trackAnalyticsEvent: vi.fn() }))
vi.mock('@virtality/react-query', () => ({
  getQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useORPC: () => ({
    patientSession: { list: { key: vi.fn() }, find: { key: vi.fn() } },
  }),
  useUpdatePatientSession: (options: unknown) => {
    mocks.options = options
    return { mutate: mocks.mutate, isPending: false }
  },
}))

const session = { id: 's1', notes: 'Old note' } as ExtendedPatientSession
const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
const edit = (value: string) => {
  render(<SessionCardNotes session={session} patientId='p1' />)
  click('Edit Notes')
  fireEvent.change(screen.getByRole('textbox'), { target: { value } })
}

beforeEach(() => mocks.mutate.mockClear())
afterEach(cleanup)

describe('SessionCardNotes', () => {
  it('keeps the editor and the text open until the save succeeds', () => {
    edit('New note')
    click('Save')
    expect(mocks.mutate).toHaveBeenCalledWith({ id: 's1', notes: 'New note' })
    expect(screen.getByRole('textbox')).toHaveValue('New note')

    act(() => {
      void (mocks.options as Options).onSuccess(null, { notes: 'New note' })
    })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('New note')).toBeInTheDocument()
  })

  it('shows the saved note again after Cancel, not the unsaved edit', () => {
    edit('Unsaved')
    click('Cancel')
    expect(screen.getByText('Old note')).toBeInTheDocument()
    expect(screen.queryByText('Unsaved')).not.toBeInTheDocument()
  })
})
