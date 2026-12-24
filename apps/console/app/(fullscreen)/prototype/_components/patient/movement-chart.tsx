// PROTOTYPE: throwaway. Is it getting better? One line, one point a session.
/* eslint-disable i18next/no-literal-string */
import { format, isSameDay } from 'date-fns'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { SessionListRowModel } from '@/lib/session-list-row'
import MovementTooltip, { type MovementPoint } from './movement-tooltip'

const TICK = { fill: 'var(--muted-foreground)', fontSize: 14 }

/** Rows oldest first. */
const MovementChart = ({ rows }: { rows: SessionListRowModel[] }) => {
  const points = rows.flatMap((row): MovementPoint[] =>
    row.date && row.avgProgressPct != null
      ? [
          {
            at: row.date.getTime(),
            average: row.avgProgressPct,
            best: row.bestRepPct,
            program: row.programName,
          },
        ]
      : [],
  )
  if (points.length < 2) return null
  // One label a day, however many sessions it had.
  const days = points.filter(
    (p, i) => i === 0 || !isSameDay(p.at, points[i - 1].at),
  )

  return (
    <figure>
      <figcaption className='mb-3'>
        Average progress, session by session
      </figcaption>
      <div className='h-52 w-full'>
        <ResponsiveContainer>
          <LineChart
            data={points}
            margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke='var(--border)' />
            <XAxis
              dataKey='at'
              type='number'
              scale='time'
              domain={['dataMin', 'dataMax']}
              ticks={days.map((p) => p.at)}
              tickFormatter={(at: number) => format(at, 'd MMM')}
              tick={TICK}
              tickLine={false}
              axisLine={false}
              minTickGap={40}
              padding={{ left: 12, right: 12 }}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              unit='%'
              width={52}
              tick={TICK}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<MovementTooltip />}
              cursor={{ stroke: 'var(--border)' }}
            />
            <Line
              dataKey='average'
              stroke='var(--foreground)'
              strokeWidth={2}
              dot={{
                r: 4,
                fill: 'var(--foreground)',
                stroke: 'var(--background)',
                strokeWidth: 2,
              }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

export default MovementChart
