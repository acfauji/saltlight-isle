# Saltlight Isle

An open-world courier game for the browser: a procedurally grown island, a bicycle, and one
errand before nightfall.

The harbor cart holds the last whale oil on the isle. Shoulder it, ride (or walk) the roads and
trails past the village of Thistlewick, the Long Light lighthouse, the Mill of the Bees, the Grey
Quarry and the Apple Orchard, and light the five signal beacons before the sun goes down. The
parchment map (M) names every landmark; the minimap tracks the next beacon; the day dial shows
how much light is left.

- **World**: a 200x150-tile island from seeded noise - coastline, river, roads, trails, plaza,
  forests, meadows, cliffs - with seven named landmarks and five beacons placed beside them.
- **Movement**: walk, sprint, or mount the bike (E): fast on roads and trails, slower off-road.
- **Task**: load oil at the harbor cart, carry one lamp per beacon, light all five.
- **Fail state**: nightfall with beacons still dark ends the run; the clock is the pressure.
- **Deterministic**: `?seed=N` fixes the island; `?shot=cover|ride|beacon|map|night` stages a scene
  for screenshots.

Zero dependencies: plain ES modules and canvas 2D.

## Run

    node serve.ts        # serves game/ at http://localhost:8080

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json

Screenshots live in `screenshots/` (first by name is the cover); `shots.json` lists the scene
queries that produce them.
