// PROTOTYPE: throwaway.
import { UAParser } from 'ua-parser-js'

export const deviceName = (userAgent?: string | null) => {
  const { browser, os } = UAParser(userAgent ?? '')
  return (
    [browser.name, os.name].filter(Boolean).join(' on ') || 'Unknown device'
  )
}
