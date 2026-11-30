import { useState } from 'react'
import {
  ALL_OWNERS_VALUE,
  getDefaultRange,
  ownerFilterFromSelectValue,
} from './effectiveness-filters'

/** The applied date range and owner filter for the report. */
export function useEffectivenessFilters() {
  const [defaultRange] = useState(getDefaultRange)
  const [range, setRange] = useState<{ from: Date; to: Date }>(defaultRange)
  const [selectedOwner, setSelectedOwner] = useState(ALL_OWNERS_VALUE)

  return {
    range,
    setRange,
    selectedOwner,
    setSelectedOwner,
    ownerUserId: ownerFilterFromSelectValue(selectedOwner),
    isAllOwners: selectedOwner === ALL_OWNERS_VALUE,
  }
}
