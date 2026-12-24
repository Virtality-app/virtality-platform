// PROTOTYPE: throwaway. The thank-you and the welcome, now the way in.
import { Button } from '@virtality/ui/components/button'
import GuideScene from './guide-scene'
import type { Audience } from './types'

const WORDS: Record<Audience, { title: string; text: string }> = {
  paid: {
    title: 'Thank you',
    text: 'Virtality is yours now. Let’s run your first session together. It takes about a minute.',
  },
  trial: {
    title: 'Welcome',
    text: 'Everything is unlocked for your trial. Let’s run your first session together. It takes about a minute.',
  },
  upgraded: {
    title: 'Thank you',
    text: 'You already know your way around. Your patients and programs are just as you left them.',
  },
  again: {
    title: 'Let’s go again',
    text: 'One practice session, start to finish. Nothing you do here is saved.',
  },
}

const GuideHello = ({
  audience,
  name,
  onStart,
  onClose,
}: {
  audience: Audience
  name?: string
  onStart: () => void
  onClose: () => void
}) => {
  const { title, text } = WORDS[audience]
  const onlyThanks = audience === 'upgraded'

  return (
    <GuideScene
      confetti={audience === 'trial'}
      title={
        <>
          {title}
          {name ? (
            <>
              , <span className='ph-sensitive'>{name}</span>
            </>
          ) : null}
        </>
      }
      actions={
        <>
          <Button
            autoFocus
            variant='primary'
            className='h-16 px-12 text-xl md:text-xl'
            onClick={onlyThanks ? onClose : onStart}
          >
            {onlyThanks ? 'Continue' : 'Show me'}
          </Button>
          {onlyThanks ? null : (
            <Button
              variant='ghost'
              className='h-16 px-6 text-base'
              onClick={onClose}
            >
              Skip
            </Button>
          )}
        </>
      }
    >
      {text}
    </GuideScene>
  )
}

export default GuideHello
