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
let catalogFetching = false

vi.mock('@virtality/react-query', () => ({
  useGameCatalog: () => ({
    data: [...rows],
    isPending: false,
    isFetching: catalogFetching,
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

import { notify } from '@/lib/notify'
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
    catalogFetching = false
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
  it('holds the dialog open while the created row loads, then closes if it never appears', async () => {
    createGame.mockResolvedValue({ id: 'gone-id' })
    setThumbnail.mockRejectedValue(new Error('S3 down'))
    catalogFetching = true
    const { rerender } = render(<GameTable />)

    fireEvent.click(screen.getByRole('button', { name: /Create/ }))
    fireEvent.change(await screen.findByLabelText(/Game ID/), {
      target: { value: 'NewGame' },
    })
    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: 'New game' },
    })
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create game' }))

    await waitFor(() => expect(setThumbnail).toHaveBeenCalledTimes(1))
    // Row absent while the catalog is loading: open, Save held and named Save.
    const save = await screen.findByRole('button', { name: 'Save' })
    expect((save as HTMLButtonElement).disabled).toBe(true)

    // The catalog settled without the row: the dialog closes with a notice.
    catalogFetching = false
    rerender(<GameTable />)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Save' })).toBeNull(),
    )
    expect(notify.warning).toHaveBeenCalledWith(
      'That game is no longer in the catalog.',
    )
  })

  it('shows the second game its own values after closing the first', async () => {
    rows.push(
      { ...draftRow(), id: 'a', gameKey: 'GameA', title: 'Alpha' },
      { ...draftRow(), id: 'b', gameKey: 'GameB', title: 'Beta' },
    )
    render(<GameTable />)

    fireEvent.click(screen.getByText('Alpha'))
    const title = await screen.findByLabelText(/^Title/)
    expect((title as HTMLInputElement).value).toBe('Alpha')
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: {
        files: [new File(['x'], 'a.png', { type: 'image/png' })],
      },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!)
    await waitFor(() => expect(screen.queryByLabelText(/^Title/)).toBeNull())

    fireEvent.click(screen.getByText('Beta'))
    const second = await screen.findByLabelText(/^Title/)
    expect((second as HTMLInputElement).value).toBe('Beta')
    expect(
      document.querySelector<HTMLInputElement>('input[type="file"]')?.files
        ?.length,
    ).toBe(0)
  })
})
