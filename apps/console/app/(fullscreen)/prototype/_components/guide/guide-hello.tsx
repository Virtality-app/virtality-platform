// PROTOTYPE: throwaway. The thank-you and the welcome, now the way in.
/* eslint-disable i18next/no-literal-string */
import { Button } from '@virtality/ui/components/button'
import GuidePage from './guide-page'
import type { Audience } from './types'

const WORDS: Record<Audience, { hello: string; then: string }> = {
  paid: {
    hello: 'Thank you,',
    then: 'Let’s run your first session.',
  },
  trial: {
    hello: 'Welcome,',
    then: 'Let’s run your first session.',
  },
  upgraded: {
    hello: 'Thank you,',
    then: 'Everything is just as you left it.',
  },
  again: {
    hello: 'Once more,',
    then: 'Let’s run a session.',
  },
}

const NOTE: Record<Audience, string | undefined> = {
  paid: 'It’s practice. It takes about a minute and nothing is saved.',
  trial:
    'Your trial has everything unlocked. This one is practice, and nothing is saved.',
  upgraded: undefined,
  again: 'It’s practice, so nothing is saved.',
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
  const { hello, then } = WORDS[audience]
  const onlyThanks = audience === 'upgraded'

  return (
    <GuidePage
      note={NOTE[audience]}
      said={[
        { text: hello },
        { text: `${name ?? 'and hello'}.`, mark: true, sensitive: true },
        { text: then },
      ]}
    >
      <Button
        autoFocus
        variant='primary'
        className='h-20 w-full max-w-md text-2xl md:text-2xl'
        onClick={onlyThanks ? onClose : onStart}
      >
        {onlyThanks ? 'Continue' : 'Show me'}
      </Button>
      {onlyThanks ? null : (
        <Button
          variant='ghost'
          className='h-20 px-8 text-lg md:text-lg'
          onClick={onClose}
        >
          Skip
        </Button>
      )}
    </GuidePage>
  )
}

export default GuideHello
