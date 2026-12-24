// PROTOTYPE: throwaway. 1: the whole app is one sentence. Tap a word to change it.
/* eslint-disable i18next/no-literal-string */
import { useState } from 'react'
import { Play } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import { cn } from '@/lib/utils'
import ActivityPicker from '../shared/activity-picker'
import LiveStrip from '../shared/live-strip'
import AccountMenu from '../shared/account-menu'
import PeoplePicker from '../shared/people-picker'
import Takeover from '../shared/takeover'
import type { Clinic } from '../shared/use-clinic'
import type { Activity, Person } from '../shared/types'
import HeadsetPicker from './headset-picker'
import Word from './word'

const VERB = { exercise: 'does', video: 'watches', game: 'plays' }
type Slot = 'who' | 'what' | 'where'

const Sentence = ({
  clinic,
  startWith,
  openSession,
}: {
  clinic: Clinic
  /** The patient whose profile was just open. */
  startWith?: string
  /** A running session tapped on another page. */
  openSession?: string
}) => {
  const [picked, setPicked] = useState<Person | null>(
    () => clinic.people.find((p) => p.id === startWith) ?? null,
  )
  const [changed, setChanged] = useState<Activity | null>(null)
  const [headsetId, setHeadsetId] = useState<string | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [openId, setOpenId] = useState(openSession ?? null)

  const inSession = clinic.sessions.map((s) => s.patient.id)
  const free = clinic.people.filter((p) => !inSession.includes(p.id))
  const person = free.find((p) => p.id === picked?.id) ?? free[0]
  const activity = changed ?? clinic.suggest(person?.id)
  const headset =
    clinic.headsets.find((h) => h.id === headsetId && !h.session) ??
    clinic.freeHeadset
  const open = clinic.sessions.find((s) => s.id === openId)
  const word = (name: Slot) => ({
    open: slot === name,
    onClick: () => setSlot(slot === name ? null : name),
  })

  if (open) {
    return (
      <Takeover
        clinic={clinic}
        session={open}
        onLeave={() => setOpenId(null)}
      />
    )
  }
  return (
    <div className='flex flex-1 flex-col p-6 md:p-10'>
      <div className='flex min-h-11 items-center justify-between'>
        <LiveStrip sessions={clinic.sessions} onOpen={setOpenId} />
        <AccountMenu className='ml-auto' />
      </div>
      <div
        className={cn(
          'mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10',
          slot ? 'pt-8' : 'justify-center',
        )}
      >
        <p className='-mx-2 text-4xl leading-[1.5] font-medium tracking-tight md:text-6xl md:leading-[1.4]'>
          <Word {...word('who')} sensitive>
            {person?.name ?? 'Someone new'}
          </Word>{' '}
          {activity ? VERB[activity.kind] : 'does'}{' '}
          <Word {...word('what')}>{activity?.title ?? 'something'}</Word> on{' '}
          <Word {...word('where')}>{headset?.name ?? 'no free headset'}</Word>
        </p>
        {slot === 'who' ? (
          <PeoplePicker
            autoFocus
            clinic={clinic}
            selectedId={person?.id}
            onPick={(next) => {
              setPicked(next)
              setChanged(null)
              setSlot(null)
            }}
          />
        ) : slot === 'what' ? (
          <ActivityPicker
            clinic={clinic}
            selected={activity}
            onPick={(next) => {
              setChanged(next)
              setSlot(null)
            }}
          />
        ) : slot === 'where' ? (
          <HeadsetPicker
            headsets={clinic.headsets}
            selectedId={headset?.id}
            onPick={(id) => {
              setHeadsetId(id)
              setSlot(null)
            }}
          />
        ) : null}
        <Button
          variant='primary'
          className='h-20 w-full max-w-md self-start text-2xl md:text-2xl'
          disabled={!person || !activity || !headset}
          onClick={() => {
            if (!person || !activity || !headset) return
            setOpenId(clinic.start(person, activity, headset))
            setPicked(null)
            setChanged(null)
            setHeadsetId(null)
            setSlot(null)
          }}
        >
          <Play className='size-7 fill-current' /> Start
        </Button>
      </div>
    </div>
  )
}

export default Sentence
