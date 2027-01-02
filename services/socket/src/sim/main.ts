import { prisma } from '@virtality/db'
import { connectSimulatedHeadset } from './headset-connection'
import type { SimulatedHeadsetOptions } from './simulated-headset'
import {
  createHttpClaim,
  createPairingWatcher,
  PAIRING_POLL_MS,
} from './pairing-watcher'

/**
 * Simulated Headset: standalone `vr` peers for a normally-running socket
 * server.
 *
 * - `ROOM_CODE=<deviceId>`: join that already-paired device's room.
 * - No `ROOM_CODE`: pairing mode. Every pairing started from the console's
 *   Devices page is claimed by a new simulated headset, which then joins.
 */

const {
  ROOM_CODE,
  SOCKET_URL = 'http://localhost:8081',
  SERVER_URL = 'http://localhost:8080',
  SIM_IGNORE_VIDEO_STOP,
  SIM_VIDEO_DURATION_SEC,
  SIM_ROOM_SCAN,
  SIM_ROOM_NOT_USABLE,
  SIM_GAME_RUN_LIMIT,
  SIM_GAME_IDLE_UNLOAD_SEC,
  SIM_LIBRARY_REPORT,
  SIM_DROP_AFTER_SEC,
  SIM_DROP_FOR_SEC,
} = process.env

const ignoreVideoStop = SIM_IGNORE_VIDEO_STOP === '1'
const videoDurationSec = SIM_VIDEO_DURATION_SEC
  ? Number(SIM_VIDEO_DURATION_SEC)
  : undefined
if (videoDurationSec !== undefined && !(videoDurationSec > 0)) {
  throw new Error('SIM_VIDEO_DURATION_SEC must be a positive number of seconds')
}
function positiveNumber(name: string, value: string | undefined) {
  if (value === undefined) return undefined
  const parsed = Number(value)
  if (!(parsed > 0)) throw new Error(`${name} must be a positive number`)
  return parsed
}

const ROOM_SCANS = ['found', 'missing', 'noAccess', 'noAccessScanned'] as const
const roomScan = SIM_ROOM_SCAN as (typeof ROOM_SCANS)[number] | undefined
if (roomScan !== undefined && !ROOM_SCANS.includes(roomScan)) {
  throw new Error(`SIM_ROOM_SCAN must be one of ${ROOM_SCANS.join(', ')}`)
}
const gameIdleUnloadSec = positiveNumber(
  'SIM_GAME_IDLE_UNLOAD_SEC',
  SIM_GAME_IDLE_UNLOAD_SEC,
)

if (
  SIM_LIBRARY_REPORT !== undefined &&
  SIM_LIBRARY_REPORT !== 'afterDownload'
) {
  throw new Error('SIM_LIBRARY_REPORT must be afterDownload')
}

const headsetOptions: SimulatedHeadsetOptions = {
  ignoreVideoStop,
  videoDurationSec,
  roomScan,
  roomNotUsable: SIM_ROOM_NOT_USABLE === '1',
  gameRunLimit: positiveNumber('SIM_GAME_RUN_LIMIT', SIM_GAME_RUN_LIMIT),
  gameIdleUnloadMs:
    gameIdleUnloadSec === undefined ? undefined : gameIdleUnloadSec * 1000,
  libraryReportAfterDownload: SIM_LIBRARY_REPORT === 'afterDownload',
}

const dropAfterSec = positiveNumber('SIM_DROP_AFTER_SEC', SIM_DROP_AFTER_SEC)
const dropForSec = positiveNumber('SIM_DROP_FOR_SEC', SIM_DROP_FOR_SEC) ?? 10
const drop =
  dropAfterSec === undefined
    ? undefined
    : { afterMs: dropAfterSec * 1000, forMs: dropForSec * 1000 }

const headsets: { close(): void }[] = []
let pairingPoller: NodeJS.Timeout | undefined

function connect(roomCode: string) {
  headsets.push(
    connectSimulatedHeadset({
      socketUrl: SOCKET_URL,
      roomCode,
      headset: headsetOptions,
      drop,
    }),
  )
}

if (ROOM_CODE) {
  connect(ROOM_CODE)
} else {
  const watcher = createPairingWatcher({
    findPendingPairings: () =>
      prisma.devicePairingAttempt.findMany({
        where: { status: 'PENDING', expiresAt: { gt: new Date() } },
        select: { id: true, code: true },
      }),
    claim: createHttpClaim(SERVER_URL),
    onPaired: connect,
  })

  let polling = false
  pairingPoller = setInterval(() => {
    if (polling) return
    polling = true
    watcher
      .poll()
      .catch((error) => console.error('[sim] pairing poll failed:', error))
      .finally(() => {
        polling = false
      })
  }, PAIRING_POLL_MS)

  console.log(
    '[sim] waiting for pairing: add a device on the Devices page and press Pair',
  )
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    clearInterval(pairingPoller)
    for (const headset of headsets) headset.close()
    void prisma.$disconnect().finally(() => process.exit(0))
  })
}
