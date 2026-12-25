// Grows Saltlight Isle from a seed: a coastline warped by noise, a river cutting the island in
// two, roads and trails stitched between the landmarks, and the five signal beacons placed far
// apart at the island's most scenic corners. Everything is deterministic for a given seed.
import { WORLD } from '../config.js';
import { createRandom, fbm, noise2, pick, range } from '../random.js';

/** Terrain codes. Order matters: anything at or below SHALLOW is water. */
export const T = {
  DEEP: 0,
  WATER: 1,
  SHALLOW: 2,
  SAND: 3,
  GRASS: 4,
  MEADOW: 5,
  FOREST: 6,
  ROCK: 7,
  CLIFF: 8,
  ROAD: 9,
  TRAIL: 10,
  PLAZA: 11,
  DOCK: 12,
};

/** Terrain codes a walker can stand on; the rest block. */
const WALKABLE = new Set([T.SAND, T.GRASS, T.MEADOW, T.FOREST, T.ROCK, T.ROAD, T.TRAIL, T.PLAZA, T.DOCK]);

export function isWater(code) {
  return code <= T.SHALLOW;
}

export function isWalkable(code) {
  return WALKABLE.has(code);
}

/** Landmarks in the order their names read on the map; each gets one fixed site on the island. */
export const LANDMARK_KINDS = [
  { id: 'harbor', name: 'Gull Harbor', glyph: 'anchor' },
  { id: 'village', name: 'Thistlewick', glyph: 'home' },
  { id: 'lighthouse', name: 'The Long Light', glyph: 'tower' },
  { id: 'windmill', name: 'Mill of the Bees', glyph: 'mill' },
  { id: 'quarry', name: 'Grey Quarry', glyph: 'pick' },
  { id: 'orchard', name: 'Apple Orchard', glyph: 'tree' },
  { id: 'bridge', name: 'Old Otter Bridge', glyph: 'bridge' },
];

/** The five beacons, each by a landmark, in the order the courier lights them. */
const BEACON_SITES = [
  { id: 'beacon-harbor', name: 'Harbor Signal', near: 'harbor' },
  { id: 'beacon-orchard', name: 'Orchard Watch', near: 'orchard' },
  { id: 'beacon-quarry', name: 'Quarry Horn', near: 'quarry' },
  { id: 'beacon-lighthouse', name: 'Cape Lantern', near: 'lighthouse' },
  { id: 'beacon-windmill', name: 'Mill Beacon', near: 'windmill' },
];

/**
 * Build the island: { cols, rows, tiles, height, landmarks, beacons, start, bike, npcs, solids,
 * seed }. `tiles` is a Uint8Array of terrain codes; `height` a Float32Array in [0, 1].
 */
