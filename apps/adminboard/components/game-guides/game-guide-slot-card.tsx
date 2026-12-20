'use client'

import EmptyState from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@virtality/ui/components/card'
import { GAME_GUIDE_SLOT_PLACEMENT } from '@/lib/game-guide'
import {
  GAME_GUIDE_SLOT_TITLES,
  type GameGuideItem,
} from '@virtality/shared/types'
import { Film, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AssignGameGuideDialog } from './assign-game-guide-dialog'
import { ClearGameGuideDialog } from './clear-game-guide-dialog'

/** One slot: where it plays, its video, and Choose video / Remove. */
export function GameGuideSlotCard({ guide }: { guide: GameGuideItem }) {
  const [assignOpen, setAssignOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const title = GAME_GUIDE_SLOT_TITLES[guide.slot]

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {GAME_GUIDE_SLOT_PLACEMENT[guide.slot]}
        </CardDescription>
        <CardAction className='flex flex-wrap gap-2'>
          {guide.objectKey ? (
            <Button variant='outline' onClick={() => setClearOpen(true)}>
              <Trash2 />
              Remove
            </Button>
          ) : null}
          <Button variant='primary' onClick={() => setAssignOpen(true)}>
            <Film />
            {guide.objectKey ? 'Replace video' : 'Choose video'}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {guide.objectKey && guide.cdnUrl ? (
          <div className='space-y-3'>
            <p
              className='text-muted-foreground truncate font-mono text-xs'
              title={guide.objectKey}
            >
              {guide.objectKey}
            </p>
            <div className='bg-media overflow-hidden rounded-xl border'>
              <video
                key={guide.cdnUrl}
                controls
                controlsList='nodownload'
                src={guide.cdnUrl}
                className='aspect-video w-full'
              />
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Film}
            title='No video chosen.'
            description='The console shows this guide without a video until you choose one.'
          />
        )}
      </CardContent>

      <AssignGameGuideDialog
        slot={guide.slot}
        title={title}
        open={assignOpen}
        onOpenChange={setAssignOpen}
      />
      <ClearGameGuideDialog
        guide={guide}
        title={title}
        open={clearOpen}
        onOpenChange={setClearOpen}
      />
    </Card>
  )
}
