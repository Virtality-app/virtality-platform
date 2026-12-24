// PROTOTYPE: throwaway. What is known is a row. What isn't takes no room: it
// waits in one line of "Add" buttons.
/* eslint-disable i18next/no-literal-string */
import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import OpenRow from '../shared/open-row'
import SaveCancel from '../shared/save-cancel'
import Section from '../shared/section'
import type { RowEdit } from './use-row-edit'

export type Fact = {
  name: string
  label: string
  value?: string | null
  editor: ReactNode
}

const Facts = ({
  title,
  facts,
  edit,
  saving,
}: {
  title: string
  facts: Fact[]
  edit: RowEdit
  saving: boolean
}) => {
  const { row, save, cancel, toggle } = edit
  const rows = facts.filter((f) => f.value || row === f.name)
  const missing = facts.filter((f) => !rows.includes(f))

  return (
    <Section title={title} className='ph-no-capture'>
      {rows.map(({ name, label, value, editor }) => (
        <OpenRow
          key={name}
          label={label}
          value={value}
          empty='Not filled in yet'
          sensitive
          open={row === name}
          onToggle={() => toggle(name)}
        >
          {editor}
          <SaveCancel onSave={save} onCancel={cancel} saving={saving} />
        </OpenRow>
      ))}
      {missing.length ? (
        <div role='group' aria-label='Add' className='flex flex-wrap py-2'>
          {missing.map(({ name, label }) => (
            <Button
              key={name}
              type='button'
              variant='ghost'
              className='text-muted-foreground h-11 px-3 text-base has-[>svg]:px-2'
              onClick={() => toggle(name)}
            >
              <Plus aria-hidden /> {label}
            </Button>
          ))}
        </div>
      ) : null}
    </Section>
  )
}

export default Facts
