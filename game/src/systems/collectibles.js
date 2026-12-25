// Beach starfish: small finds scattered on the sand that buy the courier a little more
// daylight. Walking over one picks it up (no key needed): the day dial moves back 20 s.
// Placement is deterministic for a seed and keeps clear of landmarks, the start and each other.
import { TILE } from '../config.js';
import { T } from '../world/worldgen.js';

/** Seconds of daylight one starfish gives back. */
export const STARFISH_BONUS = 20;

/** How many starfish the island carries. */
export const STARFISH_COUNT = 6;

export function createCollectibles(world, count = STARFISH_COUNT) {
  let s = (world.seed ^ 0x9e3779b9) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const tileAt = (tx, ty) =>
    tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows ? T.DEEP : world.tiles[ty * world.cols + tx];
  const items = [];
  let guard = 0;
  while (items.length < count && guard < 6000) {
    guard += 1;
    const tx = 1 + Math.floor(rand() * (world.cols - 2));
    const ty = 1 + Math.floor(rand() * (world.rows - 2));
    if (tileAt(tx, ty) !== T.SAND) continue;
    const shore =
      tileAt(tx + 1, ty) <= T.SHALLOW ||
      tileAt(tx - 1, ty) <= T.SHALLOW ||
      tileAt(tx, ty + 1) <= T.SHALLOW ||
      tileAt(tx, ty - 1) <= T.SHALLOW;
    if (!shore) continue;
    const x = tx * TILE + TILE / 2;
    const y = ty * TILE + TILE / 2;
    const near = (o) => Math.hypot(o.x - x, o.y - y) < 130;
    if (world.landmarks.some(near) || items.some(near)) continue;
    if (Math.hypot(world.start.x - x, world.start.y - y) < 220) continue;
    items.push({ x, y, taken: false, phase: rand() * Math.PI * 2 });
  }
  return items;
}

/**
 * Pick up any starfish the courier is standing on. Each one winds the day clock back
 * STARFISH_BONUS seconds (never below zero). `onPick(item)` is called per pickup.
 * Returns how many were taken this update.
 */
export function updateCollectibles(items, player, clock, onPick) {
  let taken = 0;
  for (const item of items) {
    if (item.taken) continue;
    if (Math.hypot(item.x - player.x, item.y - player.y) < 28) {
      item.taken = true;
      taken += 1;
      clock.seconds = Math.max(0, clock.seconds - STARFISH_BONUS);
      if (onPick) onPick(item);
    }
  }
  return taken;
}