export function createWorld(seed) {
  const random = createRandom(seed);
  const { cols, rows } = WORLD;
  const tiles = new Uint8Array(cols * rows);
  const height = new Float32Array(cols * rows);
  const bridge = new Uint8Array(cols * rows);
  const cx = cols / 2;
  const cy = rows / 2;
  const radius = Math.min(cols, rows) * 0.42;

  // Coastline: a radial falloff warped by two noise fields, so coves and capes come out uneven.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const i = y * cols + x;
      const dx = (x - cx) / radius;
      const dy = (y - cy) / radius;
      const warp = fbm(x * 0.045, y * 0.045, { salt: seed & 0xff, octaves: 4 }) - 0.5;
      const h = 1 - Math.sqrt(dx * dx + dy * dy) + warp * 0.55;
      height[i] = Math.max(0, Math.min(1, h * 1.6));
      if (h < 0.02) tiles[i] = T.DEEP;
      else if (h < 0.08) tiles[i] = T.WATER;
      else if (h < 0.14) tiles[i] = T.SHALLOW;
      else if (h < 0.19) tiles[i] = T.SAND;
      else {
        const wet = fbm(x * 0.06, y * 0.06, { salt: (seed + 77) & 0xff, octaves: 3 });
        if (h > 0.62) tiles[i] = T.CLIFF;
        else if (h > 0.5) tiles[i] = T.ROCK;
        else if (wet > 0.62) tiles[i] = T.FOREST;
        else if (wet < 0.38) tiles[i] = T.MEADOW;
        else tiles[i] = T.GRASS;
      }
    }
  }

  // The river: a noise-walked stream from the northern hills to the southern sea.
  const river = [];
  let rx = Math.round(cx + range(random, -14, 14));
  for (let y = 3; y < rows - 3; y += 1) {
    rx += Math.round((noise2(y * 0.09, 7, seed & 0xff) - 0.5) * 3);
    rx = Math.max(4, Math.min(cols - 5, rx));
    river.push([rx, y]);
    const wide = 1 + (noise2(y * 0.05, 13, (seed + 5) & 0xff) > 0.55 ? 1 : 0);
    for (let d = -wide; d <= wide; d += 1) {
      const i = y * cols + (rx + d);
      if (tiles[i] > T.SHALLOW) tiles[i] = T.WATER;
      height[i] *= 0.6;
    }
  }

  /** Nearest walkable-land tile to (tx, ty), searched in rings; null if the island has none near. */
  function nearestLand(tx, ty, want = (c) => c > T.SHALLOW && c !== T.CLIFF) {
    for (let r = 0; r < 40; r += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx;
          const y = ty + dy;
          if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) continue;
          if (want(tiles[y * cols + x])) return [x, y];
        }
      }
    }
    return null;
  }

  // Landmark sites: one anchor per landmark on a good tile of the right kind of place.
  const anchors = {
    harbor: nearestLand(Math.round(cx + 6), rows - 6, (c) => c === T.SAND || c === T.GRASS) ?? [cx, rows - 10],
    village: nearestLand(Math.round(cx - 10), Math.round(cy)) ?? [cx, cy],
    lighthouse: nearestLand(Math.round(cx + 30), 10, (c) => c >= T.SAND && c !== T.CLIFF) ?? [cx + 20, 10],
    windmill: nearestLand(Math.round(cx - 40), Math.round(cy - 18), (c) => c === T.MEADOW || c === T.GRASS) ?? [cx - 30, cy],
    quarry: nearestLand(Math.round(cx + 38), Math.round(cy + 26), (c) => c === T.ROCK || c === T.GRASS) ?? [cx + 30, cy + 20],
    orchard: nearestLand(Math.round(cx - 32), Math.round(cy + 30), (c) => c === T.FOREST || c === T.GRASS) ?? [cx - 20, cy + 20],
    bridge: null,
  };

  // The bridge goes where the village-to-harbor road first meets the river.
  const landmarks = LANDMARK_KINDS.map((kind) => {
    const [tx, ty] = anchors[kind.id] ?? anchors.village;
    return { ...kind, tx, ty, x: (tx + 0.5) * 32, y: (ty + 0.5) * 32 };
  });
  const site = (id) => landmarks.find((l) => l.id === id);

  /** Paint a 2-tile-wide path between two grid points with a gentle wiggle, as `code`. */
  function carve(from, to, code, wiggle = 2.2, salt = 1) {
    let [x, y] = from;
    const [ex, ey] = to;
    const steps = Math.hypot(ex - x, ey - y) * 2;
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const wx = x + (ex - x) * t + (noise2(s * 0.15, 3, salt) - 0.5) * wiggle;
      const wy = y + (ey - y) * t + (noise2(s * 0.15, 9, salt) - 0.5) * wiggle;
      for (let d = -1; d <= 1; d += 1) {
        const px = Math.round(wx + (d === 0 ? 0 : d * 0.5));
        const py = Math.round(wy + (d === 0 ? 0 : d * 0.5));
        if (px < 1 || py < 1 || px >= cols - 1 || py >= rows - 1) continue;
        const i = py * cols + px;
        if (code === T.ROAD && tiles[i] <= T.SHALLOW) {
          tiles[i] = T.DOCK;
          bridge[i] = 1;
        } else if (tiles[i] > T.SHALLOW || code === T.TRAIL) {
          if (tiles[i] !== T.PLAZA) tiles[i] = code;
        }
      }
    }
  }

  // Roads: harbor to village, village to each of the four outer landmarks; trails to beacons.
  const harbor = site('harbor');
  const village = site('village');
  carve([harbor.tx, harbor.ty], [village.tx, village.ty], T.ROAD, 3, 11);
  for (const id of ['lighthouse', 'windmill', 'quarry', 'orchard']) {
    const s = site(id);
    carve([village.tx, village.ty], [s.tx, s.ty], T.ROAD, 3.4, 21 + id.length);
  }

  // The village plaza and its houses.
  for (let dy = -5; dy <= 5; dy += 1) {
    for (let dx = -6; dx <= 6; dx += 1) {
      const x = village.tx + dx;
      const y = village.ty + dy;
      if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) continue;
      if (dx * dx / 36 + dy * dy / 25 <= 1) {
        const i = y * cols + x;
        if (tiles[i] > T.SHALLOW) tiles[i] = T.PLAZA;
      }
    }
  }

  // Bridge: the river crossing on the harbor road.
  let bridgeSite = null;
  for (const [x, y] of river) {
    const i = y * cols + x;
    if (bridge[i] && bridgeSite === null) bridgeSite = [x, y];
  }
  const bridgeLandmark = landmarks.find((l) => l.id === 'bridge');
  if (bridgeSite) {
    [bridgeLandmark.tx, bridgeLandmark.ty] = bridgeSite;
    bridgeLandmark.x = (bridgeSite[0] + 0.5) * 32;
    bridgeLandmark.y = (bridgeSite[1] + 0.5) * 32;
    for (let d = -3; d <= 3; d += 1) {
      const x = bridgeSite[0] + d;
      const y = bridgeSite[1];
      if (x >= 1 && x < cols - 1) tiles[y * cols + x] = T.DOCK;
    }
  } else {
    // No crossing found: drop the bridge from the map rather than leave a dead entry.
    landmarks.splice(landmarks.indexOf(bridgeLandmark), 1);
  }

  // Solid building footprints, in world pixels: the lighthouse, mill, quarry shed and houses.
  const solids = [];
  const addSolid = (tw, th, tx, ty) => solids.push({ x: tx * 32, y: ty * 32, w: tw * 32, h: th * 32 });

  // Houses ring the village plaza.
  const houses = [];
  for (let k = 0; k < 7; k += 1) {
    const angle = (k / 7) * Math.PI * 2 + 0.4;
    const hx = Math.round(village.tx + Math.cos(angle) * 4.6);
    const hy = Math.round(village.ty + Math.sin(angle) * 3.6);
    houses.push({ tx: hx, ty: hy, w: 2, h: 2, tone: k % 3 });
    addSolid(2, 2, hx, hy);
  }

  addSolid(2, 2, site('lighthouse').tx + 1, site('lighthouse').ty + 1);
  addSolid(2, 2, site('windmill').tx, site('windmill').ty);
  addSolid(2, 1, site('quarry').tx, site('quarry').ty);
  addSolid(3, 2, harbor.tx - 1, harbor.ty - 2);

  // Beacons: beside their landmark, a few tiles out, on walkable dry ground, with a trail to them.
  const beacons = BEACON_SITES.map((b, k) => {
    const near = site(b.near);
    const angle = k * 1.7 + 0.6;
    const [tx, ty] = nearestLand(
      Math.round(near.tx + Math.cos(angle) * 7),
      Math.round(near.ty + Math.sin(angle) * 6),
      (c) => c > T.SHALLOW && c !== T.PLAZA,
    ) ?? [near.tx, near.ty];
    carve([near.tx, near.ty], [tx, ty], T.TRAIL, 1.4, 41 + k);
    return { ...b, tx, ty, x: (tx + 0.5) * 32, y: (ty + 0.5) * 32, lit: false };
  });

  // Villagers: a handful wandering the village, each with a line of gossip.
  const npcs = [];
  const gossip = [
    'Beacons run on whale oil, but the harbor cart carries the last of it.',
    'The quarry horn can be heard from the orchard, on a still day.',
    'Old Otter Bridge creaks, but it has held a hundred winters.',
    'Ride the roads; the heather eats wheels off the paths.',
    'The Long Light keeper sees every lantern on the isle.',
  ];
  for (let k = 0; k < 5; k += 1) {
    const angle = (k / 5) * Math.PI * 2;
    const npc = {
      id: `villager-${k}`,
      name: pick(['Mara', 'Osric', 'Pim', 'Hedda', 'Tobin'], random),
      line: gossip[k],
      x: (village.tx + Math.cos(angle) * 2.2) * 32,
      y: (village.ty + Math.sin(angle) * 1.8) * 32,
      home: { x: (village.tx + Math.cos(angle) * 2.2) * 32, y: (village.ty + Math.sin(angle) * 1.8) * 32 },
      phase: random() * Math.PI * 2,
      speed: range(random, 0.25, 0.5),
    };
    // Three of them have a small errand: what they ask for, and what they give for it.
    if (k === 0) npc.ask = { kind: 'starfish', text: 'Find me one beach starfish and I will trim your lantern.', reward: 'light', rewardText: 'A trimmed lantern: the day lingers.', done: false };
    if (k === 1) npc.ask = { kind: 'beacon', text: 'Light one beacon and I will give you the lamp I kept back.', reward: 'oil', rewardText: 'Here, the lamp I kept back. Burn it well.', done: false };
    if (k === 2) npc.ask = { kind: 'visit', target: 'lighthouse', text: 'Walk up to the Long Light and tell me if the keeper is still up there.', reward: 'light', rewardText: 'So he is! Take this oil, the way back is long.', done: false };
    npcs.push(npc);
  }

  // The courier starts on dry land by the harbor (the dock itself is walkable), bike beside her.
  const [startX, startY] = nearestLand(harbor.tx, harbor.ty + 2, (c) => c > T.SHALLOW) ?? [harbor.tx, harbor.ty];
  const start = { x: (startX + 0.5) * 32, y: (startY + 0.5) * 32 };
  const bike = { x: start.x + 26, y: start.y + 6 };

  // The harbor's rowboat: a skiff moored on the water beside the dock or a beach.
  let skiff = null;
  for (let r = 1; r <= 10 && !skiff; r += 1) {
    for (let dy = -r; dy <= r && !skiff; dy += 1) {
      for (let dx = -r; dx <= r && !skiff; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = harbor.tx + dx;
        const ty = harbor.ty + dy;
        if (tx < 1 || ty < 1 || tx >= cols - 1 || ty >= rows - 1) continue;
        const code = tiles[ty * cols + tx];
        if (code !== T.SHALLOW && code !== T.WATER) continue;
        const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => {
          const c = tiles[(ty + oy) * cols + tx + ox];
          return c === T.DOCK || c === T.SAND;
        });
        if (shore) skiff = { x: (tx + 0.5) * 32, y: (ty + 0.5) * 32 };
      }
    }
  }

  return { seed, cols, rows, tiles, height, landmarks, beacons, start, bike, skiff, npcs, solids, houses, river };
}
