'use client'

import PageHeader from '@/components/layout/page-header'
import { EFFECTIVENESS_REPORT_COPY } from '@/lib/effectiveness-report-copy'
import { useEffectivenessReport } from '@virtality/react-query'
import { ownerSelectValue } from './effectiveness-filters'
import { EffectivenessReportBody } from './effectiveness-report-body'
import { EffectivenessReportFilters } from './effectiveness-report-filters'
import { useEffectivenessFilters } from './use-effectiveness-filters'

/** The Adoption & Engagement report: header with filters, then the report. */
export function EffectivenessReport() {
  const filters = useEffectivenessFilters()
  const { data, isLoading, isError } = useEffectivenessReport({
    from: filters.range.from,
    to: filters.range.to,
    ownerUserId: filters.ownerUserId,
  })

  const selectedOwnerLabel = filters.isAllOwners
    ? null
    : (data?.ownerOptions.find(
        (option) => ownerSelectValue(option.userId) === filters.selectedOwner,
      )?.userLabel ?? 'Selected owner')

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/' }]}
        title={EFFECTIVENESS_REPORT_COPY.pageTitle}
        description={EFFECTIVENESS_REPORT_COPY.pageSubtitle}
        actions={
          <EffectivenessReportFilters
            ownerOptions={data?.ownerOptions ?? []}
            selectedOwner={filters.selectedOwner}
            onOwnerChange={filters.setSelectedOwner}
            range={filters.range}
            onRangeChange={filters.setRange}
          />
        }
      />
      {isLoading ? (
        <p className='text-muted-foreground text-sm'>Loading report…</p>
      ) : isError || !data ? (
        <p className='text-destructive text-sm'>
          {EFFECTIVENESS_REPORT_COPY.loadError}
        </p>
      ) : (
        <EffectivenessReportBody
          data={data}
          range={filters.range}
          selectedOwnerLabel={selectedOwnerLabel}
        />
      )}
    </div>
  )
}
