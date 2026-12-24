// PROTOTYPE: throwaway. The chart for people who can't see it.
/* eslint-disable i18next/no-literal-string */
import type { RepSet } from './movement'

const RepTable = ({ sets }: { sets: RepSet[] }) => (
  <table className='sr-only'>
    <caption>Progress of every repetition</caption>
    <tbody>
      {sets.map(({ set, reps }) => (
        <tr key={set}>
          <th scope='row'>Set {set}</th>
          {reps.map(({ rep, score }) => (
            <td key={rep}>{score.toFixed(1)}%</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)

export default RepTable
