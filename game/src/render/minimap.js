// The two maps: a round minimap in the corner during play, and the full parchment map on M. Both
// are drawn from the same baked island image the terrain came from, so the map always matches
// the world; landmarks, beacons and the courier's own arrow sit on top.
import { PALETTE, VIEW } from '../config.js';

const MINI = { radius: 84, margin: 26, zoom: 0.9 };

export function createMinimap(world, island) {
  return { world, island };
}

/** Screen-space centre of the round minimap. */
export function minimapCenter() {
  return { x: VIEW.width - MINI.margin - MINI.radius, y: VIEW.height - MINI.margin - MINI.radius };
}

function landmarkDot(ctx, landmark, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3a3126';
  const g = landmark.glyph;
  if (g === 'tower') {
    ctx.fillRect(-2, -8, 4, 10);
    ctx.beginPath();
    ctx.arc(0, -10, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (g === 'home') {
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-3, 0, 6, 4);
  } else if (g === 'mill') {
    ctx.beginPath();
    ctx.moveTo(-3, 4);
    ctx.lineTo(0, -4);
    ctx.lineTo(3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-1, -8, 2, 5);
  } else if (g === 'pick') {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#3a3126';
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.quadraticCurveTo(0, -8, 4, -4);
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();
  } else if (g === 'tree') {
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1, 2, 2, 3);
  } else if (g === 'bridge') {
    ctx.fillRect(-6, 0, 12, 2);
    ctx.fillRect(-5, -3, 2, 3);
    ctx.fillRect(3, -3, 2, 3);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1, -6, 2, 6);
  }
  ctx.restore();
}

