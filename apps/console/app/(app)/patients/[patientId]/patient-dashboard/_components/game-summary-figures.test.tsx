import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { summarizeGameRuns } from '@virtality/shared/utils'
import { GameSummaryFigures } from './game-summary-figures'
import { gameRun } from './game-test-fixtures'

afterEach(cleanup)

describe('GameSummaryFigures', () => {
  it('shows dashes for best-of until a run completes', () => {
    render(
      <GameSummaryFigures
        summary={summarizeGameRuns([gameRun(1, { cutShort: true })])}
      />,
    )
    expect(screen.getByText('Best score').nextSibling).toHaveTextContent('—')
    expect(screen.getByText('Best level').nextSibling).toHaveTextContent('—')
  })

  it('ignores cut-short runs in best-of but counts their Plank Time in the total', () => {
    render(
      <GameSummaryFigures
        summary={summarizeGameRuns([
          gameRun(1, { score: 100, plankSec: 30 }),
          gameRun(2, { score: 900, plankSec: 30, cutShort: true }),
        ])}
      />,
    )
    expect(screen.getByText('Best score').nextSibling).toHaveTextContent('100')
    expect(screen.getByText('Total Plank Time').nextSibling).toHaveTextContent(
      '1:00',
    )
  })
})
