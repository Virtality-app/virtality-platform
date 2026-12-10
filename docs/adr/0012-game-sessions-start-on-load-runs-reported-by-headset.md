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

## Considered Options

| Alternative                                                                      | Why rejected                                                                                                                                                                      |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open the session at the first run                                                | The headset is in use during room setup and the tutorial, and Home Dashboard headset minutes would miss that time. A failed room scan would leave no trace for the physio.        |
| Run a game inside an exercise program session                                    | VR runs games outside the program flow (as a warmup-like mode). Mixing runs into set/rep progress would bend the **Session Progress Record**. This can come later if physios ask. |
| Plank-specific events (`onPlankRunEnd` …)                                        | More games are planned. One event family with a `game` field serves all of them.                                                                                                  |
| Derive hold time on the platform from run timestamps                             | The run clock keeps going while the patient is up, so the result would overstate the plank.                                                                                       |
| Game list as a code constant in `@virtality/shared`                              | Simpler, but staff want to publish and unpublish games, with a thumbnail, without a platform release. The Adminboard catalog building blocks already exist.                       |
| Headset echoes the loaded game in `onGameLoadAck`, as a guard against old builds | Headsets are managed and updated with the VR build, so an old build that starts the wrong game isn't a case we need to handle.                                                    |

## Consequences

- The VR team must change `ConnectionManager.OnGameLoadAction`, which today ignores the payload and always starts PressTheButtons. They must also send `onRoundStart` and `onRoundEnd` with Plank Time, report a cut-short run before `onGameEndAck`, and rename the `PlankOrbCatcher` mode to the Game ID.
- A Game Session that ends with no runs counts in history and on the Home Dashboard. Product analytics (`game_session_ended` with `run_count: 0`) show how often setup fails.
- Every contract event is also stored in `ProductEvent`, as for every analytics event (see `docs/agents/analytics.md`).

## References

- Domain language: `apps/console/CONTEXT.md` (Games section), `apps/adminboard/CONTEXT.md` (Game, Game ID, Game State)
- Event map: `packages/shared/src/types/socket-events.ts` (`GAME_EVENT`, `GAME_RELAY`)
- Payload convention: ADR 0003. Precedent for a session kind with its own detail table: Immersive Sessions.
- Headset side: `Virtality-app/Virtality`, branch `plank-game`, `PlankObjectCatcherManager.cs`
