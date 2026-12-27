import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PatientsTable from './patients-table'

const mocks = vi.hoisted(() => ({
  deletePatient: vi.fn(),
  patients: [] as { id: string; name: string }[],
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/hooks/use-is-authed', () => ({ default: vi.fn() }))
vi.mock('@/hooks/use-forward-return-to', () => ({
  useForwardReturnTo: (href: string) => href,
}))
vi.mock('@/lib/analytics-contract', () => ({ trackAnalyticsEvent: vi.fn() }))
vi.mock('@virtality/react-query', () => ({
  usePatients: () => ({ data: mocks.patients, isPending: false }),
  useDeletePatient: () => ({ mutate: mocks.deletePatient }),
  useORPC: () => ({ patient: { list: { key: () => ['patients'] } } }),
  getQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

const patient = (id: string, name: string) => ({
  id,
  name,
  email: null,
  phone: null,
  activeProgramName: null,
  totalSessions: 0,
  lastSessionAt: null,
})

const tick = (name: string) => {
  const row = screen.getByText(name).closest('tr')!
  fireEvent.click(within(row).getByRole('checkbox'))
}

const search = (value: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value } })

const checkboxOf = (name: string) =>
  within(screen.getByText(name).closest('tr')!).getByRole('checkbox')

const deleteSelected = () =>
  screen.queryByRole('button', { name: 'Delete Selected' })

beforeEach(() => {
  mocks.deletePatient.mockClear()
  mocks.patients = [
    patient('p1', 'Test Alpha'),
    patient('p2', 'Test Beta'),
    patient('p3', 'Test Gamma'),
  ]
})
afterEach(cleanup)

describe('PatientsTable bulk delete', () => {
  it('does not move the tick to another patient when searching', () => {
    render(<PatientsTable />)
    tick('Test Alpha')
    search('Beta')

    expect(screen.queryByText('Test Alpha')).not.toBeInTheDocument()
    expect(checkboxOf('Test Beta')).not.toBeChecked()
    expect(deleteSelected()).not.toBeInTheDocument()

    search('')
    expect(checkboxOf('Test Alpha')).toBeChecked()
  })

  it('keeps the tick on the same patient when the list reorders', () => {
    const { rerender } = render(<PatientsTable />)
    tick('Test Alpha')
    mocks.patients = [...mocks.patients].reverse()
    rerender(<PatientsTable />)

    expect(checkboxOf('Test Alpha')).toBeChecked()
    expect(checkboxOf('Test Gamma')).not.toBeChecked()
  })

  it('names every patient it will delete, then deletes only those', () => {
    render(<PatientsTable />)
    tick('Test Alpha')
    tick('Test Gamma')
    fireEvent.click(deleteSelected()!)

    const dialog = within(screen.getByRole('dialog'))
    expect(
      dialog.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['Test Alpha', 'Test Gamma'])

    fireEvent.click(dialog.getByRole('button', { name: 'Delete' }))
    expect(mocks.deletePatient.mock.calls.map(([input]) => input)).toEqual([
      { id: 'p1' },
      { id: 'p3' },
    ])
  })
})
