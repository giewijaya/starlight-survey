# starlight-survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/giewijaya/starlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/giewijaya/starlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Survey — a 2D space exploration game. Pilot the survey ship *Kestrel* across a seeded sector of thirteen star systems on a five-minute charter clock. Every world hides one discovery: ice fields and ore veins nearby, ruins, xenofauna and derelicts further out, and the three legendary Crown Jewels in the farthest systems. Thrust burns fuel, so every route is a decision — push deep for the rare finds, or bank data and dock at Kestrel Station to trade it back for fuel. Scans fill the discovery log; some finds change the next move on the spot (fuel caches, time crystals, a beacon that reveals every signature in reach). Thrust-and-drift flight, a scan that answers, synthesised WebAudio chimes — no libraries, no network, everything in plain files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — fly with WASD or the arrow keys, hold SHIFT to boost, hold E or SPACE beside a world to scan it, click any world to set it as your nav target, H for the charter, M for sound.

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
