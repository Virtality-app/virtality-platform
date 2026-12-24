// PROTOTYPE: throwaway. A full screen with the crystal, one line and one thing
// to do. Opens and closes the guide.
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { CheckoutSuccessAtmosphere } from '@/app/(fullscreen)/billing/success/_components/checkout-success-atmosphere'
import { TrialWelcomeConfettiLazy } from '@/app/(fullscreen)/welcome/trial/_components/trial-welcome-confetti-lazy'

const GuideScene = ({
  title,
  confetti,
  children,
  actions,
}: {
  title: ReactNode
  confetti?: boolean
  children: ReactNode
  actions: ReactNode
}) => (
  <motion.main
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.4 }}
    className='relative isolate flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden px-6 pt-6 pb-24 text-center'
  >
    <CheckoutSuccessAtmosphere intent='subscribe' />
    {confetti ? <TrialWelcomeConfettiLazy /> : null}
    <div data-tour='guide-stage' className='h-[min(46svh,28rem)] w-full' />
    <div className='flex flex-col items-center gap-4'>
      <h1 className='text-4xl font-semibold tracking-tight text-balance md:text-6xl'>
        {title}
      </h1>
      <p className='text-muted-foreground max-w-[52ch] text-lg text-pretty md:text-xl'>
        {children}
      </p>
    </div>
    <div className='flex flex-wrap items-center justify-center gap-3'>
      {actions}
    </div>
  </motion.main>
)

export default GuideScene
