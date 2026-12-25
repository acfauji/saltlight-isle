// Paints the island: sea with drifting wave lines, foam along the shore, sand with shells,
// grass with heather and flowers, forest crowns, rock and road. Only the tiles in view are drawn
// each frame; a small island image is baked once for the minimap and the map screen.
import { PALETTE, TILE, VIEW } from '../config.js';
import { T } from '../world/worldgen.js';

const TILE_COLOR = {
  [T.DEEP]: PALETTE.deepWater,
  [T.WATER]: PALETTE.water,
  [T.SHALLOW]: PALETTE.shallow,
  [T.SAND]: PALETTE.sand,
  [T.GRASS]: PALETTE.grass,
  [T.MEADOW]: PALETTE.meadow,
  [T.FOREST]: PALETTE.forest,
  [T.ROCK]: PALETTE.rock,
  [T.CLIFF]: PALETTE.cliff,
  [T.ROAD]: PALETTE.road,
  [T.TRAIL]: PALETTE.trail,
  [T.PLAZA]: PALETTE.plaza,
  [T.DOCK]: '#8a6f4d',
};

/** Stable per-tile hash for detail placement. */
function h(x, y, salt) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1447);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function code(world, x, y) {
  if (x < 0 || y < 0 || x >= world.cols || y >= world.rows) return T.DEEP;
  return world.tiles[y * world.cols + x];
}

