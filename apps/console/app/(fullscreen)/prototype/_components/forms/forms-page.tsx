// PROTOTYPE: throwaway. Fourteen forms in three lists become one sentence.
/* eslint-disable i18next/no-literal-string */
'use client'

import { useState } from 'react'
import { Button } from '@virtality/ui/components/button'
import Choices from '../shared/choices'
import OpenRow from '../shared/open-row'
import PageFrame from '../shared/page-frame'
import Word from '../v1-sentence/word'
import { FORMS, LANG, WHEN, WHO, type Form } from './forms'
import FormsHelp from './forms-help'

type Part = 'who' | 'when' | 'lang'
const PARTS = { who: WHO, when: WHEN, lang: LANG }
const NAMES = { who: 'Who', when: 'When', lang: 'Language' }

const FormsPage = () => {
  const [form, setForm] = useState<Form>(
    FORMS.find((f) => f.who === 'vr' && f.when === 'before-session')!,
  )
  const [part, setPart] = useState<Part | null>(null)
  const [open, setOpen] = useState(false)
  const [help, setHelp] = useState(false)

  // Not every form exists. Only offer what does, and keep what still fits.
  const options = (of: Part) =>
    PARTS[of].filter(
      ({ value }) =>
        of === 'who' ||
        FORMS.some(
          (f) =>
            f.who === form.who &&
            f[of] === value &&
            (of === 'when' || f.when === form.when),
        ),
    )
  const pick = (of: Part, value: string) => {
    const fit = (f: Form) =>
      (f.when === form.when ? 2 : 0) + (f.lang === form.lang ? 1 : 0)
    const best = FORMS.filter(
      (f) => f[of] === value && (of === 'who' || f.who === form.who),
    ).sort((a, b) => fit(b) - fit(a))[0]
    if (best) setForm(best)
    setPart(null)
  }
  const word = (of: Part) => (
    <Word
      open={part === of}
      onClick={() => {
        setOpen(false)
        setPart(part === of ? null : of)
      }}
    >
      {PARTS[of].find((o) => o.value === form[of])?.label}
    </Word>
  )

  return (
    <PageFrame
      title={
        <span className='leading-[1.4]'>
          {word('who')} fills in the form {word('when')} in {word('lang')}
        </span>
      }
    >
      {part ? (
        <Choices
          className='-mt-4'
          label={NAMES[part]}
          options={options(part)}
          value={form[part]}
          onPick={(value) => pick(part, value)}
        />
      ) : null}
      {open ? (
        <iframe
          key={form.url}
          src={form.url}
          title='The form'
          className='h-[80svh] w-full rounded-lg border bg-white'
        />
      ) : (
        <Button
          variant='primary'
          className='h-14 self-start px-8 text-lg'
          onClick={() => {
            setPart(null)
            setOpen(true)
          }}
        >
          Open the form
        </Button>
      )}
      <div className='border-y'>
        <OpenRow
          label='Help'
          value='Who fills in which form, and when'
          open={help}
          onToggle={() => setHelp(!help)}
        >
          <FormsHelp />
        </OpenRow>
      </div>
    </PageFrame>
  )
}

export default FormsPage
