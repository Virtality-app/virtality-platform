import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameAdminRow } from '@/lib/game-admin-row'

const rows: GameAdminRow[] = []
const createGame = vi.fn()
const updateGame = vi.fn()
const setThumbnail = vi.fn()
const publishGame = vi.fn()

vi.mock('@virtality/react-query', () => ({
  useGameCatalog: () => ({
    data: [...rows],
    isPending: false,
    refetch: vi.fn(),
  }),
  useCreateGame: () => ({ mutateAsync: createGame }),
  useUpdateGame: () => ({ mutateAsync: updateGame }),
  useSetGameThumbnail: () => ({ mutateAsync: setThumbnail }),
  usePublishGame: () => ({ mutate: publishGame, isPending: false }),
  useUnpublishGame: () => ({ mutateAsync: vi.fn() }),
  useDeleteGame: () => ({ mutateAsync: vi.fn() }),
}))

vi.mock('@/lib/notify', () => ({
  notify: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

import GameTable from './game-table'

const draftRow = (): GameAdminRow => ({
  id: 'new-id',
  gameKey: 'NewGame',
  title: 'New game',
  description: null,
  thumbnailUrl: null,
  needsRoomScan: false,
  state: 'Draft',
  gameIdFixed: false,
  firstPublishedAt: null,
  publishedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
})

describe('Game dialog: create, then a failed thumbnail', () => {
  afterEach(() => cleanup())
  beforeEach(() => {
    vi.clearAllMocks()
    rows.length = 0
  })

  it('stays open as an edit, keeps the file, and Save retries only the upload', async () => {
    createGame.mockImplementation(async () => {
      rows.push(draftRow())
      return { id: 'new-id' }
    })
    setThumbnail.mockRejectedValue(new Error('S3 down'))
    render(<GameTable />)

    fireEvent.click(screen.getByRole('button', { name: /Create/ }))
    fireEvent.change(await screen.findByLabelText(/Game ID/), {
      target: { value: 'NewGame' },
    })
    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: 'New game' },
    })
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]')!
    fireEvent.change(input, { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Create game' }))

    // The upload failed, but the dialog is still open, now saving an edit.
    const save = await screen.findByRole('button', { name: 'Save' })
    await waitFor(() => expect(setThumbnail).toHaveBeenCalledTimes(1))
    expect(createGame).toHaveBeenCalledTimes(1)

    // The picked file is still in the same input.
    expect(document.querySelector<HTMLInputElement>('input[type="file"]')).toBe(
      input,
    )
    expect(input.files?.[0]).toBe(file)

    // Publish is blocked while the thumbnail is unsaved, and still focusable.
    const publish = screen.getByRole('button', { name: 'Publish' })
    expect(publish.getAttribute('aria-disabled')).toBe('true')
    expect(publish.hasAttribute('disabled')).toBe(false)
    expect(screen.getByText('Save your changes before publishing')).toBeTruthy()
    fireEvent.click(publish)
    expect(publishGame).not.toHaveBeenCalled()

    // Save retries only the upload.
    fireEvent.click(save)
    await waitFor(() => expect(setThumbnail).toHaveBeenCalledTimes(2))
    expect(setThumbnail).toHaveBeenLastCalledWith({ id: 'new-id', file })
    expect(createGame).toHaveBeenCalledTimes(1)
    expect(updateGame).not.toHaveBeenCalled()
  })
})
