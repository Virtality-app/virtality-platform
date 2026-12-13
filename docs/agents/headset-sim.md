# Testing headset features without a VR headset

The **Simulated Headset** (`services/socket/src/sim/`) joins a device's room as the `vr` peer and answers program and video events the way the headset build does. It connects through the same socket a real headset uses, so any console feature that waits on a headset can be run from start to finish locally. This includes program mode, the immersive video card, downloads, and the session time limit. Run it before you call a headset feature untested or say it needs a real headset.

## Run it

1. Start the socket server, the API server and the console as three background processes: `pnpm --filter @virtality/socket dev`, `pnpm --filter @virtality/server dev` and `pnpm --filter @virtality/console dev`. Send each one's output to a log file. Use these instead of `pnpm dev:apps` or `pnpm dev:console`: turbo refuses to run long-running tasks without its terminal UI, so those commands exit at once when an agent runs them. The console is ready when `localhost:3001` and the socket server's port `8081` are both listening.
2. Open `localhost:3001`. The console needs a signed-in user, so ask the user to sign in in that tab.
3. Run `pnpm --filter @virtality/socket dev_sim` in the background. With no `ROOM_CODE` it waits for a pairing.
4. On the **Devices** page, add a device and press **Pair**. The simulator claims the code about 2 s later as a new `sim-xxxxxxxx` headset and the card shows the device as paired. Then, on a patient dashboard, open **Device**, pick that device and click **Connect**.

To reuse a device that is already paired instead, run `ROOM_CODE=<deviceId> pnpm --filter @virtality/socket dev_sim`. `services/socket/README.md` has the options, such as `SOCKET_URL` and `SERVER_URL`.

A human can run `pnpm dev:apps:sim` instead of steps 1 and 3: it starts the full suite with the simulator in pairing mode.

The simulator is running when it logs `[sim <deviceId>] connected … room <deviceId>` and the device shows Online in the console. The simulator logs every event it receives (`←`) and sends (`→`). Read those lines to confirm what the console sent.

The connection belongs to the app, not the page: it stays up while you move between pages, and opening a patient dashboard connects that patient's remembered headset on its own. Leaving the dashboard mid-session asks first, then ends the session and disconnects; the next dashboard visit connects again. The simulator keeps its library while it runs.

To play an immersive video, first download it: open **VR Experiences**, pick the simulator's headset and click **Download** on a video. When you're done, stop the four processes you started. Each simulator restart needs a new pairing, because the old `sim-…` devices stay paired but have no headset behind them.

## What it answers

- **Program:** acknowledges every command, counts reps and sets, and ends the program.
- **Video library:** starts empty every time the simulator starts. A download takes about 10 s. A `videoId` that starts with `fail-` fails its download.
- **Playback:** acknowledges play and stop, so the console moves to Playing and back to Idle. With `SIM_IGNORE_VIDEO_STOP=1` it never answers `videoStop`, so the console's stop times out after 5 s. By default it sends no playback progress and never ends a video, like the headset build, so the video's position stays at 0. With `SIM_VIDEO_DURATION_SEC=<n>` it plays every video for `n` seconds, sends `videoPlaybackProgress` each second and `videoEnded` at the end. Use it to check what the console saves for a finished video or a reload mid-video. It does not implement pause, and neither does the headset build (`HEADSET_VIDEO_SUPPORT.playbackPause`).
- **Game:** acknowledges `onGameLoad` with `onGameLoadAck`, then plays runs on its own clock: `onRoundStart` 3 s after load (and after each run), `onRoundEnd` 8 s later with made-up figures. `onGameEnd` while a run is going first sends that run with `cutShort: true`, then `onGameEndAck`. Set `gameRunStartDelayMs` / `gameRunDurationMs` in `createSimulatedHeadset` to change the pace. It answers `onGameEnd` with `onGameEndAck` even with no game loaded, and answers `onGameStateRequest` with the loaded game, the run in progress and its finished runs, so a console reload mid-game picks the session back up. `onGamePause` toggles pause and is answered with `onGamePauseAck` (no answer with no game loaded). While paused, the run clock and the inactivity unload stand still. `onGameState` does not say whether the game is paused. It refuses a load with `onGameLoadFailed`: `busy` outside the waiting room (a game, program, video or scan), `unknownGame` for a Game ID that starts with `fail-`, and `roomNotUsable` without a usable room scan. With `SIM_GAME_RUN_LIMIT=<n>` it stops starting runs after `n`, and with `SIM_GAME_IDLE_UNLOAD_SEC=<n>` it unloads a game with no run started for `n` seconds and sends `onGameEnd`. Together they let you check the inactivity unload.
- **Room scan:** answers `spaceStatusRequest` with `spaceStatus`. It starts with a scan; set `SIM_ROOM_SCAN=missing` or `SIM_ROOM_SCAN=noAccess` to start without one, and `SIM_ROOM_NOT_USABLE=1` to have a scan with no clear floor until a rescan. `spaceSetupStart` is acknowledged, or refused as `busy` outside the waiting room (a program, a video or a loaded game). 5 s later Space Setup closes with a usable scan and a new `spaceStatus`. A load while it is open is refused as `busy`.

Timings and behaviour are in `services/socket/src/sim/simulated-headset.ts`, with tests in `simulated-headset.test.ts`. If a feature needs an event the simulator doesn't answer, extend the simulator and its tests so you can still check the feature.
