// The errand: load the last whale oil at the harbor cart, carry it up to the five signal beacons
// and light them before nightfall. Tracks oil carried, beacons lit and the messages the HUD and
// toasts read out.
import { QUEST } from '../config.js';

export function createErrand(world, cart) {
  return {
    cart,
    oil: 0,
    lit: 0,
    total: QUEST.beacons,
    phase: 'load',
    messages: [],
    finishedAt: null,
  };
}

function say(errand, text) {
  errand.messages.push({ text, at: 0 });
}

/** Take the oil from the cart: five lanterns' worth, one per beacon. */
export function loadOil(errand) {
  if (errand.phase !== 'load') return { ok: false, text: 'The cart is empty; the oil is already on your back.' };
  errand.oil = errand.total;
  errand.phase = 'deliver';
  say(errand, 'Oil loaded: light the five beacons before nightfall.');
  return { ok: true, text: 'You shoulder five clay lamps of oil.' };
}

/** Light one beacon if the courier carries oil for it. */
export function lightBeacon(errand, beacon, clock) {
  if (beacon.lit) return { ok: false, text: `${beacon.name} is already burning.` };
  if (errand.oil <= 0) return { ok: false, text: 'No oil left. The harbor cart refills, if there is time.' };
  errand.oil -= 1;
  beacon.lit = true;
  errand.lit += 1;
  if (errand.lit >= errand.total) {
    errand.phase = 'done';
    errand.finishedAt = clock.seconds;
    say(errand, 'Every beacon burns. The island is safe for the night.');
  } else {
    say(errand, `${beacon.name} lit. ${errand.lit}/${errand.total} beacons burning.`);
  }
  return { ok: true, text: beacon.name };
}

/** The next beacon by the shortest walk from (x, y), or null when all burn. */
export function nextBeacon(errand, beacons, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of beacons) {
    if (b.lit) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

/** One line for the HUD's objective card. */
export function objectiveText(errand) {
  if (errand.phase === 'load') return 'Load oil at the harbor cart';
  if (errand.phase === 'done') return 'All beacons burning';
  return `Light the beacons — ${errand.lit}/${errand.total}`;
}

/** Take the messages said since the last call. */
export function drainMessages(errand) {
  const taken = errand.messages;
  errand.messages = [];
  return taken.map((m) => m.text);
}

/**
 * A villager's small errand. `ctx`: { found, lit, visited } - starfish gathered, beacons lit,
 * landmark ids walked up to. Returns { ok, text }: ok once the ask is satisfied.
 */
export function tryVillagerAsk(npc, ctx) {
  const ask = npc.ask;
  if (!ask || ask.done) return { ok: false, text: npc.line };
  let ok = false;
  if (ask.kind === 'starfish') ok = ctx.found >= 1;
  else if (ask.kind === 'beacon') ok = ctx.lit >= 1;
  else if (ask.kind === 'visit') ok = ctx.visited.has(ask.target);
  if (!ok) return { ok: false, text: ask.text };
  ask.done = true;
  return { ok: true, text: ask.rewardText, reward: ask.reward };
}
