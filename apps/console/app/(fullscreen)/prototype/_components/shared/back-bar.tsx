// PROTOTYPE: throwaway. The one way out of a profile.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@virtality/ui/components/button'

const BackBar = ({ href }: { href: string }) => (
  <div className='bg-background sticky top-0 z-30 border-b px-4 py-2 sm:px-8'>
    <Button asChild variant='ghost' className='h-11 text-base'>
      <Link href={href}>
        <ArrowLeft /> Back to start a session
      </Link>
    </Button>
  </div>
)

export default BackBar
