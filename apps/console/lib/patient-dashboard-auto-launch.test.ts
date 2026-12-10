import { describe, expect, it } from 'vitest'
import {
  autoLaunchClockRunning,
  buildLaunchHref,
  parseLaunchIntent,
  resolveAutoLaunchGaveUpMessage,
  resolveAutoLaunchStep,
  resolveGameAutoLaunchStep,
  type AutoLaunchGate,
  type GameAutoLaunchGate,
} from './patient-dashboard-auto-launch'

const ready: AutoLaunchGate = {
  selectedMode: 'main',
  inQuickStart: false,
  exerciseCount: 4,
  treatmentLaunchReady: true,
  missingSettings: false,
  programState: 'ready',
}

describe('launch intent in the URL', () => {
  it('round-trips through the href', () => {
    const href = buildLaunchHref('p1', { launch: true, quickStart: true })
    expect(href).toBe('/patients/p1/patient-dashboard?launch=1&quickstart=1')
    expect(parseLaunchIntent(new URL(href, 'http://x').searchParams)).toEqual({
      launch: true,
      quickStart: true,
      gameId: null,
      gamesMode: false,
    })
  })

  it('omits the query when nothing is intended', () => {
    expect(buildLaunchHref('p1', { launch: false, quickStart: false })).toBe(
      '/patients/p1/patient-dashboard',
    )
    expect(parseLaunchIntent(new URLSearchParams())).toEqual({
      launch: false,
      quickStart: false,
      gameId: null,
      gamesMode: false,
    })
  })

  it('round-trips a Games launch as launch=1&mode=games&game=<id>', () => {
    const href = buildLaunchHref('p1', {
      launch: true,
      quickStart: false,
      gameId: 'g1',
    })
    expect(href).toBe(
      '/patients/p1/patient-dashboard?launch=1&mode=games&game=g1',
    )
    expect(parseLaunchIntent(new URL(href, 'http://x').searchParams)).toEqual({
      launch: true,
      quickStart: false,
      gameId: 'g1',
      gamesMode: true,
    })
  })

  it('reads a game id only with launch=1 and mode=games', () => {
    expect(
      parseLaunchIntent(new URLSearchParams('mode=games&game=g1')).gameId,
    ).toBeNull()
    expect(
      parseLaunchIntent(new URLSearchParams('launch=1&game=g1')).gameId,
    ).toBeNull()
  })
})

describe('resolveAutoLaunchStep', () => {
  it('launches only when every manual-Start precondition holds', () => {
    expect(resolveAutoLaunchStep(ready)).toBe('launch')
  })

  it.each<[string, Partial<AutoLaunchGate>]>([
    ['the headset is not ready', { treatmentLaunchReady: false }],
    ['Quick Start is still open', { inQuickStart: true }],
    ['no exercises are selected yet', { exerciseCount: 0 }],
    ['avatar or map is missing', { missingSettings: true }],
    ['the dashboard is not in Exercise Mode', { selectedMode: 'immersive' }],
  ])('waits while %s', (_, patch) => {
    expect(resolveAutoLaunchStep({ ...ready, ...patch })).toBe('wait')
  })

  it('aborts once the clinician has started something themselves', () => {
    expect(resolveAutoLaunchStep({ ...ready, programState: 'launching' })).toBe(
      'abort',
    )
    expect(resolveAutoLaunchStep({ ...ready, programState: 'started' })).toBe(
      'abort',
    )
  })
})

describe('giving up', () => {
  it('pauses the clock while Quick Start is open', () => {
    expect(autoLaunchClockRunning({ inQuickStart: true })).toBe(false)
    expect(autoLaunchClockRunning({ inQuickStart: false })).toBe(true)
  })

  it('explains the first blocker, preferring the manual-Start error for readiness', () => {
    expect(
      resolveAutoLaunchGaveUpMessage({ ...ready, exerciseCount: 0 }, null),
    ).toBe('Auto-launch cancelled: no program selected.')
    expect(
      resolveAutoLaunchGaveUpMessage({ ...ready, missingSettings: true }, null),
    ).toBe('Auto-launch cancelled: select an avatar and map in Scene Settings.')
    expect(
      resolveAutoLaunchGaveUpMessage(
        { ...ready, treatmentLaunchReady: false },
        'Waiting for the VR headset to connect.',
      ),
    ).toBe('Waiting for the VR headset to connect.')
    expect(
      resolveAutoLaunchGaveUpMessage(
        { ...ready, treatmentLaunchReady: false },
        null,
      ),
    ).toBe('Auto-launch cancelled: the headset did not become ready in time.')
  })
})

describe('resolveGameAutoLaunchStep', () => {
  const gate: GameAutoLaunchGate = {
    selectedMode: 'game',
    programState: 'ready',
    gamesLoaded: true,
    gameExists: true,
    gameSelected: true,
    gameIdle: true,
    launchReady: true,
  }

  it('launches the first moment Load would be enabled', () => {
    expect(resolveGameAutoLaunchStep(gate)).toBe('launch')
  })

  it.each([
    { selectedMode: 'main' },
    { gamesLoaded: false },
    { gameSelected: false },
    { launchReady: false },
  ] as Partial<GameAutoLaunchGate>[])('waits while %o', (patch) => {
    expect(resolveGameAutoLaunchStep({ ...gate, ...patch })).toBe('wait')
  })

  it('stands down when something already runs', () => {
    expect(resolveGameAutoLaunchStep({ ...gate, gameIdle: false })).toBe(
      'abort',
    )
    expect(
      resolveGameAutoLaunchStep({ ...gate, programState: 'started' }),
    ).toBe('abort')
  })

  it('reports a game that is not published', () => {
    expect(resolveGameAutoLaunchStep({ ...gate, gameExists: false })).toBe(
      'unavailable',
    )
  })
})
