import { describe, expect, it } from 'vitest'
import {
  clearRemovedHomePick,
  homeLaunchHref,
  isHeadsetSelectable,
  isHomePickerReady,
  QUICK_START_PROGRAM_ID,
  pickFromLastActivity,
  reconcileHomePickerSelection,
  summarizeHomePicker,
} from './home-session-picker'

describe('summarizeHomePicker', () => {
  it('lists chosen names and prompts for the first open step', () => {
    expect(
      summarizeHomePicker(
        { patientId: 'p1', programId: 'rp1', gameId: null, deviceId: null },
        { patientId: 'Maria', programId: 'Shoulder A' },
      ),
    ).toEqual({
      chosen: ['Maria', 'Shoulder A'],
      missing: 'choose a headset to continue',
    })
  })

  it('prompts for the patient first when nothing is chosen', () => {
    expect(
      summarizeHomePicker(
        { patientId: null, programId: 'rp1', gameId: null, deviceId: 'd1' },
        { programId: 'Shoulder A', deviceId: 'Room A' },
      ),
    ).toEqual({ chosen: ['Shoulder A', 'Room A'], missing: 'choose a patient' })
  })

  it('has nothing missing once every step is chosen', () => {
    expect(
      summarizeHomePicker(
        { patientId: 'p1', programId: 'rp1', gameId: null, deviceId: 'd1' },
        { patientId: 'Maria', programId: 'Shoulder A', deviceId: 'Room A' },
      ).missing,
    ).toBeNull()
  })
})

describe('launch', () => {
  it('is not ready until all three are chosen', () => {
    expect(
      isHomePickerReady({
        patientId: 'p1',
        programId: 'rp1',
        gameId: null,
        deviceId: null,
      }),
    ).toBe(false)
    expect(
      homeLaunchHref({
        patientId: 'p1',
        programId: 'rp1',
        gameId: null,
        deviceId: null,
      }),
    ).toBeNull()
  })

  it('opens the patient dashboard armed to launch, via Quick Start when picked', () => {
    expect(
      homeLaunchHref({
        patientId: 'p1',
        programId: 'rp1',
        gameId: null,
        deviceId: 'd1',
      }),
    ).toBe('/patients/p1/patient-dashboard?launch=1')
    expect(
      homeLaunchHref({
        patientId: 'p1',
        programId: QUICK_START_PROGRAM_ID,
        gameId: null,
        deviceId: 'd1',
      }),
    ).toBe('/patients/p1/patient-dashboard?launch=1&quickstart=1')
  })
})

describe('isHeadsetSelectable', () => {
  it('allows online and still-checking headsets only', () => {
    expect(isHeadsetSelectable('online')).toBe(true)
    expect(isHeadsetSelectable('loading')).toBe(true)
    expect(isHeadsetSelectable('offline')).toBe(false)
    expect(isHeadsetSelectable('unpaired')).toBe(false)
  })
})

describe('reconcileHomePickerSelection', () => {
  it('drops a program or headset that no longer exists but keeps Quick Start', () => {
    expect(
      reconcileHomePickerSelection(
        { patientId: 'p1', programId: 'gone', gameId: null, deviceId: 'gone' },
        { programIds: ['rp1'], deviceIds: ['d1'] },
      ),
    ).toEqual({
      patientId: 'p1',
      programId: null,
      gameId: null,
      deviceId: null,
    })

    expect(
      reconcileHomePickerSelection(
        {
          patientId: 'p1',
          programId: QUICK_START_PROGRAM_ID,
          gameId: null,
          deviceId: 'd1',
        },
        { programIds: [], deviceIds: ['d1'] },
      ),
    ).toEqual({
      patientId: 'p1',
      programId: QUICK_START_PROGRAM_ID,
      gameId: null,
      deviceId: 'd1',
    })
  })
})

