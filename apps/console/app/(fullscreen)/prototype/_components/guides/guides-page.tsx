// PROTOTYPE: throwaway. Tap a guide and it plays right there.
/* eslint-disable i18next/no-literal-string */
'use client'

import { useState } from 'react'
import { guides, type Guide } from '@/data/static/guides'
import PageFrame from '../shared/page-frame'
import Section from '../shared/section'
import GuideRow from './guide-row'

const isHeadset = (guide: Guide) => Boolean(guide.metaData?.additionalInfoURL)

const GuidesPage = () => {
  const [playing, setPlaying] = useState<string | null>(null)
  const list = (items: Guide[]) =>
    items.map((guide) => (
      <GuideRow
        key={guide.videoURL}
        guide={guide}
        open={playing === guide.videoURL}
        onToggle={() =>
          setPlaying(playing === guide.videoURL ? null : guide.videoURL)
        }
      />
    ))

  return (
    <PageFrame title='Guides' lead='Short videos. Tap one to watch it here.'>
      <Section title='The headset'>{list(guides.filter(isHeadset))}</Section>
      <Section
        title='Virtality'
        lead='Recorded with the current app, so the screens look different from these.'
      >
        {list(guides.filter((guide) => !isHeadset(guide)))}
      </Section>
    </PageFrame>
  )
}

export default GuidesPage
