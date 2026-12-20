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

const assign = vi.fn()
const clear = vi.fn()
const mockUseGameGuides = vi.fn()

vi.mock('@virtality/react-query', () => ({
  useGameGuides: () => mockUseGameGuides(),
  useAssignGameGuide: () => ({ mutateAsync: assign }),
  useClearGameGuide: () => ({ mutateAsync: clear }),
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

const empty: GameGuideItem = {
  slot: 'roomScan',
  objectKey: null,
  cdnUrl: null,
  updatedAt: null,
}

const withVideo: GameGuideItem = {
  slot: 'roomScan',
  objectKey: 'guides/room-scan.mp4',
  cdnUrl: 'https://cdn.example/guides/room-scan.mp4',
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
    assign.mockResolvedValue(withVideo)
    clear.mockResolvedValue(empty)
  })

  it('lists no guides until one has a video, and offers Add video', () => {
    showGuides([empty])
    render(<GameGuideTable />)
    expect(screen.getByText('No guide videos yet.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add video' })).toBeEnabled()
  })

  it('adds a video to the only guide without one', async () => {
    showGuides([empty])
    render(<GameGuideTable />)
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }))
    expect(screen.getByText('Add a guide video')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Mock pick mp4'))
    expect(await screen.findByText('guides/room-scan.mp4')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith({
        slot: 'roomScan',
        objectKey: 'guides/room-scan.mp4',
      }),
    )
  })

  it('shows a guide with a video as a row, and disables Add video when all have one', () => {
    showGuides([withVideo])
    render(<GameGuideTable />)
    expect(screen.getByText('Room scan')).toBeInTheDocument()
    expect(screen.getByText('guides/room-scan.mp4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add video' })).toBeDisabled()
  })

  it('plays the video large when the thumbnail is pressed', () => {
    showGuides([withVideo])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Play the Room scan guide video' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Room scan guide' }),
    ).toBeInTheDocument()
  })

  it('changes the video of a guide', async () => {
    showGuides([withVideo])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Change the Room scan guide video' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Change the Room scan guide video' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByText('Mock pick mp4'))
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith({
        slot: 'roomScan',
        objectKey: 'guides/room-scan.mp4',
      }),
    )
  })

  it('removes the video after confirming', async () => {
    showGuides([withVideo])
    render(<GameGuideTable />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove the Room scan guide video' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove video' }))
    await waitFor(() =>
      expect(clear).toHaveBeenCalledWith({ slot: 'roomScan' }),
    )
  })
})
