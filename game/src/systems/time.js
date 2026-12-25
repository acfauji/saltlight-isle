// The island clock: one day runs from dawn to nightfall over DAY.seconds of play. The hour drives
// the light tint, the lanterns and the HUD dial; night falling ends the errand.
import { DAY } from '../config.js';

export function createClock() {
  return { seconds: 0 };
}

export function advanceClock(clock, dt) {
  clock.seconds += dt;
}

/** The hour of the day as a float, 8.5 at the start, 20 when night has fallen. */
export function hourOfDay(clock) {
  const t = Math.min(1, clock.seconds / DAY.seconds);
  return DAY.startHour + t * (20 - DAY.startHour);
}

/** 0 at dawn, 1 at nightfall: how far the day has run. */
export function dayProgress(clock) {
  return Math.min(1, clock.seconds / DAY.seconds);
}

/** Seconds of daylight left. */
export function secondsLeft(clock) {
  return Math.max(0, DAY.seconds - clock.seconds);
}

/** A clock string like 14:30. */
export function clockLabel(clock) {
  const hour = hourOfDay(clock);
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Night has fallen once the day's seconds are spent. */
export function isNight(clock) {
  return clock.seconds >= DAY.seconds;
}

/**
 * The light tint drawn over the world: warm and clear at dawn, long amber by afternoon, violet
 * as night comes. Returned as { color, alpha } for one fillRect over the scene.
 */
export function lightTint(clock) {
  const p = dayProgress(clock);
  if (p < 0.55) return { color: 'rgba(255, 214, 150, 0.05)', alpha: p * 0.05 };
  const dusk = (p - 0.55) / 0.45;
  const r = Math.round(80 + 30 * dusk);
  const g = Math.round(40 - 10 * dusk);
  const b = Math.round(80 + 20 * dusk);
  return { color: `rgba(${r}, ${g}, ${b}, 0.28)`, alpha: 0.28 * dusk };
}
