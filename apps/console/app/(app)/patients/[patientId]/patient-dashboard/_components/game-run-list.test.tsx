import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { GameRunList } from './game-run-list'
import { gameRun } from './game-test-fixtures'

afterEach(cleanup)

describe('GameRunList', () => {
  it('lists score, level and Plank Time for each run', () => {
    render(<GameRunList runs={[gameRun(1, { plankSec: 75 })]} />)
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(screen.getByText('1:15')).toBeInTheDocument()
    expect(screen.getByText('Plank Time')).toBeInTheDocument()
  })

  it('marks a cut-short run and never calls it the best', () => {
    render(
      <GameRunList
        runs={[gameRun(1), gameRun(2, { score: 900, cutShort: true })]}
      />,
    )
    expect(screen.getAllByText('Cut short')).toHaveLength(1)
    expect(screen.getAllByText('Best')).toHaveLength(1)
    expect(screen.getByText('Best').closest('tr')).toHaveTextContent('100')
  })

  it('marks no best run when every run was cut short', () => {
    render(<GameRunList runs={[gameRun(1, { cutShort: true })]} />)
    expect(screen.queryByText('Best')).not.toBeInTheDocument()
  })
})
