// The screenshot scenes behind ?shot=cover|ride|row|beacon|map|night. Each one stages the real game
// state at a chosen spot and hour (the courier on the coast road, a beacon being lit at dusk, the
// map open) so the frame is what play actually looks like, and the same seed gives the same frame.
import { mountBike, mountBoat } from './entities/player.js';
import { loadOil, lightBeacon } from './systems/quests.js';
import { canStand } from './systems/collision.js';

/** Put the courier a few tiles from a landmark, snapped so shots never depend on the camera easing. */
function placeNear(state, landmark, dx = 60, dy = 80) {
  state.player.x = landmark.x + dx;
  state.player.y = landmark.y + dy;
  state.player.bike.x = state.player.x + 32;
  state.player.bike.y = state.player.y + 12;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
}

/** Put the courier on the nearest road or plaza tile to a landmark offset, camera snapped. */
function snapToRoad(state, landmark, dx, dy) {
  const { world, player, camera } = state;
  const cx = landmark.tx + Math.round(dx / 32);
  const cy = landmark.ty + Math.round(dy / 32);
  let best = null;
  let bestD = Infinity;
  for (let y = Math.max(1, cy - 14); y < Math.min(world.rows - 1, cy + 14); y += 1) {
    for (let x = Math.max(1, cx - 14); x < Math.min(world.cols - 1, cx + 14); x += 1) {
      const c = world.tiles[y * world.cols + x];
      if (c !== 9 && c !== 11) continue; // road or plaza
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = [x, y];
      }
    }
  }
  if (!best) {
    placeNear(state, landmark, dx, dy);
    return;
  }
  player.x = (best[0] + 0.5) * 32;
  player.y = (best[1] + 0.5) * 32;
  player.bike.x = player.x + 32;
  player.bike.y = player.y + 12;
  camera.x = player.x;
  camera.y = player.y;
}

/** Put the courier on standable open ground near a target tile: no wall in front of the lens. */
function snapToOpen(state, tx, ty) {
  const { world, player, camera } = state;
  for (let r = 0; r < 24; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx;
        const y = ty + dy;
        if (x < 1 || y < 1 || x >= world.cols - 1 || y >= world.rows - 1) continue;
        const wx = (x + 0.5) * 32;
        const wy = (y + 0.5) * 32;
        if (!canStand(world, wx, wy, 12)) continue;
        player.x = wx;
        player.y = wy;
        player.bike.x = wx + 32;
        player.bike.y = wy + 12;
        camera.x = wx;
        camera.y = wy;
        return;
      }
    }
  }
}

/**
 * Stage the named scene into `state` ({ player, camera, clock, errand, world, screen, mapOpen, zoom })
 * and return { screen, best } to draw. Unknown names stage the cover.
 */
export function stageShot(name, state) {
  const { world, player, clock, errand } = state;
  const lm = (id) => world.landmarks.find((l) => l.id === id) ?? world.landmarks[0];
  state.screen = 'play';
  state.mapOpen = false;
  state.toasts = [];
  state.zoom = 1;

  if (name === 'ride') {
    // The plaza fork: both roads in view, the day running low so the route choice reads.
    snapToOpen(state, lm('village').tx + 1, lm('village').ty + 3);
    // Keep the plaza around the courier clear so the villager silhouettes do not merge with her.
    for (const npc of state.npcs ?? []) {
      const d = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (d < 110) {
        npc.x += ((npc.x - player.x) / (d || 1)) * (130 - d);
        npc.y += 24;
      }
    }
    mountBike(player);
    player.dirX = 1;
    player.dirY = 0;
    player.facing = 'right';
    player.anim = 2.3;
    clock.seconds = 402;
    state.zoom = 1.1;
    loadOil(errand);
    lightBeacon(errand, world.beacons[0], clock);
    state.toasts = [{ text: 'The road forks at the plaza — the next beacon is marked on the minimap', age: 0.6 }];
  } else if (name === 'row') {
    // Rowing the harbor bay: the skiff on the water, the dock and the oil cart on the shore.
    if (player.skiff) {
      player.x = player.skiff.x;
      player.y = player.skiff.y;
      player.dirX = 1;
      player.dirY = 0.2;
      player.facing = 'right';
      mountBoat(player);
      state.camera.x = player.x - 40;
      state.camera.y = player.y - 30;
    } else {
      placeNear(state, lm('harbor'), 80, 90);
    }
    clock.seconds = 330;
    state.zoom = 1.35;
    loadOil(errand);
    lightBeacon(errand, world.beacons[0], clock);
    state.toasts = [{ text: 'The oars carry you where the road cannot', age: 0.5 }];
  } else if (name === 'beacon') {
    const beacon = world.beacons[1];
    snapToOpen(state, beacon.tx, beacon.ty + 2);
    player.facing = 'up';
    player.dirY = -1;
    clock.seconds = 408;
    state.zoom = 1.45;
    loadOil(errand);
    lightBeacon(errand, beacon, clock);
    lightBeacon(errand, world.beacons[0], clock);
    state.toasts = [{ text: 'Orchard Watch lit. 2/5 beacons burning.', age: 0.4 }];
  } else if (name === 'map') {
    placeNear(state, lm('bridge'), 40, 30);
    mountBike(player);
    clock.seconds = 250;
    loadOil(errand);
    lightBeacon(errand, world.beacons[0], clock);
    lightBeacon(errand, world.beacons[1], clock);
    state.mapOpen = true;
  } else if (name === 'night') {
    placeNear(state, lm('lighthouse'), -40, 140);
    clock.seconds = 452;
    loadOil(errand);
    for (const b of world.beacons) lightBeacon(errand, b, clock);
    state.screen = 'won';
  } else {
    // cover: riding the coast road below the lighthouse in amber afternoon light
    snapToRoad(state, lm('lighthouse'), -150, 230);
    state.camera.y = player.y - 110;
    state.camera.x = player.x + 40;
    mountBike(player);
    player.dirX = -0.7;
    player.dirY = 0.7;
    player.facing = 'down';
    player.anim = 4.1;
    clock.seconds = 300;
    state.zoom = 1.25;
    loadOil(errand);
    lightBeacon(errand, world.beacons[0], clock);
  }
  return { screen: state.screen, best: 0 };
}
