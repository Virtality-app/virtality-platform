import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ExerciseVideoThumbnail from './exercise-video-thumbnail'

const wrist = {
  displayName: 'Wrist Extension',
  image: '/wrist.png',
  video: '/wrist.mp4',
}
const elbow = {
  displayName: 'Elbow Flexion',
  image: '/elbow.png',
  video: '/elbow.mp4',
}

const TwoThumbnails = () => {
  const [playing, setPlaying] = useState<string | null>(null)
  return [wrist, elbow].map((exercise) => (
    <ExerciseVideoThumbnail
      key={exercise.displayName}
      exercise={exercise}
      isPlaying={playing === exercise.displayName}
      onPlayingChange={(next) => setPlaying(next ? exercise.displayName : null)}
    />
  ))
}

const playingSources = () =>
  [...document.querySelectorAll('video')].map((v) => v.getAttribute('src'))

const play = vi.fn<() => Promise<void>>()

beforeEach(() => {
  play.mockReset().mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ExerciseVideoThumbnail', () => {
  it('has no play button when the exercise has no video', () => {
    render(
      <ExerciseVideoThumbnail
        exercise={{ ...wrist, video: null }}
        isPlaying={false}
        onPlayingChange={vi.fn()}
      />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('img', { name: /Wrist Extension/ })).toBeTruthy()
  })

  it('plays in place, and pauses back to the image', () => {
    render(<TwoThumbnails />)
    fireEvent.click(screen.getAllByRole('button', { name: /^Play/ })[0]!)
    expect(playingSources()).toEqual(['/wrist.mp4'])

    fireEvent.click(screen.getByRole('button', { name: /^Pause/ }))
    expect(playingSources()).toEqual([])
  })

  it('goes back to the image when the browser refuses to play', async () => {
    play.mockRejectedValue(new Error('NotAllowedError'))
    render(<TwoThumbnails />)
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /^Play/ })[0]!)
    })
    expect(playingSources()).toEqual([])
  })

  it('keeps the second video playing when the first was still loading', async () => {
    let rejectFirst: (error: Error) => void = () => {}
    play.mockImplementationOnce(
      () => new Promise<void>((_, reject) => (rejectFirst = reject)),
    )
    render(<TwoThumbnails />)
    fireEvent.click(screen.getAllByRole('button', { name: /^Play/ })[0]!)
    fireEvent.click(screen.getByRole('button', { name: /^Play/ }))
    await act(async () => rejectFirst(new Error('AbortError')))
    expect(playingSources()).toEqual(['/elbow.mp4'])
  })
})
