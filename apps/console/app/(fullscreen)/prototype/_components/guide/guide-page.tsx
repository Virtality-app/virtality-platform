// PROTOTYPE: throwaway. Something to say, laid out exactly like the sentence:
// same place, same type, and its button where Start is. So it can turn into it.
import type { ReactNode } from 'react'
import GuideWords, { type Said } from './guide-words'

const GuidePage = ({
  said,
  children,
  note,
}: {
  said: Said[]
  children: ReactNode
  note?: string
}) => (
  <main className='bg-background flex min-h-svh flex-col pt-24 pb-16'>
    <div className='flex flex-1 flex-col p-6 md:p-10'>
      <div className='mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10'>
        <h1 className='text-4xl leading-[1.5] font-medium tracking-tight md:text-6xl md:leading-[1.4]'>
          <GuideWords said={said} />
        </h1>
        <div className='flex flex-col items-start gap-4'>
          <div className='flex w-full flex-wrap items-center gap-3'>
            {children}
          </div>
          {note ? (
            <p className='text-muted-foreground text-lg'>{note}</p>
          ) : null}
        </div>
      </div>
    </div>
  </main>
)

export default GuidePage
