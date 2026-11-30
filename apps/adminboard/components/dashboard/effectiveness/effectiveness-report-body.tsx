import { EffectivenessComparisonChart } from '@/components/dashboard/effectiveness-comparison-chart'
import { EffectivenessProgressQualityChart } from '@/components/dashboard/effectiveness-progress-quality-chart'
import { EffectivenessTherapyIntensityChart } from '@/components/dashboard/effectiveness-therapy-intensity-chart'
import {
  EFFECTIVENESS_REPORT_COPY,
  buildAdoptionPeriodSummary,
  buildProgressQualitySummary,
  buildTherapyVolumeSummary,
} from '@/lib/effectiveness-report-copy'
import { format } from 'date-fns'
import { EffectivenessKpiGrid } from './effectiveness-kpi-grid'
import type { EffectivenessReportData } from './effectiveness-filters'

type EffectivenessReportBodyProps = {
  data: EffectivenessReportData
  range: { from: Date; to: Date }
  /** Set when one owner is selected; the comparison chart shows only for all owners. */
  selectedOwnerLabel: string | null
}

/** Summaries, KPI cards, trend charts and the disclaimer. */
export function EffectivenessReportBody({
  data,
  range,
  selectedOwnerLabel,
}: EffectivenessReportBodyProps) {
  const { summary, progressQuality, therapyIntensity } = data
  const rangeLabel = `${format(range.from, 'dd MMM yyyy')} and ${format(range.to, 'dd MMM yyyy')}`

  const adoptionSummary = buildAdoptionPeriodSummary({
    hasSessionActivity: data.hasSessionActivity,
    activePatients: summary.activePatients,
    totalPatients: summary.totalPatients,
    rangeLabel,
  })

  const progressSummary = buildProgressQualitySummary({
    sessionsWithProgressData: progressQuality.sessionsWithProgressData,
    sessionsMissingProgressData: progressQuality.sessionsMissingProgressData,
    averageProgressQualityPercent:
      progressQuality.averageProgressQualityPercent,
    progressQualityDeltaPercent: progressQuality.progressQualityDeltaPercent,
  })

  const therapySummary = buildTherapyVolumeSummary({
    sessionsWithDoseData: therapyIntensity.sessionsWithDoseData,
    sessionsMissingDoseData: therapyIntensity.sessionsMissingDoseData,
    totalTherapyDose: therapyIntensity.totalTherapyDose,
    averageTherapyDosePerSession: therapyIntensity.averageTherapyDosePerSession,
    averageSessionDurationMinutes:
      therapyIntensity.averageSessionDurationMinutes,
  })

  const comparisonRows = data.byUser.filter(
    (row) => row.activePatients > 0 || row.completedSessions > 0,
  )

  return (
    <div className='flex flex-col gap-8'>
      <div className='flex flex-col gap-4'>
        <p className='text-muted-foreground text-sm'>
          {selectedOwnerLabel
            ? `Showing metrics for ${selectedOwnerLabel}. `
            : null}
          {adoptionSummary}
        </p>
        <p className='text-muted-foreground text-sm'>{progressSummary}</p>
        <p className='text-muted-foreground text-sm'>{therapySummary}</p>
      </div>

      <EffectivenessKpiGrid data={data} />

      <EffectivenessProgressQualityChart data={progressQuality.trend} />

      <EffectivenessTherapyIntensityChart data={therapyIntensity.trend} />

      {selectedOwnerLabel ? null : (
        <EffectivenessComparisonChart data={comparisonRows} />
      )}

      <p className='text-muted-foreground text-xs leading-relaxed'>
        {EFFECTIVENESS_REPORT_COPY.disclaimer}
      </p>
    </div>
  )
}
