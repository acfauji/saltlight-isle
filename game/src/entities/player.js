// The courier and her bicycle: walking everywhere at a steady pace, or riding the bike fast on
// roads and slower through heather and forest. Mounting and dismounting, facing and the pedalling
// animation all live here; collision and speed-by-surface are borrowed from the systems.
import { PLAYER } from '../config.js';
import { canSail, canStand, moveBody, surfaceAt } from '../systems/collision.js';

export function createPlayer(start, bikeAt, skiffAt = null) {
  return {
    x: start.x,
    y: start.y,
    radius: PLAYER.radius,
    dirX: 0,
    dirY: 1,
    facing: 'down',
    mounted: false,
    boating: false,
    moving: false,
    anim: 0,
    bike: { x: bikeAt.x, y: bikeAt.y, angle: 0 },
    skiff: skiffAt ? { x: skiffAt.x, y: skiffAt.y, angle: 0 } : null,
  };
}

/** Speed for the surface under the courier; riding is fast on made ground, slow in the rough. */
function speedFor(player, surface, sprinting) {
  let speed;
  if (player.boating) {
    speed = PLAYER.rowSpeed;
  } else if (player.mounted) {
    speed = surface === 'road' || surface === 'plaza' || surface === 'trail' ? PLAYER.bikeSpeed : PLAYER.bikeOffRoad;
    if (surface === 'sand') speed *= 0.85;
    if (surface === 'rock') speed *= 0.8;
  } else {
    speed = PLAYER.walkSpeed;
    if (surface === 'forest-grass') speed *= 0.9;
    if (sprinting) speed *= PLAYER.sprintFactor;
  }
  return speed;
}

/** How far the bike may be left behind and still be remounted. */
const MOUNT_RANGE = 64;

/**
 * Step the courier one frame: read the axis, move with collision, mount or dismount on the
 * interact key, and keep the pedalling phase. Returns events: [{ type: 'mount' | 'dismount' }].
 */
export function updatePlayer(player, world, input, dt) {
  const events = [];
  const ax = input.axisX();
  const ay = input.axisY();
  const len = Math.hypot(ax, ay) || 1;
  const dx = ax / len;
  const dy = ay / len;
  player.moving = ax !== 0 || ay !== 0;

  if (player.moving) {
    player.dirX = dx;
    player.dirY = dy;
    player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  const surface = surfaceAt(world, player.x, player.y);
  const speed = speedFor(player, surface, input.sprinting());
  if (player.moving) {
    moveBody(world, player, dx * speed * dt, dy * speed * dt, player.boating ? canSail : canStand);
    player.anim += dt * (player.boating ? 3 : player.mounted ? 9 : 6);
  } else {
    player.anim += dt * 1.5;
  }

  if (player.mounted) {
    player.bike.x = player.x;
    player.bike.y = player.y;
    player.bike.angle = Math.atan2(player.dirY, player.dirX);
  }
  if (player.boating && player.skiff) {
    player.skiff.x = player.x;
    player.skiff.y = player.y;
    player.skiff.angle = Math.atan2(player.dirY, player.dirX);
  }
  return events;
}

/** Mount the bike where it lies (the caller has checked the courier is near it). */
export function mountBike(player) {
  player.mounted = true;
  player.bike.x = player.x;
  player.bike.y = player.y;
}

/** Step off the bike, leaving it beside the courier. */
export function dismountBike(player) {
  player.mounted = false;
  player.bike.x = player.x + player.dirX * 20 - player.dirY * 14;
  player.bike.y = player.y + player.dirY * 20 + player.dirX * 14;
  player.bike.angle = Math.atan2(player.dirY, player.dirX);
}

/** Take the oars: the skiff carries the courier from here. */
export function mountBoat(player) {
  if (!player.skiff) return;
  player.boating = true;
  player.skiff.x = player.x;
  player.skiff.y = player.y;
}

/**
 * Step out of the skiff onto the nearest shore the courier can stand on. Returns false
 * (and stays aboard) when the boat is in open water with no reachable bank.
 */
export function dismountBoat(player, world) {
  const tries = [
    [player.dirX * 34, player.dirY * 34],
    [0, -34],
    [0, 34],
    [-34, 0],
    [34, 0],
    [0, -52],
    [0, 52],
    [-52, 0],
    [52, 0],
  ];
  for (const [ox, oy] of tries) {
    const nx = player.x + ox;
    const ny = player.y + oy;
    if (!canStand(world, nx, ny, player.radius)) continue;
    player.skiff.x = player.x;
    player.skiff.y = player.y;
    player.boating = false;
    player.x = nx;
    player.y = ny;
    return true;
  }
  return false;
}

/** The thing nearest enough to interact with: the bike, the skiff, a beacon, the oil cart or a villager. */
export function nearestInteractable(player, world, extras) {
  if (player.boating) return { type: 'boat' };
  // Everything in reach competes on distance: standing on the cart must beat a bike 60 px away.
  const options = [];
  const add = (type, x, y, reach, extra = {}) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d <= reach) options.push({ type, d, ...extra });
  };
  if (!player.mounted) add('bike', player.bike.x, player.bike.y, MOUNT_RANGE);
  if (player.skiff) add('boat', player.skiff.x, player.skiff.y, MOUNT_RANGE);
  for (const beacon of world.beacons) add('beacon', beacon.x, beacon.y, 56, { beacon });
  if (extras.cart) add('cart', extras.cart.x, extras.cart.y, 56);
  for (const npc of world.npcs) add('npc', npc.x, npc.y, 48, { npc });
  options.sort((a, b) => a.d - b.d);
  return options[0] ?? null;
}