/** Draw one tile's ground colour and its small details. */
function drawTile(ctx, world, tx, ty, px, py, time) {
  const t = code(world, tx, ty);
  ctx.fillStyle = TILE_COLOR[t];
  ctx.fillRect(px, py, TILE + 1, TILE + 1);

  if (t <= T.SHALLOW) {
    // Sea: wave dashes drift with the clock; depth bands darken offshore.
    const depth = t === T.DEEP ? 0.35 : t === T.WATER ? 0.18 : 0;
    if (depth > 0) {
      ctx.fillStyle = `rgba(6, 30, 40, ${depth})`;
      ctx.fillRect(px, py, TILE, TILE);
    }
    const w = h(tx, ty, 3);
    if (w > 0.4) {
      const drift = (time * 8 + w * 40) % TILE;
      ctx.strokeStyle = t === T.SHALLOW ? 'rgba(220, 245, 240, 0.35)' : 'rgba(180, 220, 225, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 4 + drift * 0.2, py + 8 + w * 14);
      ctx.quadraticCurveTo(px + 14 + drift * 0.2, py + 6 + w * 14, px + 24 + drift * 0.2, py + 8 + w * 14);
      ctx.stroke();
    }
    // Foam on the edge of land, as broken dashes so the coast never reads as a ruler edge.
    const edgeN = code(world, tx, ty - 1) > T.SHALLOW;
    const edgeS = code(world, tx, ty + 1) > T.SHALLOW;
    const edgeW = code(world, tx - 1, ty) > T.SHALLOW;
    const edgeE = code(world, tx + 1, ty) > T.SHALLOW;
    if (edgeN || edgeS || edgeW || edgeE) {
      const phase = h(tx, ty, 5) * 10;
      ctx.strokeStyle = 'rgba(235, 250, 245, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5 + phase * 0.4, 4 + phase * 0.3]);
      ctx.beginPath();
      if (edgeN) { ctx.moveTo(px, py + 1.5); ctx.lineTo(px + TILE, py + 1.5); }
      if (edgeS) { ctx.moveTo(px, py + TILE - 1.5); ctx.lineTo(px + TILE, py + TILE - 1.5); }
      if (edgeW) { ctx.moveTo(px + 1.5, py); ctx.lineTo(px + 1.5, py + TILE); }
      if (edgeE) { ctx.moveTo(px + TILE - 1.5, py); ctx.lineTo(px + TILE - 1.5, py + TILE); }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    return;
  }

  const v = h(tx, ty, 7);
  if (t === T.SAND) {
    ctx.fillStyle = v > 0.5 ? PALETTE.sandDark : 'rgba(255,255,255,0.06)';
    for (let k = 0; k < 3; k += 1) {
      const sx = px + h(tx, ty, 10 + k) * TILE;
      const sy = py + h(tx, ty, 20 + k) * TILE;
      ctx.fillRect(sx, sy, 2, 2);
    }
    if (v > 0.9) {
      ctx.fillStyle = '#f0e2c0';
      ctx.beginPath();
      ctx.arc(px + 16, py + 16, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === T.GRASS || t === T.MEADOW) {
    ctx.strokeStyle = t === T.MEADOW ? 'rgba(70, 96, 46, 0.45)' : 'rgba(60, 88, 42, 0.5)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 4; k += 1) {
      const sx = px + 3 + h(tx, ty, 30 + k) * (TILE - 6);
      const sy = py + 5 + h(tx, ty, 40 + k) * (TILE - 10);
      ctx.beginPath();
      ctx.moveTo(sx, sy + 3);
      ctx.lineTo(sx + 1.5, sy);
      ctx.stroke();
    }
    if (t === T.MEADOW && v > 0.72) {
      ctx.fillStyle = ['#e8d06a', '#d98fb3', '#e8e2d0'][Math.floor(v * 3) % 3];
      ctx.beginPath();
      ctx.arc(px + 8 + v * 14, py + 10 + v * 12, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === T.FOREST) {
    // A soft mossy base rather than a hard dark square: a lone forest tile must not read as a
    // stamp, so the base is translucent and the crowns overhang the tile's edges.
    ctx.fillStyle = 'rgba(58, 88, 54, 0.5)';
    ctx.fillRect(px, py, TILE, TILE);
    // Crowns of varied size and offset, and now and then a clearing, so the wood does not
    // read as a repeating stamp.
    const crowns = h(tx, ty, 11);
    const count = crowns < 0.18 ? 0 : crowns < 0.7 ? 1 : 2;
    for (let k = 0; k < count; k += 1) {
      const hv = h(tx, ty, 13 + k);
      const r = 12 + hv * 9;
      const cx = px + 8 + h(tx, ty, 17 + k) * (TILE - 16);
      const cy = py + 8 + h(tx, ty, 23 + k) * (TILE - 16);
      ctx.fillStyle = 'rgba(24, 40, 24, 0.85)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ['#4e7345', '#5a7f4c', '#678a52'][Math.floor(hv * 3)];
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(170, 200, 130, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, cy - r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === T.ROCK || t === T.CLIFF) {
    ctx.fillStyle = v > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(40, 36, 30, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px + 6 + v * 8, py + 4);
    ctx.lineTo(px + 10 + v * 10, py + 18);
    ctx.lineTo(px + 8 + v * 12, py + 28);
    ctx.stroke();
    if (t === T.CLIFF) {
      ctx.fillStyle = 'rgba(20, 18, 14, 0.35)';
      ctx.fillRect(px, py + TILE - 10, TILE, 10);
    }
  } else if (t === T.ROAD || t === T.PLAZA || t === T.DOCK) {
    ctx.fillStyle = 'rgba(90, 70, 45, 0.25)';
    for (let k = 0; k < 4; k += 1) {
      const sx = px + h(tx, ty, 50 + k) * TILE;
      const sy = py + h(tx, ty, 60 + k) * TILE;
      ctx.fillRect(sx, sy, 3, 2);
    }
    const openN = code(world, tx, ty - 1) !== t && code(world, tx, ty - 1) > T.SHALLOW;
    const openS = code(world, tx, ty + 1) !== t && code(world, tx, ty + 1) > T.SHALLOW;
    if (openN) {
      ctx.fillStyle = PALETTE.roadEdge;
      ctx.fillRect(px, py, TILE, 3);
    }
    if (openS) {
      ctx.fillStyle = PALETTE.roadEdge;
      ctx.fillRect(px, py + TILE - 3, TILE, 3);
    }
    if (t === T.DOCK) {
      ctx.strokeStyle = 'rgba(50, 36, 20, 0.5)';
      ctx.lineWidth = 1;
      for (let k = 0; k < 4; k += 1) {
        ctx.beginPath();
        ctx.moveTo(px, py + k * 8 + 2);
        ctx.lineTo(px + TILE, py + k * 8 + 2);
        ctx.stroke();
      }
    }
  } else if (t === T.TRAIL) {
    ctx.fillStyle = 'rgba(120, 96, 62, 0.4)';
    for (let k = 0; k < 3; k += 1) ctx.fillRect(px + h(tx, ty, 70 + k) * (TILE - 6), py + h(tx, ty, 80 + k) * (TILE - 4), 4, 3);
  }
}

/** A baked top-down image of the island for the minimap and map screen, at `px` per tile. */
export function bakeIslandImage(world, px = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = world.cols * px;
  canvas.height = world.rows * px;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const t = world.tiles[y * world.cols + x];
      let color = TILE_COLOR[t];
      if (t === T.FOREST) color = '#43653f';
      if (t === T.CLIFF) color = '#5d564b';
      if (t === T.DOCK) color = '#9c7c50';
      ctx.fillStyle = color;
      ctx.fillRect(x * px, y * px, px, px);
    }
  }
  return { canvas, px };
}

/** Draw every visible tile for the current camera. */
export function drawTerrain(ctx, world, camera, time) {
  const left = camera.x - VIEW.width / 2;
  const top = camera.y - VIEW.height / 2;
  const x0 = Math.max(0, Math.floor(left / TILE) - 1);
  const y0 = Math.max(0, Math.floor(top / TILE) - 1);
  const x1 = Math.min(world.cols - 1, Math.ceil((left + VIEW.width) / TILE) + 1);
  const y1 = Math.min(world.rows - 1, Math.ceil((top + VIEW.height) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      drawTile(ctx, world, tx, ty, tx * TILE, ty * TILE, time);
    }
  }
}
