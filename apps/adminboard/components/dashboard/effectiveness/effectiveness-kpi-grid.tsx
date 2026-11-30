import { EffectivenessMetricCard } from '@/components/dashboard/effectiveness-metric-card'
import { EFFECTIVENESS_REPORT_COPY } from '@/lib/effectiveness-report-copy'
import {
  formatAverage,
  formatCount,
  formatDurationMinutes,
  formatPercent,
  formatProgressDelta,
  formatProgressQuality,
  formatTherapyDose,
} from '@/lib/effectiveness-report-formatters'
import type { EffectivenessReportData } from './effectiveness-filters'

type EffectivenessKpiGridProps = {
  data: EffectivenessReportData
}

/** The report's headline numbers, one card each. */
export function EffectivenessKpiGrid({ data }: EffectivenessKpiGridProps) {
  const { summary, progressQuality, therapyIntensity } = data
  const { kpi } = EFFECTIVENESS_REPORT_COPY

  return (
    <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'>
      <EffectivenessMetricCard
        title={kpi.activePatients.title}
        value={formatCount(summary.activePatients)}
        description={kpi.activePatients.description}
        tone='blue'
      />
      <EffectivenessMetricCard
        title={kpi.patientActivationRate.title}
        value={formatPercent(summary.patientActivationRatePercent)}
        description={kpi.patientActivationRate.description}
        tone='violet'
      />
      <EffectivenessMetricCard
        title={kpi.completedSessions.title}
        value={formatCount(summary.completedSessions)}
        description={kpi.completedSessions.description}
        tone='teal'
      />
      <EffectivenessMetricCard
        title={kpi.averageSessionsPerActivePatient.title}
        value={formatAverage(summary.averageSessionsPerActivePatient)}
        description={kpi.averageSessionsPerActivePatient.description}
        tone='amber'
      />
      <EffectivenessMetricCard
        title={kpi.progressQuality.title}
        value={formatProgressQuality(
          progressQuality.averageProgressQualityPercent,
        )}
        description={kpi.progressQuality.description}
        tone='slate'
      />
      <EffectivenessMetricCard
        title={kpi.progressQualityDelta.title}
        value={formatProgressDelta(progressQuality.progressQualityDeltaPercent)}
        description={kpi.progressQualityDelta.description}
        tone='slate'
      />
      <EffectivenessMetricCard
        title={kpi.totalTherapyVolume.title}
        value={formatTherapyDose(therapyIntensity.totalTherapyDose)}
        description={kpi.totalTherapyVolume.description}
        tone='amber'
      />
      <EffectivenessMetricCard
        title={kpi.averageTherapyVolume.title}
        value={formatTherapyDose(therapyIntensity.averageTherapyDosePerSession)}
        description={kpi.averageTherapyVolume.description}
        tone='teal'
      />
      <EffectivenessMetricCard
        title={kpi.averageSessionDuration.title}
        value={formatDurationMinutes(
          therapyIntensity.averageSessionDurationMinutes,
        )}
        description={kpi.averageSessionDuration.description}
        tone='violet'
      />
    </div>
  )
}
