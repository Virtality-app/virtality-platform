import type { LegalDocument } from '@/lib/legal-documents'
import { ExternalLink } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

/** Pixel size of every rendered page image (US Letter). */
const PAGE_WIDTH = 1224
const PAGE_HEIGHT = 1584

const LegalPdfViewer = ({ title, pdfPath, pageImages }: LegalDocument) => {
  return (
    <section className='container mx-auto px-4 py-10 md:px-8 md:py-14'>
      <div className='mx-auto max-w-5xl space-y-6'>
        <div className='space-y-3 text-center'>
          <h1 className='text-4xl font-bold text-gray-900 md:text-5xl'>
            {title}
          </h1>
          <p className='text-gray-600'>
            Review the document below. If your browser cannot display the PDF,
            open the original file instead.
          </p>
          <Link
            href={pdfPath}
            className='text-vital-blue-700 inline-flex items-center gap-2 text-sm font-medium hover:text-[#077a89]'
          >
            <ExternalLink className='size-4' aria-hidden='true' />
            Open {title} (PDF)
          </Link>
        </div>
        <div
          aria-label={title}
          className='border-vital-blue-700/20 h-[min(80vh,1100px)] overflow-y-auto rounded-lg border bg-gray-100 p-4 shadow-sm'
        >
          <div className='mx-auto flex max-w-4xl flex-col gap-4'>
            {pageImages.map((pageImage, index) => (
              <Image
                key={pageImage}
                src={pageImage}
                alt={`${title} page ${index + 1}`}
                width={PAGE_WIDTH}
                height={PAGE_HEIGHT}
                sizes='(min-width: 896px) 896px, 100vw'
                className='h-auto w-full rounded-sm bg-white shadow-sm'
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default LegalPdfViewer
