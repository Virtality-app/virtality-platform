'use client'

import ContentSkeleton from '@/components/shared/content-skeleton'
import ErrorState from '@/components/shared/error-state'
import { toQueryFailure } from '@/lib/query-failure'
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
  const reportQuery = useEffectivenessReport({
    from: filters.range.from,
    to: filters.range.to,
    ownerUserId: filters.ownerUserId,
  })
  const { data, isLoading } = reportQuery
  const failure = toQueryFailure(reportQuery)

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
        <ContentSkeleton variant='cards' />
      ) : failure || !data ? (
        <ErrorState
          title={EFFECTIVENESS_REPORT_COPY.loadError}
          error={failure?.error}
          onRetry={failure?.retry}
          isRetrying={failure?.isRetrying}
        />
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
