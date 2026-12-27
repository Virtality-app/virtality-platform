'use client'
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { watchFailedSaves } from '@/lib/failed-save-toast'

/** Shows a toast when a save fails and nothing else reports it. */
const FailedSaveToaster = () => {
  const queryClient = useQueryClient()
  useEffect(() => watchFailedSaves(queryClient), [queryClient])
  return null
}

export default FailedSaveToaster
