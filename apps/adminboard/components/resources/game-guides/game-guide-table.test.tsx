import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { GameGuideItem } from '@virtality/shared/types'

const create = vi.fn()
const changeVideo = vi.fn()
const remove = vi.fn()
const mockUseGameGuides = vi.fn()

vi.mock('@virtality/react-query', () => ({
  useGameGuides: () => mockUseGameGuides(),
  useCreateGameGuide: () => ({ mutateAsync: create }),
  useChangeGameGuideVideo: () => ({ mutateAsync: changeVideo }),
  useRemoveGameGuide: () => ({ mutateAsync: remove }),
  useUploadBucketObjects: () => ({
    isPending: false,
    mutateAsync: vi.fn(),
    reset: vi.fn(),
  }),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/components/email/bucket-object-picker-dialog', () => ({
  BucketObjectPickerDialog: ({
    onSelect,
    objectKind,
  }: {
    onSelect?: (objectKey: string) => void
    objectKind?: string
  }) => (
    <button type='button' onClick={() => onSelect?.('guides/room-scan.mp4')}>
      Mock pick {objectKind}
    </button>
  ),
}))

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TabsTrigger: ({ children }: { children: ReactNode }) => (
    <button type='button'>{children}</button>
  ),
  TabsContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

import GameGuideTable from './game-guide-table'

const roomScan: GameGuideItem = {
  guideKey: 'roomScan',
  title: 'Room scan',
  objectKey: 'guides/room-scan.mp4',
  cdnUrl: 'https://cdn.example/guides/room-scan.mp4',
  createdAt: new Date('2026-12-20T12:00:00Z'),
  updatedAt: new Date('2026-12-20T12:00:00Z'),
}

const showGuides = (guides: GameGuideItem[]) =>
  mockUseGameGuides.mockReturnValue({
    data: guides,
    isPending: false,
    isError: false,
  })

describe('GameGuideTable', () => {
  afterEach(cleanup)
  beforeEach(() => {
    vi.clearAllMocks()
    create.mockResolvedValue(roomScan)
    changeVideo.mockResolvedValue(roomScan)
    remove.mockResolvedValue(undefined)
  })

  it('shows an empty table with Add video', () => {
    showGuides([])
    render(<GameGuideTable />)
    expect(screen.getByText('No guide videos yet.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add video' })).toBeEnabled()
  })

  it('keeps Add video available when guides exist', () => {
    showGuides([roomScan])
    render(<GameGuideTable />)
    expect(screen.getByText('Room scan')).toBeInTheDocument()
    expect(screen.getByText('roomScan')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add video' })).toBeEnabled()
  })

  it('adds a guide with a name, a Guide ID and a video', async () => {
    showGuides([])
    render(<GameGuideTable />)
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }))
    fireEvent.change(screen.getByLabelText(/^Name/), {
      target: { value: 'Room scan' },
    })
    fireEvent.change(screen.getByLabelText(/^Guide ID/), {
      target: { value: 'roomScan' },
    })
    fireEvent.click(screen.getByText('Mock pick mp4'))
    expect(await screen.findByText('guides/room-scan.mp4')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add guide' }))
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({
        title: 'Room scan',
        guideKey: 'roomScan',
        objectKey: 'guides/room-scan.mp4',
      }),
    )
  })

  it('refuses a Guide ID that is not letters and digits', async () => {
    showGuides([])
    render(<GameGuideTable />)
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }))
    fireEvent.change(screen.getByLabelText(/^Name/), {
      target: { value: 'Room scan' },
    })
    fireEvent.change(screen.getByLabelText(/^Guide ID/), {
      target: { value: 'room-scan' },
    })
    fireEvent.click(screen.getByText('Mock pick mp4'))
    fireEvent.click(await screen.findByRole('button', { name: 'Add guide' }))
    expect(
      await screen.findByText(/starting with a lowercase letter/),
    ).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('plays the video large when the thumbnail is pressed', () => {
    showGuides([roomScan])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Play the Room scan guide video' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Room scan guide' }),
    ).toBeInTheDocument()
  })

  it('changes the video of a guide', async () => {
    showGuides([roomScan])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Change the Room scan guide video' }),
    )
    fireEvent.click(screen.getByText('Mock pick mp4'))
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(changeVideo).toHaveBeenCalledWith({
        guideKey: 'roomScan',
        objectKey: 'guides/room-scan.mp4',
      }),
    )
  })

  it('removes a guide after confirming', async () => {
    showGuides([roomScan])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove the Room scan guide' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove guide' }))
    await waitFor(() =>
      expect(remove).toHaveBeenCalledWith({ guideKey: 'roomScan' }),
    )
  })
})
