# Saltlight Isle

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/acfauji/saltlight-isle/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/acfauji/saltlight-isle/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world courier game for the browser: a procedurally grown island, a bicycle and a rowboat,
and one errand before nightfall. Entered in the [make.fun "Make the best open world game" bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

Seven named landmarks on one seeded island, five signal beacons, two vehicles you can take and
leave anywhere, beach starfish that wind the day clock back, and villagers with small errands
that pay in oil or daylight.

The harbor cart holds the last whale oil on the isle. Shoulder it, ride (or walk) the roads and
trails past the village of Thistlewick, the Long Light lighthouse, the Mill of the Bees, the Grey
Quarry and the Apple Orchard, and light the five signal beacons before the sun goes down. The
parchment map (M) names every landmark; the minimap tracks the next beacon; the day dial shows
how much light is left.

- **World**: a 200x150-tile island from seeded noise - coastline, river, roads, trails, plaza,
  forests, meadows, cliffs - with seven named landmarks and five beacons placed beside them.
- **Movement**: walk, sprint, or mount the bike (E): fast on roads and trails, slower off-road.
  At the harbor dock, take the oars of the skiff (E) and row where the roads cannot go.
- **Task**: load oil at the harbor cart, carry one lamp per beacon, light all five.
- **Fail state**: nightfall with beacons still dark ends the run; the clock is the pressure.
- **Deterministic**: `?seed=N` fixes the island; `?shot=cover|ride|row|beacon|map|night` stages a scene
  for screenshots.

Zero dependencies: plain ES modules and canvas 2D.

## Run

    node serve.ts        # serves game/ at http://localhost:8080

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json

Screenshots live in `screenshots/` (first by name is the cover); `shots.json` lists the scene
queries that produce them.