describe('clearRemovedHomePick', () => {
  const picked = {
    patientId: 'p1',
    programId: 'rp1',
    gameId: null,
    deviceId: 'd1',
  }

  it('clears the patient pick when that patient was removed', () => {
    expect(clearRemovedHomePick(picked, 'patientId', 'p1')).toEqual({
      ...picked,
      patientId: null,
    })
  })

  it('clears the program pick when that program was removed', () => {
    expect(clearRemovedHomePick(picked, 'programId', 'rp1')).toEqual({
      ...picked,
      programId: null,
    })
  })

  it('keeps the selection when something else was removed', () => {
    expect(clearRemovedHomePick(picked, 'patientId', 'p2')).toBe(picked)
  })
})

describe('games', () => {
  const game = {
    patientId: 'p1',
    programId: null,
    gameId: 'g1',
    deviceId: 'd1',
  }

  it('is ready with a game instead of a program', () => {
    expect(isHomePickerReady(game)).toBe(true)
    expect(isHomePickerReady({ ...game, programId: null, gameId: null })).toBe(
      false,
    )
  })

  it('opens the patient dashboard armed to load the game', () => {
    expect(homeLaunchHref(game)).toBe(
      '/patients/p1/patient-dashboard?launch=1&mode=games&game=g1',
    )
  })

  it('names the game in the summary, and asks for a program or game when none', () => {
    expect(
      summarizeHomePicker(game, {
        patientId: 'Maria',
        gameId: 'Plank Catcher',
      }),
    ).toEqual({
      chosen: ['Maria', 'Plank Catcher'],
      missing: 'choose a headset to continue',
    })
    expect(
      summarizeHomePicker({ ...game, gameId: null }, { patientId: 'Maria' })
        .missing,
    ).toBe('choose a program or game')
  })

  it('keeps a game only while it is published', () => {
    const available = { programIds: [], deviceIds: ['d1'] }
    expect(
      reconcileHomePickerSelection(game, { ...available, gameIds: ['g1'] }),
    ).toEqual(game)
    expect(
      reconcileHomePickerSelection(game, { ...available, gameIds: ['g2'] })
        .gameId,
    ).toBeNull()
    // The list is still loading: do not drop the pick yet.
    expect(reconcileHomePickerSelection(game, available).gameId).toBe('g1')
  })

  it('clears the game pick when that game was removed', () => {
    expect(clearRemovedHomePick(game, 'gameId', 'g1').gameId).toBeNull()
  })
})

describe('pickFromLastActivity', () => {
  const available = { programIds: ['rp1', 'rp2'], gameIds: ['g1'] }

  it('prefers a Last Activity game that is still published', () => {
    expect(
      pickFromLastActivity({ kind: 'GAME', id: 'g1' }, 'rp1', available),
    ).toEqual({ programId: null, gameId: 'g1' })
  })

  it('prefers a Last Activity program over the Last Used Program', () => {
    expect(
      pickFromLastActivity({ kind: 'PROGRAM', id: 'rp2' }, 'rp1', available),
    ).toEqual({ programId: 'rp2', gameId: null })
  })

  it('falls back to the Last Used Program when the game was unpublished', () => {
    expect(
      pickFromLastActivity({ kind: 'GAME', id: 'gone' }, 'rp1', available),
    ).toEqual({ programId: 'rp1', gameId: null })
  })

  it('falls back to the Last Used Program when there is no Last Activity', () => {
    expect(pickFromLastActivity(null, 'rp1', available)).toEqual({
      programId: 'rp1',
      gameId: null,
    })
    expect(pickFromLastActivity(null, undefined, available)).toEqual({
      programId: null,
      gameId: null,
    })
  })

  it('waits while the game list loads, rather than trusting a game', () => {
    expect(
      pickFromLastActivity({ kind: 'GAME', id: 'g9' }, 'rp1', {
        programIds: ['rp1'],
      }),
    ).toBeNull()
  })

  it('falls back to the Last Used Program when the game list failed', () => {
    expect(
      pickFromLastActivity({ kind: 'GAME', id: 'g1' }, 'rp1', {
        programIds: ['rp1'],
        gameIds: [],
      }),
    ).toEqual({ programId: 'rp1', gameId: null })
  })
})
