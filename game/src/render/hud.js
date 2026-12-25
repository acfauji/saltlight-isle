// The courier's own layer over the world: the objective card and beacon pips, the day dial,
// control hints, floating toasts, the "press E" prompt, and the title, pause, victory and
// nightfall screens. Everything here draws in the fixed 1280x720 logical frame.
import { DAY, FONT, FONT_UI, PALETTE, VIEW } from '../config.js';
import { clockLabel, dayProgress, secondsLeft } from '../systems/time.js';
import { objectiveText } from '../systems/quests.js';

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 230, 210, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function beaconPip(ctx, x, y, lit) {
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  if (lit) {
    ctx.fillStyle = PALETTE.lantern;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(240, 230, 210, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

/** The sun/moon dial: a half-circle arc with the sun riding it by the hour. */
function drawDayDial(ctx, clock, x, y) {
  const r = 34;
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 230, 210, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, Math.PI * 2);
  ctx.stroke();
  const p = dayProgress(clock);
  const angle = Math.PI + p * Math.PI;
  const sx = x + Math.cos(angle) * r;
  const sy = y + Math.sin(angle) * r;
  ctx.fillStyle = p > 0.82 ? '#cfd8e8' : PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 207, 110, 0.25)';
  ctx.beginPath();
  ctx.arc(sx, sy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(clockLabel(clock), x, y + 4);
  const left = secondsLeft(clock);
  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = left < 60 ? '#e88b6a' : PALETTE.muted;
  ctx.fillText(left < 60 ? 'night falls!' : `${Math.floor(left / 60)}m of light`, x, y + 22);
  ctx.restore();
}

/** The play HUD. `state`: { errand, clock, toasts, nearest, player }. */
export function drawHud(ctx, state) {
  const { errand, clock, toasts, nearest, player } = state;

  // Objective card, top left.
  panel(ctx, 20, 20, 330, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.fillText('THE BEACON ERRAND', 38, 44);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 19px ${FONT}`;
  ctx.fillText(objectiveText(errand), 38, 70);
  for (let k = 0; k < errand.total; k += 1) beaconPip(ctx, 44 + k * 22, 92, k < errand.lit);
  if (errand.phase === 'deliver') {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT_UI}`;
    ctx.fillText(`oil: ${errand.oil}`, 168, 96);
  }
  if (state.found > 0) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `600 12px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(`★ ${state.found}`, 332, 96);
    ctx.textAlign = 'left';
  }

  // Day dial, top right.
  panel(ctx, VIEW.width - 118, 20, 98, 92);
  drawDayDial(ctx, clock, VIEW.width - 69, 78);

  // Control hint, bottom left: the strip is sized to the words it holds.
  const hint = player && player.boating
    ? 'WASD / arrows row  ·  E step ashore  ·  M map  ·  P pause'
    : 'WASD / arrows ride  ·  E interact  ·  Shift sprint  ·  M map  ·  P pause';
  ctx.font = `13px ${FONT_UI}`;
  const hintWidth = ctx.measureText(hint).width + 28;
  ctx.fillStyle = 'rgba(20, 16, 12, 0.6)';
  ctx.beginPath();
  ctx.roundRect(20, VIEW.height - 48, hintWidth, 30, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(hint, 34, VIEW.height - 28);

  // Interact prompt above the courier.
  if (nearest) {
    const label =
      nearest.type === 'bike'
        ? 'E  ride'
        : nearest.type === 'beacon'
          ? nearest.beacon.lit
            ? `${nearest.beacon.name} burns`
            : 'E  light beacon'
          : nearest.type === 'cart'
            ? 'E  load oil'
            : nearest.type === 'boat'
              ? player && player.boating
                ? 'E  step ashore'
                : 'E  take the oars'
              : `E  talk to ${nearest.npc.name}`;
    ctx.font = `600 13px ${FONT_UI}`;
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(20, 16, 12, 0.82)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, VIEW.height - 118, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(label, VIEW.width / 2, VIEW.height - 99);
  }

  // Toasts stack up from the bottom centre.
  ctx.textAlign = 'center';
  toasts.forEach((toast, k) => {
    const age = toast.age;
    const alpha = Math.min(1, age * 3, (4.5 - age) * 1.2);
    if (alpha <= 0) return;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `italic 16px ${FONT}`;
    const w = ctx.measureText(toast.text).width + 30;
    const y = VIEW.height - 170 - k * 40;
    ctx.fillStyle = 'rgba(24, 20, 15, 0.8)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, y, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#f3e6c8';
    ctx.fillText(toast.text, VIEW.width / 2, y + 20);
    ctx.globalAlpha = 1;
  });
}

/** The title card: the island's name over the sea, and how to start. */
export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(14, 26, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `italic 64px ${FONT}`;
  ctx.fillText('Saltlight Isle', VIEW.width / 2, VIEW.height / 2 - 30);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('An open-world courier ride: light the five beacons before nightfall.', VIEW.width / 2, VIEW.height / 2 + 8);
  const pulse = 0.6 + Math.sin(performance.now() / 400) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `600 18px ${FONT_UI}`;
  ctx.fillText('press Enter or Space to ride', VIEW.width / 2, VIEW.height / 2 + 60);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText(`best crossing: ${formatTime(best)}`, VIEW.width / 2, VIEW.height / 2 + 90);
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Paused: a dim sheet and the word. */
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(14, 20, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `italic 44px ${FONT}`;
  ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2);
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P or Esc to ride on', VIEW.width / 2, VIEW.height / 2 + 34);
}

/** Victory: every beacon burns; the crossing time and a way back. */
export function drawWin(ctx, seconds, best) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lantern;
  ctx.font = `italic 52px ${FONT}`;
  ctx.fillText('Every beacon burns', VIEW.width / 2, VIEW.height / 2 - 40);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`The crossing took ${formatTime(seconds)}${best > 0 && seconds <= best ? '  — a new best!' : ''}`, VIEW.width / 2, VIEW.height / 2 + 4);
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The island is safe for the night. Enter to ride again.', VIEW.width / 2, VIEW.height / 2 + 44);
}

/** Nightfall: the light ran out with beacons still dark. */
export function drawNightfall(ctx, lit, total) {
  ctx.fillStyle = 'rgba(10, 12, 24, 0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfd8e8';
  ctx.font = `italic 48px ${FONT}`;
  ctx.fillText('Night falls on the isle', VIEW.width / 2, VIEW.height / 2 - 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`${lit} of ${total} beacons burning. The harbor still has oil, if you dare the dark.`, VIEW.width / 2, VIEW.height / 2 + 12);
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Enter to try again', VIEW.width / 2, VIEW.height / 2 + 50);
}

/** A short banner when the day is nearly spent. */
export function drawDuskWarning(ctx, clock) {
  const left = secondsLeft(clock);
  if (left > 60 || left <= 0) return;
  const pulse = 0.55 + Math.sin(performance.now() / 220) * 0.45;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(120, 50, 30, 0.75)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 130, 128, 260, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe0c8';
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(`night falls in ${Math.ceil(left)} s`, VIEW.width / 2, 150);
  ctx.globalAlpha = 1;
}

/** The full day's shade value the HUD needs, 0 at noon and 1 at night. */
export function duskAmount(clock) {
  return Math.min(1, Math.max(0, (dayProgress(clock) - 0.5) * 2));
}

export { DAY };
