// PROTOTYPE: throwaway. In the prototype bar: be a new customer.
/* eslint-disable i18next/no-literal-string */
import { Sparkles } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@virtality/ui/components/dropdown-menu'
import type { Audience } from './types'

const VISITS: { audience: Audience; label: string }[] = [
  { audience: 'paid', label: 'New, just paid' },
  { audience: 'trial', label: 'New, on a trial' },
  { audience: 'upgraded', label: 'Paid after the trial' },
]

const FirstVisitMenu = ({ onPick }: { onPick: (a: Audience) => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger className='flex h-9 cursor-pointer items-center gap-2 rounded-full bg-white/15 px-3 text-sm outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white'>
      <Sparkles className='size-4' aria-hidden /> First visit
    </DropdownMenuTrigger>
    <DropdownMenuContent side='top' align='end' sideOffset={12}>
      {VISITS.map(({ audience, label }) => (
        <DropdownMenuItem
          key={audience}
          className='h-10 text-base'
          onSelect={() => onPick(audience)}
        >
          {label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
)

export default FirstVisitMenu