/** The round minimap: island image cropped around the courier, beacons, the next route. */
export function drawMinimap(ctx, minimap, player, beacons, next) {
  const { radius } = MINI;
  const c = minimapCenter();
  const { island } = minimap;
  const scale = MINI.zoom * 0.55;

  ctx.save();
  ctx.beginPath();
  ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.water;
  ctx.fill();
  ctx.clip();
  // The island, drawn so the courier sits at the centre.
  const px = player.x / 32 * island.px;
  const py = player.y / 32 * island.px;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(island.canvas, c.x - px * scale, c.y - py * scale, island.canvas.width * scale, island.canvas.height * scale);

  // Beacons: a ring when unlit, a filled sun when burning; the next one pulses.
  for (const b of beacons) {
    const bx = c.x + (b.x / 32 * island.px - px) * scale;
    const by = c.y + (b.y / 32 * island.px - py) * scale;
    ctx.fillStyle = b.lit ? '#ffcf6e' : '#f2ecda';
    ctx.strokeStyle = '#3a3126';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, b === next ? 3.4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (b === next) {
      const pulse = 0.5 + Math.sin(performance.now() / 300) * 0.5;
      ctx.strokeStyle = `rgba(255, 207, 110, ${0.25 + pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Landmark dots, tiny.
  for (const l of minimap.world.landmarks) {
    const lx = c.x + (l.x / 32 * island.px - px) * scale;
    const ly = c.y + (l.y / 32 * island.px - py) * scale;
    landmarkDot(ctx, l, lx, ly, 0.7);
  }
  // The courier: an arrow showing facing.
  ctx.fillStyle = '#b5533c';
  ctx.strokeStyle = '#fff8ea';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Rim and compass.
  ctx.strokeStyle = 'rgba(240, 230, 210, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c.x, c.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20, 16, 12, 0.55)';
  ctx.beginPath();
  ctx.arc(c.x, c.y - radius, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2ecda';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', c.x, c.y - radius + 1);
}

/** The full-screen map on M: the island on parchment, every landmark named, beacons and route. */
export function drawMapScreen(ctx, minimap, player, beacons, next) {
  ctx.fillStyle = 'rgba(24, 20, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Layout: a header row for the title and hint, the sheet in the middle, a legend row below.
  const pad = 46;
  const headerH = 64;
  const footerH = 26;
  const w = VIEW.width - pad * 2;
  const h = VIEW.height - headerH - footerH - 44;
  const { island } = minimap;
  const scale = Math.min(w / island.canvas.width, h / island.canvas.height);
  const iw = island.canvas.width * scale;
  const ih = island.canvas.height * scale;
  const ox = (VIEW.width - iw) / 2;
  const oy = headerH + 22 + (h - ih) / 2;

  // Parchment sheet.
  ctx.fillStyle = '#e9dcbd';
  ctx.fillRect(ox - 26, oy - 26, iw + 52, ih + 52);
  ctx.strokeStyle = '#8a7450';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 18, oy - 18, iw + 36, ih + 36);

  // The island, tinted to ink on parchment.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.drawImage(island.canvas, ox, oy, iw, ih);
  ctx.restore();
  ctx.fillStyle = 'rgba(233, 220, 189, 0.45)';
  ctx.fillRect(ox, oy, iw, ih);

  const toMap = (wx, wy) => ({ x: ox + (wx / 32) * (island.px * scale), y: oy + (wy / 32) * (island.px * scale) });

  // Route: a dashed line from the courier to the next beacon, then beacon to beacon.
  if (next) {
    const from = toMap(player.x, player.y);
    const to = toMap(next.x, next.y);
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(120, 46, 30, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo((from.x + to.x) / 2 + 30, (from.y + to.y) / 2 - 30, to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmarks with names: a halo behind each label, nudged to avoid overlapping another label,
  // a beacon marker or the courier's own arrow.
  ctx.textAlign = 'center';
  const placed = [];
  const beaconPts = beacons.map((b) => toMap(b.x, b.y));
  for (const p of beaconPts) placed.push({ x: p.x - 8, y: p.y - 8, w: 16, h: 16 });
  const me = toMap(player.x, player.y);
  placed.push({ x: me.x - 18, y: me.y - 8, w: 36, h: 30 });
  for (const l of minimap.world.landmarks) {
    const p = toMap(l.x, l.y);
    ctx.fillStyle = '#e9dcbd';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a4a32';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    landmarkDot(ctx, l, p.x, p.y, 1);
    ctx.font = 'italic 13px Georgia, serif';
    const tw = ctx.measureText(l.name).width;
    let ly = p.y - 14;
    for (const offset of [-14, 26, -30, 42, -46, 58]) {
      ly = p.y + offset;
      const box = { x: p.x - tw / 2 - 3, y: ly - 12, w: tw + 6, h: 15 };
      if (!placed.some((q) => box.x < q.x + q.w && box.x + box.w > q.x && box.y < q.y + q.h && box.y + box.h > q.y)) {
        placed.push(box);
        break;
      }
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e9dcbd';
    ctx.strokeText(l.name, p.x, ly);
    ctx.fillStyle = '#3a3126';
    ctx.fillText(l.name, p.x, ly);
  }

  // Beacons: lit ones golden, unlit dark with their number, each on a parchment rim so it
  // reads over a landmark icon.
  beacons.forEach((b, k) => {
    const p = beaconPts[k];
    ctx.fillStyle = '#e9dcbd';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.lit ? '#c98a2b' : '#5a4a32';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7efdd';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(String(k + 1), p.x, p.y + 3.5);
  });

  // The courier, on a parchment halo so the marker stays legible among the icons.
  ctx.fillStyle = '#e9dcbd';
  ctx.beginPath();
  ctx.arc(me.x, me.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.arc(me.x, me.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff8ea';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = 'italic 13px Georgia, serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e9dcbd';
  ctx.strokeText('you', me.x, me.y + 18);
  ctx.fillStyle = '#3a3126';
  ctx.fillText('you', me.x, me.y + 18);

  // Title and legend, each in its own row clear of the sheet.
  ctx.textAlign = 'left';
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillStyle = '#f2ecda';
  ctx.fillText('Saltlight Isle', pad, 38);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#c9bda6';
  ctx.fillText('M or Tab to close  ·  the dashed line leads to your next beacon', pad, 56);
  ctx.fillText('◉ beacon (lit golden)   ▲ your route   ✦ landmarks named on the sheet', pad, VIEW.height - 12);
}
