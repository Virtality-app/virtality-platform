// PROTOTYPE: throwaway. One sentence says where things stand; the headset in it
// can be changed. Commands go to the real headset.
/* eslint-disable i18next/no-literal-string */
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@virtality/ui/components/button'
import { Skeleton } from '@virtality/ui/components/skeleton'
import { HeadsetDidNotConfirmDialog } from '@/components/headset-did-not-confirm-dialog'
import { HeadsetReplacementDialog } from '@/components/headset-replacement-dialog'
import { useVrVideoPage } from '@/hooks/use-vr-video-page'
import { formatByteSize } from '@/lib/headset-library-format'
import Choices from '../shared/choices'
import PageFrame from '../shared/page-frame'
import Section from '../shared/section'
import Word from '../v1-sentence/word'
import DownloadAdvice from './download-advice'
import VideoRow from './video-row'

const VideosPage = () => {
  const page = useVrVideoPage()
  const [choosing, setChoosing] = useState(false)
  const headset = page.headsets.find((h) => h.id === page.selectedId)

  if (page.catalogPending) {
    return (
      <PageFrame title='Videos'>
        <Skeleton className='h-96 w-full' />
      </PageFrame>
    )
  }
  if (!headset) {
    return (
      <PageFrame
        title='Videos play from the headset'
        lead='Pair a headset first, then download videos to it here.'
      >
        <Button
          asChild
          variant='primary'
          className='h-12 self-start px-6 text-base'
        >
          <Link href='/prototype/headsets'>Pair a headset</Link>
        </Button>
      </PageFrame>
    )
  }

  const busy = page.rows.some((row) =>
    ['requested', 'downloading', 'paused'].includes(row.cell.type),
  )
  const several = page.headsets.length > 1
  const connected = page.roomComplete && !page.frozen

  return (
    <PageFrame
      title={
        <>
          {headset.readyCount} of {headset.totalCount} videos are on{' '}
          {several ? (
            <Word open={choosing} onClick={() => setChoosing(!choosing)}>
              {headset.name}
            </Word>
          ) : (
            headset.name
          )}
        </>
      }
      lead={
        connected
          ? headset.freeBytes == null
            ? 'It’s on.'
            : `It’s on, with ${formatByteSize(headset.freeBytes)} free.`
          : page.selectedOnline
            ? 'Connecting to it now.'
            : 'It’s off. Turn it on and open Virtality on it to add or remove videos.'
      }
    >
      {choosing ? (
        <Choices
          className='-mt-6'
          label='Headset'
          options={page.headsets.map((h) => ({
            value: h.id,
            label: `${h.name}, ${h.online ? 'on' : 'off'}`,
          }))}
          value={headset.id}
          onPick={(id) => {
            page.setSelectedId(id)
            setChoosing(false)
          }}
        />
      ) : null}
      {connected && (busy || headset.readyCount < headset.totalCount) ? (
        <DownloadAdvice />
      ) : null}
      <Section title='All videos'>
        {page.rows.map((row) => (
          <VideoRow
            key={`${headset.id}:${row.videoId}`}
            row={row}
            connected={connected}
            freeBytes={page.freeBytes}
            onDownload={() => page.onDownload(row.videoId)}
            onPause={() => page.onPause(row.videoId)}
            onCancel={() => page.onCancel(row.videoId)}
            onDelete={() => page.onDelete(row.videoId)}
          />
        ))}
      </Section>
      <HeadsetDidNotConfirmDialog
        reason={page.confirmReason}
        onOpenChange={(open) => {
          if (!open) page.dismissConfirm()
        }}
      />
      <HeadsetReplacementDialog
        open={page.replacementDialogOpen}
        onOpenChange={(open) => {
          if (!open) page.dismissReplacementDialog()
        }}
      />
    </PageFrame>
  )
}

export default VideosPage
