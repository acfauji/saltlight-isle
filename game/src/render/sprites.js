// Everything that stands on the island, drawn as flat vector shapes with soft shadows: cottages
// and the lighthouse, the mill's turning sails, quarry sheds, the harbor cart, the signal beacons
// (cold stone when unlit, a burning bowl when lit), the villagers and the courier on foot or on
// her bicycle. All functions draw in world coordinates; the renderer has set the camera transform.
import { PALETTE } from '../config.js';

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Warm glow of a window or flame; `strength` 0..1 fades with the dusk. */
function glow(ctx, x, y, r, strength, color = '255, 196, 92') {
  if (strength <= 0.02) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color}, ${0.5 * strength})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A cottage: stone walls, steep thatch roof, a door and one window that glows at dusk. */
export function drawHouse(ctx, house, dusk) {
  const x = house.tx * 32;
  const y = house.ty * 32;
  const tones = ['#e8dcc4', '#d9c6a5', '#c9b393'];
  shadow(ctx, x + 32, y + 58, 40, 10);
  ctx.fillStyle = tones[house.tone];
  ctx.fillRect(x + 8, y + 18, 48, 40);
  ctx.fillStyle = 'rgba(80, 60, 40, 0.25)';
  ctx.fillRect(x + 8, y + 18, 48, 6);
  // Thatch roof.
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 22);
  ctx.lineTo(x + 32, y - 6);
  ctx.lineTo(x + 66, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a06b45';
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 20);
  ctx.lineTo(x + 32, y - 2);
  ctx.lineTo(x + 62, y + 20);
  ctx.closePath();
  ctx.fill();
  // Door and window.
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(x + 26, y + 38, 12, 20);
  ctx.fillStyle = dusk > 0.3 ? '#ffd27a' : '#7fa8b8';
  ctx.fillRect(x + 44, y + 30, 8, 8);
  glow(ctx, x + 48, y + 34, 30, dusk - 0.2);
}

/** The lighthouse: a tapering striped tower with a lantern room and a sweeping beam at dusk. */
export function drawLighthouse(ctx, landmark, dusk, time) {
  const x = landmark.x;
  const y = landmark.y;
  shadow(ctx, x + 6, y + 34, 30, 10);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 34);
  ctx.lineTo(x - 10, y - 46);
  ctx.lineTo(x + 10, y - 46);
  ctx.lineTo(x + 16, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f45';
  for (let k = 0; k < 3; k += 1) {
    const yy = y - 40 + k * 26;
    const w = 8 + k * 3;
    ctx.beginPath();
    ctx.moveTo(x - w, yy);
    ctx.lineTo(x + w, yy);
    ctx.lineTo(x + w + 1, yy + 9);
    ctx.lineTo(x - w - 1, yy + 9);
    ctx.closePath();
    ctx.fill();
  }
  // Lantern room.
  ctx.fillStyle = '#3a3630';
  ctx.fillRect(x - 11, y - 56, 22, 12);
  ctx.fillStyle = dusk > 0.2 ? '#ffe08a' : '#a8c8d0';
  ctx.fillRect(x - 7, y - 54, 14, 8);
  ctx.fillStyle = '#3a3630';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 56);
  ctx.lineTo(x, y - 68);
  ctx.lineTo(x + 13, y - 56);
  ctx.closePath();
  ctx.fill();
  glow(ctx, x, y - 50, 60, dusk);
  if (dusk > 0.25) {
    const sweep = Math.sin(time * 0.8) * 0.5;
    ctx.fillStyle = `rgba(255, 224, 138, ${0.10 * dusk})`;
    ctx.beginPath();
    ctx.moveTo(x, y - 50);
    ctx.lineTo(x + Math.cos(sweep - 0.15) * 420, y - 50 + Math.sin(sweep - 0.15) * 420);
    ctx.lineTo(x + Math.cos(sweep + 0.15) * 420, y - 50 + Math.sin(sweep + 0.15) * 420);
    ctx.closePath();
    ctx.fill();
  }
}

