// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
// Prototype controls. Never part of the design being judged.
import { RectangleGoggles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Clinic } from './use-clinic'

const PrototypeBar = ({ taps, clinic }: { taps: number; clinic: Clinic }) => {
  return (
    <div
      data-testid='prototype-bar'
      className='fixed bottom-3 left-1/2 z-50 flex max-w-[96vw] -translate-x-1/2 items-center gap-3 rounded-full bg-zinc-900 px-3 py-2 text-sm whitespace-nowrap text-white shadow-lg dark:border dark:border-zinc-700'
    >
      <span className='rounded-full bg-white/15 px-2 py-0.5 text-xs tabular-nums'>
        {taps} {taps === 1 ? 'tap' : 'taps'}
      </span>
      <span className='flex items-center gap-1 border-l border-white/20 pl-3'>
        <RectangleGoggles className='size-4' aria-hidden />
        {clinic.headsets.map((headset, index) => (
          <button
            key={headset.id}
            type='button'
            aria-pressed={headset.online}
            title={`Pretend ${headset.name} is ${headset.online ? 'off' : 'on'}`}
            onClick={() => clinic.toggleHeadset(headset.id)}
            className={cn(
              'h-7 rounded-full px-2 text-xs',
              headset.online ? 'bg-green-700' : 'bg-white/15',
            )}
          >
            {index + 1} {headset.online ? 'on' : 'off'}
          </button>
        ))}
      </span>
    </div>
  )
}

export default PrototypeBar
