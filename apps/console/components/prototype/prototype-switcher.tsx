'use client'
/* eslint-disable i18next/no-literal-string -- PROTOTYPE, English only */

// PROTOTYPE — throwaway. Floating bar that cycles `?variant=` on the current route.

import { useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type PrototypeVariant = { key: string; name: string }

const PrototypeSwitcher = ({
  variants,
  current,
}: {
  variants: PrototypeVariant[]
  current: string
}) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const index = Math.max(
    0,
    variants.findIndex((variant) => variant.key === current),
  )

  const go = (step: number) => {
    const next = variants[(index + step + variants.length) % variants.length]
    if (!next) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('variant', next.key)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target?.closest('input, textarea, [contenteditable="true"]') ||
        (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
      )
        return
      go(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (process.env.NODE_ENV === 'production') return null
  const variant = variants[index]

  return (
    <div className='fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-fuchsia-700 px-2 py-1.5 text-sm text-white shadow-lg'>
      <button
        type='button'
        aria-label='Previous variant'
        onClick={() => go(-1)}
        className='rounded-full p-1 hover:bg-white/15'
      >
        <ChevronLeft className='size-4' />
      </button>
      <span className='px-2 font-medium tabular-nums'>
        PROTOTYPE · {variant?.key} ({variant?.name}) · {index + 1}/
        {variants.length}
      </span>
      <button
        type='button'
        aria-label='Next variant'
        onClick={() => go(1)}
        className='rounded-full p-1 hover:bg-white/15'
      >
        <ChevronRight className='size-4' />
      </button>
    </div>
  )
}

export default PrototypeSwitcher
