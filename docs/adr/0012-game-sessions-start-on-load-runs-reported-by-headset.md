# Game Sessions: the session opens on load, the headset reports each run, the catalog lives in Adminboard

**Status:** accepted.

The VR team is building scored **Games** (the first is **Plank Object Catcher**) that run outside an exercise program. The console needs clinical history and product analytics for them. A game loops on the headset without the physio: the patient starts a run by taking position, and the game's clock ends it. So the console cannot drive runs the way it drives sets and reps.

## Decision

1. **A Game Session is its own patient session** (`PatientSessionKind.GAME`), like an Immersive Session, never part of an exercise program session. The console saves it with no dialog. It has no NPRS, notes or exercises, and it doesn't count towards the `sessionNumber` sent to the headset.
2. **The session opens when the headset confirms the game has loaded** (`onGameLoadAck`), not at the first run. Room setup and the tutorial count as session time, because the headset is in use. A session in which the patient never takes position is still kept.
3. **The physio loads and unloads; only the headset starts and ends runs.** Unload (`onGameEnd` → `onGameEndAck`) ends the session `STOPPED`. Losing the headset ends it `INTERRUPTED`. The physio has no "end this run" control.
4. **The headset reports each run's results**, including **Plank Time**. The platform can't see the plank, and the run clock keeps going when the patient gets up, so run length is not hold time. If the physio unloads during a run, the headset first reports that run, which is kept as **cut short**. Best-of figures count only runs that the clock ended.
5. **The wire reuses the existing game event family**, and `GAME_RELAY` is registered in the relay. The wire calls a run a "round" (`onRoundStart`, `onRoundEnd`), while the domain says **Game Run**. Payloads follow ADR 0003 (JSON strings). `onGameStart` and `onHit` aren't used by this game.

   | Direction         | Event           | Payload                                                                                                        |
   | ----------------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
   | console → headset | `onGameLoad`    | `{ game, language }` (`game` is the **Game ID**)                                                               |
   | headset → console | `onGameLoadAck` | (none). The session opens                                                                                      |
   | headset → console | `onRoundStart`  | `{ runNumber }`                                                                                                |
   | headset → console | `onRoundEnd`    | `{ runNumber, score, level, bestCombo, cubesPlaced, bombsDefused, bombsExploded, runSec, plankSec, cutShort }` |
   | console → headset | `onGameEnd`     | (none). Unload                                                                                                 |
   | headset → console | `onGameEndAck`  | (none). The session closes `STOPPED`, after any cut-short `onRoundEnd`                                         |

6. **Staff manage the Game catalog in Adminboard** as a database table: Game ID, title, description, thumbnail, whether it needs a room scan, and a `Draft` / `Published` / `Unpublished` state. The **Game ID** must equal the identifier the headset build uses, and it is fixed once the game is published. A Game Session copies the game's title at start and links to the Game row loosely (set to null on delete).
7. **Loading a game is behind the paid gate.** The console uses `canLaunchVr`, and the server procedure that opens the session checks entitlement too.

## Amendment: room scans, failed loads, picking a session back up, inactivity unload

Agreed with the VR team on #462 (CORE-453); the platform work is #480 (CORE-469).

