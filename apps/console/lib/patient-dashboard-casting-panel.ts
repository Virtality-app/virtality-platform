import i18next from '@/i18n/i18next'
import type { CastingStatus } from '@/hooks/use-casting-handshake'

export type CastingPlayerView = 'idle' | 'loading' | 'connected' | 'error'

export const CASTING_LOAD_TIMEOUT_MS = 30_000

export function getCastingPlayerView(status: CastingStatus): CastingPlayerView {
  switch (status) {
    case 'idle':
      return 'idle'
    case 'requesting':
    case 'negotiating':
      return 'loading'
    case 'connected':
      return 'connected'
    case 'error':
      return 'error'
  }
}

export function getCastingStatusLabel(status: CastingStatus): string {
  switch (status) {
    case 'idle':
      return i18next.t('casting.status.waiting')
    case 'requesting':
      return i18next.t('casting.status.requesting')
    case 'negotiating':
      return i18next.t('casting.status.negotiating')
    case 'connected':
      return i18next.t('casting.status.connected')
    case 'error':
      return i18next.t('casting.status.error')
  }
}

export function shouldShowVideoElement(view: CastingPlayerView): boolean {
  return view === 'loading' || view === 'connected'
}

export function shouldShowVideoControls(): boolean {
  return false
}

export function isCastingLoadWindow(view: CastingPlayerView): boolean {
  return view === 'loading'
}

export function shouldShowCastingTimeoutPrompt(
  view: CastingPlayerView,
  hasLoadTimedOut: boolean,
): boolean {
  return isCastingLoadWindow(view) && hasLoadTimedOut
}
