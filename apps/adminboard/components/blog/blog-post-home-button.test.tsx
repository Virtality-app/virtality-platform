import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BlogPostHomeButton } from './blog-post-home-button'
import type { BlogPostListItem } from './blog-post-list-item'

const setShowOnHome = vi.fn(async () => ({}))

vi.mock('@virtality/react-query', () => ({
  useSetBlogPostShowOnHome: () => ({
    mutateAsync: setShowOnHome,
    isPending: false,
  }),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const post = (showOnHome: boolean) =>
  ({
    id: 'post-1',
    title: 'InnoDays Crete',
    version: 4,
    showOnHome,
  }) as BlogPostListItem

afterEach(() => {
  cleanup()
  setShowOnHome.mockClear()
})

describe('BlogPostHomeButton', () => {
  it('offers to show an item that is not on the home page', () => {
    render(<BlogPostHomeButton post={post(false)} />)

    const button = screen.getByRole('button', { name: 'Show on home' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button).not.toHaveClass('bg-success')
  })

  it('shows a picked item as on, in green, and hides it on click', () => {
    render(<BlogPostHomeButton post={post(true)} />)

    const button = screen.getByRole('button', { name: 'On home page' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveClass('bg-success')

    fireEvent.click(button)
    expect(setShowOnHome).toHaveBeenCalledWith({
      id: 'post-1',
      expectedVersion: 4,
      showOnHome: false,
    })
  })
})
