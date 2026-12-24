// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import { Ellipsis } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@virtality/ui/components/dropdown-menu'
import { cn } from '@/lib/utils'
import { REST } from './rest-links'

/** What the sidebar held and nobody needs in order to start a session. */
const MoreMenu = ({ className }: { className?: string }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant='ghost'
        className={cn('size-11 rounded-full', className)}
        aria-label='Everything else'
      >
        <Ellipsis className='size-5' />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align='end' className='min-w-56'>
      {REST.map(({ label, href }) => (
        <DropdownMenuItem key={href} asChild className='h-10 text-base'>
          <a href={href} target='_blank' rel='noreferrer'>
            {label}
          </a>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
)

export default MoreMenu
