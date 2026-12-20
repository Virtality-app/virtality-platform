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

vi.mock('@virtality/react-query', () => ({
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

import { GameGuideSlotCard } from './game-guide-slot-card'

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

describe('GameGuideSlotCard', () => {
  afterEach(cleanup)
  beforeEach(() => {
    vi.clearAllMocks()
    assign.mockResolvedValue(withVideo)
    clear.mockResolvedValue(empty)
  })

  it('says where the slot plays and that it has no video yet', () => {
    render(<GameGuideSlotCard guide={empty} />)
    expect(screen.getByText('Room scan')).toBeInTheDocument()
    expect(screen.getByText(/room scan tour/)).toBeInTheDocument()
    expect(screen.getByText('No video chosen.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  it('shows the chosen video with Replace and Remove', () => {
    render(<GameGuideSlotCard guide={withVideo} />)
    expect(screen.getByText('guides/room-scan.mp4')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Replace video' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
  })

  it('saves an MP4 picked from the Bucket to the slot', async () => {
    render(<GameGuideSlotCard guide={empty} />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose video' }))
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

  it('removes the video after confirming', async () => {
    render(<GameGuideSlotCard guide={withVideo} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove video' }))
    await waitFor(() =>
      expect(clear).toHaveBeenCalledWith({ slot: 'roomScan' }),
    )
  })
})
