// The camera: follows the courier with a soft spring and a look-ahead in the direction of travel,
// clamped to the island so the view never shows the void past the map's edge.
import { CAMERA, TILE, VIEW, WORLD } from '../config.js';

export function createCamera(x, y) {
  return { x, y, targetX: x, targetY: y };
}

export function updateCamera(camera, player, dt) {
  const ahead = CAMERA.lookAhead;
  camera.targetX = player.x + (player.dirX || 0) * ahead;
  camera.targetY = player.y + (player.dirY || 0) * ahead;
  const k = 1 - Math.pow(1 - CAMERA.lerp, dt * 60);
  camera.x += (camera.targetX - camera.x) * k;
  camera.y += (camera.targetY - camera.y) * k;
  const halfW = VIEW.width / 2;
  const halfH = VIEW.height / 2;
  camera.x = Math.max(halfW, Math.min(WORLD.cols * TILE - halfW, camera.x));
  camera.y = Math.max(halfH, Math.min(WORLD.rows * TILE - halfH, camera.y));
}
