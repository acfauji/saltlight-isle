// What the courier can stand on and how movement resolves against it: terrain by tile, then the
// solid footprints of buildings, resolved one axis at a time so a rider slides along a wall
// instead of sticking to it.
import { TILE } from '../config.js';
import { isWalkable } from '../world/worldgen.js';

/** The terrain code under a world-pixel point (water outside the grid). */
export function tileAt(world, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) return 0;
  return world.tiles[ty * world.cols + tx];
}

/** True when a circle of `radius` at (x, y) touches no blocking terrain or solid footprint. */
export function canStand(world, x, y, radius) {
  for (const [ox, oy] of [[0, 0], [-radius, 0], [radius, 0], [0, -radius], [0, radius]]) {
    if (!isWalkable(tileAt(world, x + ox, y + oy))) return false;
  }
  for (const s of world.solids) {
    if (x + radius > s.x && x - radius < s.x + s.w && y + radius > s.y && y - radius < s.y + s.h) return false;
  }
  return true;
}

/** Move a body by (dx, dy), sliding on each axis; returns the body's new position. */
export function moveBody(world, body, dx, dy) {
  if (dx !== 0 && canStand(world, body.x + dx, body.y, body.radius)) body.x += dx;
  if (dy !== 0 && canStand(world, body.x, body.y + dy, body.radius)) body.y += dy;
  return body;
}

/** The surface under a body, for speed and sound: 'road', 'plaza', 'trail', 'grass', 'sand', 'rock'. */
export function surfaceAt(world, x, y) {
  const code = tileAt(world, x, y);
  if (code === 9) return 'road';
  if (code === 11 || code === 12) return 'plaza';
  if (code === 10) return 'trail';
  if (code === 3) return 'sand';
  if (code === 7) return 'rock';
  return 'grass';
}
