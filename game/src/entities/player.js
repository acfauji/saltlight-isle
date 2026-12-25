// The courier and her bicycle: walking everywhere at a steady pace, or riding the bike fast on
// roads and slower through heather and forest. Mounting and dismounting, facing and the pedalling
// animation all live here; collision and speed-by-surface are borrowed from the systems.
import { PLAYER } from '../config.js';
import { moveBody, surfaceAt } from '../systems/collision.js';

export function createPlayer(start, bikeAt) {
  return {
    x: start.x,
    y: start.y,
    radius: PLAYER.radius,
    dirX: 0,
    dirY: 1,
    facing: 'down',
    mounted: false,
    moving: false,
    anim: 0,
    bike: { x: bikeAt.x, y: bikeAt.y, angle: 0 },
  };
}

/** Speed for the surface under the courier; riding is fast on made ground, slow in the rough. */
function speedFor(player, surface, sprinting) {
  let speed;
  if (player.mounted) {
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
    moveBody(world, player, dx * speed * dt, dy * speed * dt);
    player.anim += dt * (player.mounted ? 9 : 6);
  } else {
    player.anim += dt * 1.5;
  }

  if (player.mounted) {
    player.bike.x = player.x;
    player.bike.y = player.y;
    player.bike.angle = Math.atan2(player.dirY, player.dirX);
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

/** The thing nearest enough to interact with: the bike, a beacon, the oil cart or a villager. */
export function nearestInteractable(player, world, extras) {
  const within = (x, y, r = PLAYER.interactRange) => Math.hypot(player.x - x, player.y - y) <= r;
  if (!player.mounted && within(player.bike.x, player.bike.y, MOUNT_RANGE)) return { type: 'bike' };
  for (const beacon of world.beacons) if (within(beacon.x, beacon.y, 56)) return { type: 'beacon', beacon };
  if (extras.cart && within(extras.cart.x, extras.cart.y, 56)) return { type: 'cart' };
  for (const npc of world.npcs) if (within(npc.x, npc.y, 48)) return { type: 'npc', npc };
  return null;
}
