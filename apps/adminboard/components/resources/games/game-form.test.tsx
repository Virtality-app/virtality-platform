import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameAdminRow } from '@/lib/game-admin-row'

const createGame = vi.fn()
const updateGame = vi.fn()
const setThumbnail = vi.fn()

vi.mock('@virtality/react-query', () => ({
  useCreateGame: () => ({ mutateAsync: createGame }),
  useUpdateGame: () => ({ mutateAsync: updateGame }),
  useSetGameThumbnail: () => ({ mutateAsync: setThumbnail }),
}))

vi.mock('@/lib/notify', () => ({
  notify: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}))

import { GameForm } from './game-form'

const published: GameAdminRow = {
  id: 'g1',
  gameKey: 'PlankObjectCatcher',
  title: 'Plank',
  description: null,
  thumbnailUrl: 'https://cdn/x.png',
  needsRoomScan: true,
  state: 'Published',
  gameIdFixed: true,
  firstPublishedAt: new Date(),
  publishedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
}

describe('GameForm', () => {
  afterEach(() => cleanup())
  beforeEach(() => vi.clearAllMocks())

  it('switches to edit once created, so a failed thumbnail is retried as a save', async () => {
    createGame.mockResolvedValue({ id: 'new-id' })
    setThumbnail.mockRejectedValue(new Error('S3 down'))
    const onCreated = vi.fn()
    const onDone = vi.fn()
    const { container } = render(
      <GameForm
        row={null}
        onCreated={onCreated}
        onDone={onDone}
        onCancel={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText(/Game ID/), {
      target: { value: 'NewGame' },
    })
    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: 'New game' },
    })
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create game' }))

    await waitFor(() => expect(setThumbnail).toHaveBeenCalled())
    expect(createGame).toHaveBeenCalledTimes(1)
    expect(onCreated).toHaveBeenCalledWith({ id: 'new-id' })
    expect(setThumbnail).toHaveBeenCalledWith({ id: 'new-id', file })
    expect(onDone).not.toHaveBeenCalled()
  })

  it('leaves the Game ID out of the update once it is fixed', async () => {
    updateGame.mockResolvedValue(published)
    const onDone = vi.fn()
    render(<GameForm row={published} onDone={onDone} onCancel={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/^Title/), {
      target: { value: 'Plank 2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(updateGame).toHaveBeenCalledTimes(1)
    const input = updateGame.mock.calls[0]![0]
    expect(input).not.toHaveProperty('gameKey')
    expect(input).toMatchObject({ id: 'g1', title: 'Plank 2' })
  })
})