/** The windmill: a stone tower with four sails turning slowly. */
export function drawWindmill(ctx, landmark, time) {
  const x = landmark.x;
  const y = landmark.y;
  shadow(ctx, x + 4, y + 30, 26, 8);
  ctx.fillStyle = '#d9cdb2';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 30);
  ctx.lineTo(x - 8, y - 20);
  ctx.lineTo(x + 8, y - 20);
  ctx.lineTo(x + 14, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 20);
  ctx.lineTo(x, y - 30);
  ctx.lineTo(x + 10, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(x - 4, y + 12, 8, 18);
  const spin = time * 0.6;
  ctx.save();
  ctx.translate(x, y - 22);
  ctx.rotate(spin);
  for (let k = 0; k < 4; k += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f0e6cf';
    ctx.fillRect(4, -3, 34, 6);
    ctx.fillStyle = 'rgba(90, 70, 45, 0.4)';
    for (let r = 8; r < 34; r += 6) ctx.fillRect(r, -3, 1, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath();
  ctx.arc(x, y - 22, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

/** The quarry: a cut stone face, a crane and stacked blocks. */
export function drawQuarry(ctx, landmark) {
  const x = landmark.x;
  const y = landmark.y;
  shadow(ctx, x, y + 24, 44, 10);
  ctx.fillStyle = '#7d7568';
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 24);
  ctx.lineTo(x - 30, y - 4);
  ctx.lineTo(x + 6, y - 10);
  ctx.lineTo(x + 34, y + 4);
  ctx.lineTo(x + 44, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#948c7e';
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 4);
  ctx.lineTo(x + 6, y - 10);
  ctx.lineTo(x + 2, y + 4);
  ctx.lineTo(x - 24, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d574c';
  ctx.fillRect(x - 18, y + 6, 10, 7);
  ctx.fillRect(x + 2, y + 10, 12, 8);
  ctx.fillRect(x + 18, y + 2, 8, 6);
  // Crane.
  ctx.strokeStyle = '#4a3524';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 20);
  ctx.lineTo(x + 22, y - 26);
  ctx.lineTo(x + 40, y - 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 40, y - 20);
  ctx.lineTo(x + 40, y - 8);
  ctx.stroke();
  ctx.fillStyle = '#b8a888';
  ctx.fillRect(x + 36, y - 8, 8, 6);
}

/** The harbor: the cart of whale oil, barrels and a mooring post. */
export function drawCart(ctx, cart) {
  shadow(ctx, cart.x, cart.y + 12, 20, 6);
  ctx.fillStyle = '#6b4f34';
  ctx.fillRect(cart.x - 16, cart.y - 8, 32, 16);
  ctx.fillStyle = '#8a6845';
  ctx.fillRect(cart.x - 16, cart.y - 8, 32, 5);
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath();
  ctx.arc(cart.x - 10, cart.y + 10, 5, 0, Math.PI * 2);
  ctx.arc(cart.x + 10, cart.y + 10, 5, 0, Math.PI * 2);
  ctx.fill();
  // Clay lamps piled in the cart.
  for (let k = 0; k < 3; k += 1) {
    ctx.fillStyle = '#c96f4a';
    ctx.beginPath();
    ctx.ellipse(cart.x - 8 + k * 8, cart.y - 10, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(cart.x - 8 + k * 8, cart.y - 16, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A signal beacon: a stone plinth and an iron bowl, burning when lit. */
export function drawBeacon(ctx, beacon, time) {
  const x = beacon.x;
  const y = beacon.y;
  shadow(ctx, x, y + 8, 16, 5);
  ctx.fillStyle = '#6c6459';
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 8);
  ctx.lineTo(x - 7, y - 14);
  ctx.lineTo(x + 7, y - 14);
  ctx.lineTo(x + 12, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a443c';
  ctx.fillRect(x - 10, y - 18, 20, 6);
  if (beacon.lit) {
    const flicker = 0.8 + Math.sin(time * 9 + x) * 0.12 + Math.sin(time * 23 + y) * 0.06;
    // A warm pool of light on the ground, then a bright gold core in the flame.
    const pool = ctx.createRadialGradient(x, y - 4, 0, x, y - 4, 88);
    pool.addColorStop(0, `rgba(255, 196, 100, ${0.46 * flicker})`);
    pool.addColorStop(0.35, `rgba(255, 170, 80, ${0.2 * flicker})`);
    pool.addColorStop(1, 'rgba(255, 196, 100, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 88, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, x, y - 24, 96 * flicker, 1);
    // Sparks drifting up out of the burning bowl.
    for (let k = 0; k < 5; k += 1) {
      const t = (time * 0.9 + k * 0.37 + x * 0.01) % 1;
      const sx = x + Math.sin((time + k * 1.7) * 2.1) * (5 + t * 10);
      const sy = y - 24 - t * 34;
      ctx.fillStyle = `rgba(255, 214, 130, ${(1 - t) * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 * (1 - t) + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 18);
    ctx.quadraticCurveTo(x - 10, y - 40, x, y - 52 - flicker * 8);
    ctx.quadraticCurveTo(x + 10, y - 40, x + 8, y - 18);
    ctx.closePath();
    ctx.fill();
    // A hot white core so the flame reads at a glance, even small.
    ctx.fillStyle = 'rgba(255, 248, 220, 0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 18);
    ctx.quadraticCurveTo(x - 4.5, y - 29, x, y - 34);
    ctx.quadraticCurveTo(x + 4.5, y - 29, x + 3.5, y - 18);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#33302a';
    ctx.beginPath();
    ctx.ellipse(x, y - 17, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(90, 80, 70, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y - 20, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A villager: round coat, head, and a bob as they walk. */
export function drawNpc(ctx, npc, time) {
  const bob = Math.sin(time * 4 + npc.phase) * 1.5;
  shadow(ctx, npc.x, npc.y + 8, 8, 3);
  ctx.fillStyle = '#5d7a8a';
  ctx.beginPath();
  ctx.ellipse(npc.x, npc.y + bob * 0.4, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c9a8';
  ctx.beginPath();
  ctx.arc(npc.x, npc.y - 9 + bob * 0.4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3524';
  ctx.beginPath();
  ctx.arc(npc.x, npc.y - 11 + bob * 0.4, 4.5, Math.PI, Math.PI * 2);
  ctx.fill();
}

/** The bicycle alone, parked: two wheels, frame, handlebars. */
export function drawBike(ctx, bike, angle = 0) {
  ctx.save();
  ctx.translate(bike.x, bike.y);
  ctx.rotate(angle + Math.PI / 2);
  shadow(ctx, 2, 8, 12, 4);
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -8, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 8, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#b5533c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 8);
  ctx.moveTo(0, 2);
  ctx.lineTo(8, -4);
  ctx.stroke();
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(-5, -6, 10, 3);
  ctx.restore();
}

/** The courier: walking with a satchel and scarf, or riding the bike with pedalling legs. */
export function drawPlayer(ctx, player, time) {
  const { x, y } = player;
  shadow(ctx, x, y + 9, 9, 3.5);
  const step = Math.sin(player.anim * Math.PI * 2);
  if (player.boating) {
    // Seated at the oars: a low body and a head, no legs swinging.
    ctx.fillStyle = '#6fb0b6';
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0d3b0';
    ctx.beginPath();
    ctx.arc(x, y - 10, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a342c';
    ctx.beginPath();
    ctx.arc(x, y - 12, 4.3, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    return;
  }
  if (player.mounted) {
    // Wheels.
    ctx.strokeStyle = '#2e2a24';
    ctx.lineWidth = 2.4;
    const wheel = (dy) => {
      ctx.beginPath();
      ctx.arc(x + dy, y + 7, 7, 0, Math.PI * 2);
      ctx.stroke();
    };
    wheel(-10);
    wheel(10);
    // Frame.
    ctx.strokeStyle = '#b5533c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 7);
    ctx.lineTo(x, y - 2);
    ctx.lineTo(x + 10, y + 7);
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x - 2, y + 7);
    ctx.stroke();
    // Rider: leaning body, head, scarf streaming behind. Amber coat reads at thumbnail size.
    ctx.fillStyle = '#d98a3c';
    ctx.strokeStyle = 'rgba(18, 30, 32, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x - step * 2, y - 8, 5.5, 7.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8c9a8';
    ctx.beginPath();
    ctx.arc(x + 1, y - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b2620';
    ctx.beginPath();
    ctx.arc(x + 1, y - 18, 4.6, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    // Scarf.
    ctx.fillStyle = '#3f8f9a';
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 13);
    ctx.quadraticCurveTo(x - 10, y - 14 + step * 2, x - 16, y - 10 + step * 3);
    ctx.quadraticCurveTo(x - 10, y - 10 + step * 2, x - 1, y - 11);
    ctx.fill();
    // Legs pedalling.
    ctx.strokeStyle = '#3a3630';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 1, y + 1);
    ctx.lineTo(x - 2 + step * 4, y + 6);
    ctx.moveTo(x + 1, y + 1);
    ctx.lineTo(x + 2 - step * 4, y + 6);
    ctx.stroke();
  } else {
    // Walking: legs scissor, body bobs, satchel swings.
    ctx.strokeStyle = '#3a3630';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 1);
    ctx.lineTo(x - 2 + step * 4, y + 8);
    ctx.moveTo(x + 2, y + 1);
    ctx.lineTo(x + 2 - step * 4, y + 8);
    ctx.stroke();
    const bob = Math.abs(step) * 1.2;
    ctx.fillStyle = '#3f6f74';
    ctx.beginPath();
    ctx.ellipse(x, y - 4 - bob, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 3 - bob, 3.5, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c9a8';
    ctx.beginPath();
    ctx.arc(x, y - 12 - bob, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2620';
    ctx.beginPath();
    ctx.arc(x, y - 14 - bob, 4.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#e0a13c';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 8 - bob);
    ctx.lineTo(x - 9 - step * 2, y - 6 - bob);
    ctx.lineTo(x - 4, y - 5 - bob);
    ctx.fill();
  }
}

/** A sailing boat moored in the harbor, rocking gently. */
export function drawBoat(ctx, x, y, time) {
  const rock = Math.sin(time * 0.8) * 2;
  ctx.fillStyle = 'rgba(15, 40, 50, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 8, 26, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5236';
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 2 + rock);
  ctx.quadraticCurveTo(x, y + 10 + rock, x + 24, y - 2 + rock);
  ctx.lineTo(x + 18, y - 8 + rock);
  ctx.lineTo(x - 18, y - 8 + rock);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3524';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 6 + rock);
  ctx.lineTo(x, y - 40 + rock);
  ctx.stroke();
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 38 + rock);
  ctx.lineTo(x + 20, y - 14 + rock);
  ctx.lineTo(x + 2, y - 10 + rock);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(x, y - 42 + rock, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

/** A beach starfish: five coral arms, bobbing and turning a little in the sand. */
export function drawStarfish(ctx, item, time) {
  const x = item.x;
  const y = item.y + Math.sin(time * 2 + item.phase) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.7 + item.phase) * 0.18);
  ctx.fillStyle = 'rgba(255, 176, 120, 0.30)';
  ctx.beginPath();
  ctx.arc(0, 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2683f';
  ctx.strokeStyle = 'rgba(110, 36, 18, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 0; k < 5; k += 1) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
    const b = a - Math.PI / 5;
    const px = Math.cos(a) * 7;
    const py = Math.sin(a) * 7 + 1;
    const qx = Math.cos(b) * 2.8;
    const qy = Math.sin(b) * 2.8 + 1;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    ctx.lineTo(qx, qy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 222, 190, 0.8)';
  ctx.beginPath();
  ctx.arc(0, 1, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A gull wheeling over the isle: one slow flapping stroke. */
export function drawGull(ctx, x, y, phase, time) {
  const flap = Math.sin(time * 3.2 + phase) * 0.35 + 0.35;
  ctx.strokeStyle = 'rgba(240, 238, 230, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + flap * 4);
  ctx.quadraticCurveTo(x - 4, y - 3 - flap * 2, x, y);
  ctx.quadraticCurveTo(x + 4, y - 3 - flap * 2, x + 9, y + flap * 4);
  ctx.stroke();
}

/** The harbor rowboat: a small hull, a bench and two oars, rocking gently on the water. */
export function drawSkiff(ctx, skiff, time) {
  const rock = Math.sin(time * 1.1 + skiff.x * 0.02) * 1.6;
  ctx.save();
  ctx.translate(skiff.x, skiff.y + rock);
  ctx.rotate(skiff.angle || 0);
  // Water it sits in: a soft dark press and two fading ripple rings.
  ctx.fillStyle = 'rgba(15, 40, 50, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 240, 236, 0.22)';
  ctx.lineWidth = 1.2;
  for (const [rx, a] of [[24, 0.2], [31, 0.12]]) {
    ctx.globalAlpha = a + Math.sin(time * 1.4 + rx) * 0.04;
    ctx.beginPath();
    ctx.ellipse(0, 2, rx, rx * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Hull, pointed at both ends.
  ctx.beginPath();
  ctx.moveTo(-17, 0);
  ctx.quadraticCurveTo(-6, -8, 8, -7);
  ctx.quadraticCurveTo(16, -5, 18, 0);
  ctx.quadraticCurveTo(16, 5, 8, 7);
  ctx.quadraticCurveTo(-6, 8, -17, 0);
  ctx.fillStyle = '#8f6039';
  ctx.fill();
  ctx.strokeStyle = '#2e2114';
  ctx.lineWidth = 2;
  ctx.stroke();
  // A pale rim so the hull reads against dark water.
  ctx.strokeStyle = 'rgba(240, 226, 200, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-14, -1.5);
  ctx.quadraticCurveTo(-4, -6.5, 8, -5.5);
  ctx.stroke();
  // Bench.
  ctx.fillStyle = '#b08a54';
  ctx.fillRect(-3, -6, 4, 12);
  // Oars over the water.
  ctx.strokeStyle = '#5d452c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.lineTo(-8, -12);
  ctx.moveTo(2, 4);
  ctx.lineTo(-8, 12);
  ctx.stroke();
  ctx.restore();
}
