// The renderer: one entry, draw(state), which paints the world under the camera, the light tint
// of the hour, then whichever layer is on top (map, HUD, title, pause, victory, nightfall).
// The canvas is the fixed logical frame; CSS stretches it to the window.
import { PALETTE, VIEW } from '../config.js';
import { T } from '../world/worldgen.js';
import { drawTerrain } from './terrain.js';
import { drawBeacon, drawBike, drawBoat, drawCart, drawGull, drawHouse, drawLighthouse, drawNpc, drawPlayer, drawQuarry, drawSkiff, drawStarfish, drawWindmill } from './sprites.js';
import { drawHud, drawPause, drawTitle, drawWin, drawNightfall, drawDuskWarning } from './hud.js';
import { drawMapScreen, drawMinimap } from './minimap.js';
import { lightTint } from '../systems/time.js';

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  return { ctx, canvas };
}

/** Paint the whole frame. `state` carries the world, camera, actors and the screen to show. */
export function render(ctx, state, assets) {
  const { world, camera, player, npcs, beacons, errand, clock, toasts, nearest, screen, best, time, mapOpen, starfish = [], found = 0 } = state;
  const dusk = Math.min(1, Math.max(0, (clock.seconds / 480 - 0.5) * 2));

  ctx.fillStyle = PALETTE.deepWater;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  const zoom = state.zoom ?? 1;
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);
  drawTerrain(ctx, world, camera, time);

  // Finds lying on the sand, under everything that stands.
  for (const item of starfish) if (!item.taken) drawStarfish(ctx, item, time);

  // Collect everything standing on the island, then draw far to near by its feet's y.
  const actors = [];
  const at = (y, draw) => actors.push({ y, draw });

  for (const house of world.houses) at((house.ty + 2) * 32, () => drawHouse(ctx, house, dusk));
  const lm = (id) => world.landmarks.find((l) => l.id === id);
  if (lm('lighthouse')) at(lm('lighthouse').y + 40, () => drawLighthouse(ctx, lm('lighthouse'), dusk, time));
  if (lm('windmill')) at(lm('windmill').y + 30, () => drawWindmill(ctx, lm('windmill'), time));
  if (lm('quarry')) at(lm('quarry').y + 24, () => drawQuarry(ctx, lm('quarry')));
  const harbor = lm('harbor');
  if (harbor) {
    // Moored boats go on actual water, never parked on the sand.
    const waterNear = (x, y) => {
      const tx0 = Math.floor(x / 32);
      const ty0 = Math.floor(y / 32);
      for (let r = 0; r < 8; r += 1) {
        for (let dy = -r; dy <= r; dy += 1) {
          for (let dx = -r; dx <= r; dx += 1) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const tx = tx0 + dx;
            const ty = ty0 + dy;
            if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) continue;
            const code = world.tiles[ty * world.cols + tx];
            if (code === T.WATER || code === T.SHALLOW) return { x: (tx + 0.5) * 32, y: (ty + 0.5) * 32 };
          }
        }
      }
      return null;
    };
    const b1 = waterNear(harbor.x + 90, harbor.y - 40);
    const b2 = waterNear(harbor.x - 120, harbor.y + 10);
    if (b1) at(b1.y + 20, () => drawBoat(ctx, b1.x, b1.y, time));
    if (b2) at(b2.y + 10, () => drawBoat(ctx, b2.x, b2.y, time + 3));
  }
  at(errand.cart.y, () => drawCart(ctx, errand.cart));
  for (const b of beacons) at(b.y, () => drawBeacon(ctx, b, time));
  for (const npc of npcs) at(npc.y, () => drawNpc(ctx, npc, time));
  if (player.skiff && !player.boating) at(player.skiff.y, () => drawSkiff(ctx, player.skiff, time));
  if (!player.mounted) at(player.bike.y, () => drawBike(ctx, player.bike, player.bike.angle));
  if (player.boating && player.skiff) at(player.y - 1, () => drawSkiff(ctx, player.skiff, time));
  at(player.y, () => drawPlayer(ctx, player, time));

  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();

  // The lamp on the courier's back while the oil lasts: a small warm light that rides along.
  if (errand.oil > 0 && errand.phase !== 'done') {
    const flick = 0.75 + Math.sin(time * 11) * 0.15;
    const lx = player.x + 9;
    const ly = player.y - 10;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 40);
    g.addColorStop(0, `rgba(255, 200, 110, ${0.65 * flick})`);
    g.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c96f4a';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 3.2, 2.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gulls wheeling above the isle: pure ambience, drawn over everything in the world.
  const hub = world.landmarks[Math.floor(world.landmarks.length / 2)];
  for (let k = 0; k < 4; k += 1) {
    const ang = time * 0.1 + k * 1.9;
    const gx = hub.x + Math.cos(ang) * (260 + k * 70);
    const gy = hub.y - 180 + Math.sin(ang * 1.3) * (40 + k * 12);
    drawGull(ctx, gx, gy, k * 1.3, time);
  }
  ctx.restore();

  // The hour's light, then a soft vignette.
  const tint = lightTint(clock);
  ctx.fillStyle = tint.color;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (dusk > 0) {
    ctx.fillStyle = `rgba(40, 24, 60, ${0.25 * dusk})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(10, 10, 16, 0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Layers on top.
  if (screen === 'title') {
    drawTitle(ctx, best);
  } else if (screen === 'play' || screen === 'map') {
    if (mapOpen) {
      drawMapScreen(ctx, assets.minimap, player, beacons, assets.next);
    } else {
      drawMinimap(ctx, assets.minimap, player, beacons, assets.next);
      drawHud(ctx, { errand, clock, toasts, nearest, player, found });
      drawDuskWarning(ctx, clock);
    }
  } else if (screen === 'paused') {
    drawHud(ctx, { errand, clock, toasts, nearest, player, found });
    drawPause(ctx);
  } else if (screen === 'won') {
    drawHud(ctx, { errand, clock, toasts, nearest, player, found });
    drawWin(ctx, errand.finishedAt ?? clock.seconds, best);
  } else if (screen === 'nightfall') {
    drawHud(ctx, { errand, clock, toasts, nearest, player, found });
    drawNightfall(ctx, errand.lit, errand.total);
  }
}