8. **The headset reports its room scan, and only the physio starts a scan.** The console asks for `spaceStatus` whenever the headset joins the room. The headset also sends it unasked when Space Setup closes or room access changes. Load is held back only for a game that needs a room scan, and only when the headset says it has none. "Unknown" (no answer yet) is a warning: the headset checks the room again when it loads the game. The game never opens Space Setup by itself. **Scans happen only in the waiting room:** the headset refuses `spaceSetupStart` (`busy`) from Load until the game is unloaded, so there is no rescan between runs. Pressing Rescan with a game loaded asks the physio to go back to the waiting room: confirming unloads the game (the session ends `STOPPED`, a run in progress is kept as cut short) and starts the scan once the headset confirms the unload. While a game is loaded the headset can still report `usable: false`; the remedy is the same rescan.
9. **The headset can refuse a load** with `onGameLoadFailed`. No session opens, and the console says why at once instead of waiting for its load timeout. These failures are counted by the `game_load_failed` client event, since they no longer leave a session with no runs.
10. **The headset is the truth about what is loaded.** The session stores the headset it runs on (`SessionGame.deviceId`). Whenever the headset joins the room the console sends `onGameStateRequest`. With a session open on the page, it carries on if the headset still runs that game and ends `INTERRUPTED` if not. With none, it compares the answer with the sessions the database still holds open on that headset: the newest is picked back up when it is the same game for the same patient, the rest are closed `INTERRUPTED`, and a loaded game nothing can take is unloaded. This covers a console reload mid-game and closes sessions left open by a closed tab.
11. **A headset that drops for a moment does not end the session.** The headset ignores `memberLeft`, so the game keeps running. The console waits 15 s for it to rejoin. A scan can't be running then (scans happen only in the waiting room), so no longer wait is needed. While the headset is scanning, with no game loaded, the console keeps showing it as scanning for a few minutes after it drops, because Space Setup may pause the app and drop its connection.
12. **The headset unloads a game nobody plays.** With a game loaded and no run started for a while, the headset sends any run in progress as cut short, unloads, and sends `onGameEnd` to the console. The console closes the session `TIMED_OUT` and does not answer. With no console in the room for a while it unloads without a word; reconciliation closes the session later. The headset answers every console `onGameEnd` with `onGameEndAck`, even with no game loaded. The headset's timeouts must be well longer than a page reload plus the console's 15 s wait.

| Direction         | Event                | Payload                                                                                 |
| ----------------- | -------------------- | --------------------------------------------------------------------------------------- |
| console → headset | `spaceStatusRequest` | (none)                                                                                  |
| headset → console | `spaceStatus`        | `{ access: boolean, scanned: boolean \| null, usable: boolean \| null }`                |
| console → headset | `spaceSetupStart`    | (none)                                                                                  |
| headset → console | `spaceSetupStartAck` | `{ started: boolean, reason?: 'busy' }`                                                 |
| headset → console | `onGameLoadFailed`   | `{ reason: 'busy' \| 'unknownGame' \| 'roomNotUsable' }`                                |
| console → headset | `onGameStateRequest` | (none)                                                                                  |
| headset → console | `onGameState`        | `{ game: string \| null, currentRunNumber: number \| null, runs: GameRunEndPayload[] }` |
| headset → console | `onGameEnd`          | (none). The headset unloaded the game because the patient was inactive                  |

`onGameEnd` is the one event that goes both ways. Its direction tells the two meanings apart: from the console it asks for an unload, from the headset it reports one. A second reason for a headset-side unload would need a payload or an event of its own.

## Amendment: pause

13. **The physio can pause and resume a loaded game.** `onGamePause` is a toggle with no payload, like `programPause`: the headset pauses a running game or resumes a paused one, and answers `onGamePauseAck`. The console changes what it shows only on the ack, sends one request at a time, and stops waiting after 10 s. With no game loaded the headset ignores it. While paused, the run in progress and the inactivity unload (decision 12) stand still. The **Game Session** keeps counting, because the headset is still in use. Unload works while paused, and a run in progress is still reported cut short.

| Direction         | Event            | Payload                                    |
| ----------------- | ---------------- | ------------------------------------------ |
| console → headset | `onGamePause`    | (none). Pause if running, resume if paused |
| headset → console | `onGamePauseAck` | (none). The pause or resume took effect    |
| headset → console | `onGameState`    | adds `paused: boolean`                     |

14. **`onGameState` says whether the game is paused** (`paused: boolean`). A reloaded console picks the session back up as paused, and a headset that rejoins mid-game corrects what the console shows, so the next toggle does what its label says. A build that leaves `paused` out counts as not paused.
15. **A `null` flag may be left out.** The headset omits `null` fields from `spaceStatus` (with no game loaded it sends `{ access, scanned }`, without `usable`). The console reads a missing `scanned` or `usable` as `null`.

## Amendment: what the room is missing

16. **A room refusal says what is missing.** With `roomNotUsable`, `onGameLoadFailed` carries `problem`: the first thing the headset's room check finds missing, in this order: `noRoomAccess`, `roomLoadFailed`, `noScan`, `outsideScannedRoom`, `noClearFloor`. The console names it in its message. A refusal without `problem` (headset builds up to 0.1.19), or with one the console doesn't know, gets the general message.
17. **Room access alone doesn't need a rescan.** Clearing the app's data on the headset turns room access off and leaves the scan. With access off the console's scan button reads **Allow room access**. It sends the same `spaceSetupStart`: the headset asks for access, and opens Space Setup only if it then finds no scan. Either way it sends a new `spaceStatus` when it is done.

