'use client'

import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
import PageHeader from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { AddPartnerLogoDialog } from '@/components/partner-logos/add-partner-logo-dialog'
import { EditPartnerLogoDialog } from '@/components/partner-logos/edit-partner-logo-dialog'
import { PartnerLogoCategoryList } from '@/components/partner-logos/partner-logo-category-list'
import {
  groupPartnerLogosByCategory,
  PARTNER_LOGO_CATEGORIES,
  PARTNER_LOGO_CATEGORY_DESCRIPTIONS,
  PARTNER_LOGO_CATEGORY_LABELS,
} from '@/lib/partner-logos'
import { usePartnerLogos } from '@virtality/react-query'
import type { PartnerLogoListItem } from '@virtality/shared/types'
import { PlusSquare } from 'lucide-react'
import { useState } from 'react'

const PartnerLogosDashboard = () => {
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [editingLogo, setEditingLogo] = useState<PartnerLogoListItem | null>(
    null,
  )
  const partnerLogosQuery = usePartnerLogos()
  const { data: partnerLogos = [], isPending } = partnerLogosQuery
  const failure = toQueryFailure(partnerLogosQuery)
  const logosByCategory = groupPartnerLogosByCategory(partnerLogos)

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Partner logos'
        description='Logos in the website Supported by section. Strategic and clinical logos publish as soon as you save.'
        actions={
          <Button
            variant='primary'
            className='flex items-center'
            onClick={() => setAddDialogOpen(true)}
          >
            <PlusSquare />
            Add partner logo
          </Button>
        }
      />

      {failure ? (
        <ErrorState
          title="Couldn't load partner logos."
          error={failure.error}
          onRetry={failure.retry}
          isRetrying={failure.isRetrying}
        />
      ) : (
        <div className='grid gap-6 xl:grid-cols-2'>
          {PARTNER_LOGO_CATEGORIES.map((category) => (
            <PartnerLogoCategoryList
              key={category}
              title={PARTNER_LOGO_CATEGORY_LABELS[category]}
              description={PARTNER_LOGO_CATEGORY_DESCRIPTIONS[category]}
              logos={logosByCategory[category]}
              isLoading={isPending}
              onEdit={setEditingLogo}
            />
          ))}
        </div>
      )}

      <AddPartnerLogoDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
      />

      <EditPartnerLogoDialog
        logo={editingLogo}
        onClose={() => setEditingLogo(null)}
      />
    </div>
  )
}

export default PartnerLogosDashboard