| Direction         | Event              | Payload                                                                                                                              |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| headset → console | `onGameLoadFailed` | adds `problem?: 'noRoomAccess' \| 'roomLoadFailed' \| 'noScan' \| 'outsideScannedRoom' \| 'noClearFloor'`, with `roomNotUsable` only |

## Amendment: setup steps

18. **The headset says which setup step the patient is in.** While a game is loaded and no run is in progress, the headset sends `onGameSetupStep { step }` as each step begins. Plank Object Catcher sends `tutorial`, then `takePosition`, and `takePosition` again after each run. The step is over when the next run starts (`onRoundStart`). `step` is any non-empty string, so a step the console doesn't know still parses. `onGameState` carries the current step as `setupStep`, `null` during a run or when a build leaves it out. The relay forwards it and `@virtality/shared` parses it (`parseGameSetupStepPayload`, `parseGameStatePayload`). The console does not use it yet: the Games card still reads "Getting ready" and "Between runs".

| Direction         | Event             | Payload                          |
| ----------------- | ----------------- | -------------------------------- |
| headset → console | `onGameSetupStep` | `{ step: string }`               |
| headset → console | `onGameState`     | adds `setupStep: string \| null` |

## Considered Options

| Alternative                                                                      | Why rejected                                                                                                                                                                      |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open the session at the first run                                                | The headset is in use during room setup and the tutorial, and Home Dashboard headset minutes would miss that time. A failed room scan would leave no trace for the physio.        |
| Run a game inside an exercise program session                                    | VR runs games outside the program flow (as a warmup-like mode). Mixing runs into set/rep progress would bend the **Session Progress Record**. This can come later if physios ask. |
| Plank-specific events (`onPlankRunEnd` …)                                        | More games are planned. One event family with a `game` field serves all of them.                                                                                                  |
| Derive hold time on the platform from run timestamps                             | The run clock keeps going while the patient is up, so the result would overstate the plank.                                                                                       |
| Game list as a code constant in `@virtality/shared`                              | Simpler, but staff want to publish and unpublish games, with a thumbnail, without a platform release. The Adminboard catalog building blocks already exist.                       |
| Headset echoes the loaded game in `onGameLoadAck`, as a guard against old builds | Headsets are managed and updated with the VR build, so an old build that starts the wrong game isn't a case we need to handle.                                                    |
| Console sends a session id in `onGameLoad`, echoed in `onGameState`              | Needs more from the headset, and is lost with the page. The open session in the database, keyed by headset, survives a closed tab.                                                |
| A new `onGameUnloaded { reason }` event for the inactivity unload                | Clearer on the wire, but inactivity is the only reason today, so we kept `onGameEnd` without a payload.                                                                           |
| `onGamePause { paused }` with the state echoed in the ack                        | A repeated or lost message could not desync the two sides, but we kept the toggle the program flow already uses on the headset.                                                   |

## Consequences

- The VR team must change `ConnectionManager.OnGameLoadAction`, which today ignores the payload and always starts PressTheButtons. They must also send `onRoundStart` and `onRoundEnd` with Plank Time, report a cut-short run before `onGameEndAck`, and rename the `PlankOrbCatcher` mode to the Game ID.
- A Game Session that ends with no runs counts in history and on the Home Dashboard. Product analytics (`game_session_ended` with `run_count: 0`) show how often setup fails.
- Every contract event is also stored in `ProductEvent`, as for every analytics event (see `docs/agents/analytics.md`).

## References

- Domain language: `apps/console/CONTEXT.md` (Games section), `apps/adminboard/CONTEXT.md` (Game, Game ID, Game State)
- Event map: `packages/shared/src/types/socket-events.ts` (`GAME_EVENT`, `GAME_RELAY`)
- Payload convention: ADR 0003. Precedent for a session kind with its own detail table: Immersive Sessions.
- Headset side: `Virtality-app/Virtality`, branch `plank-game`, `PlankObjectCatcherManager.cs`
