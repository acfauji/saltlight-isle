// Boot and the one loop: input every frame, the island advancing in fixed 1/60 s steps, and the
// renderer painting what is there. Screens: title, play (with the map overlay), paused, victory
// and nightfall. ?seed=N fixes the island; ?shot=cover|ride|row|beacon|map|night stages a scene,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createWorld, isWalkable } from './world/worldgen.js';
import { createInput } from './input.js';
import { createPlayer, dismountBike, dismountBoat, mountBike, mountBoat, nearestInteractable, updatePlayer } from './entities/player.js';
import { updateNpcs } from './entities/npc.js';
import { createCamera, updateCamera } from './systems/camera.js';
import { advanceClock, createClock, isNight } from './systems/time.js';
import { drainMessages, lightBeacon, loadOil, nextBeacon, tryVillagerAsk } from './systems/quests.js';
import { createErrand } from './systems/quests.js';
import { createCollectibles, updateCollectibles } from './systems/collectibles.js';
import { createAudio } from './systems/audio.js';
import { bakeIslandImage } from './render/terrain.js';
import { createMinimap } from './render/minimap.js';
import { createRenderer, render } from './render/renderer.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const { ctx } = createRenderer(canvas);

const world = createWorld(seed);
const island = bakeIslandImage(world);
const minimap = createMinimap(world, island);
const player = createPlayer(world.start, world.bike, world.skiff);
const camera = createCamera(player.x, player.y);
const clock = createClock();
const harbor = world.landmarks.find((l) => l.id === 'harbor');
// Put the oil cart on the nearest walkable tile, so it never floats on the harbor water.
function nearestDrySpot(x, y) {
  const tx0 = Math.floor(x / 32);
  const ty0 = Math.floor(y / 32);
  for (let r = 0; r < 14; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = tx0 + dx;
        const ty = ty0 + dy;
        if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) continue;
        if (isWalkable(world.tiles[ty * world.cols + tx])) return { x: (tx + 0.5) * 32, y: (ty + 0.5) * 32 };
      }
    }
  }
  return { x, y };
}
const cart = nearestDrySpot(harbor.x + 46, harbor.y + 58);
const errand = createErrand(world, cart);
const starfish = createCollectibles(world);
const audio = createAudio();
const input = createInput(window);

const state = {
  world,
  player,
  camera,
  clock,
  errand,
  beacons: world.beacons,
  npcs: world.npcs,
  starfish,
  found: 0,
  helped: 0,
  visited: new Set(),
  toasts: [],
  nearest: null,
  screen: 'title',
  mapOpen: false,
  zoom: 1,
  best: 0,
  time: 0,
};
// A read-only handle for the browser console and for automated play-tests; ?debug=1 also
// exposes the action and step functions so a test can drive frames without rAF timing.
window.__saltlight = state;
if (params.has('debug')) window.__debug = { actions: handleActions, step };

try {
  state.best = Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  state.best = 0;
}

function announce(message) {
  status.textContent = message;
}

function toast(text) {
  state.toasts.unshift({ text, age: 0 });
  state.toasts = state.toasts.slice(0, 3);
}

/** The interact key, resolved by what is nearest: bike, beacon, oil cart or villager. */
function interact() {
  const nearest = nearestInteractable(player, world, { cart });
  if (!nearest) return;
  if (nearest.type === 'bike') {
    if (player.mounted) dismountBike(player);
    else mountBike(player);
    audio.mount();
  } else if (nearest.type === 'boat') {
    if (player.boating) {
      const ashore = dismountBoat(player, world);
      toast(ashore ? 'You step ashore.' : 'Open water: no bank within reach to step onto.');
      if (ashore) audio.mount();
    } else {
      mountBoat(player);
      toast('You take the oars. The skiff is yours to row.');
      audio.mount();
    }
  } else if (nearest.type === 'beacon') {
    const result = lightBeacon(errand, nearest.beacon, clock);
    toast(result.text);
    if (result.ok) audio.bell();
    else audio.talk();
  } else if (nearest.type === 'cart') {
    const result = loadOil(errand);
    toast(result.text);
    audio.talk();
  } else if (nearest.type === 'npc') {
    const npc = nearest.npc;
    const res = tryVillagerAsk(npc, { found: state.found, lit: errand.lit, visited: state.visited });
    if (res.ok) {
      state.helped += 1;
      if (res.reward === 'light') clock.seconds = Math.max(0, clock.seconds - 40);
      else if (res.reward === 'oil') errand.oil += 1;
      toast(`${npc.name}: “${res.text}”`);
      audio.bell();
    } else {
      toast(`${npc.name}: “${res.text}”`);
      audio.talk();
    }
  }
  for (const text of drainMessages(errand)) announce(text);
}

let pedalTimer = 0;
let stepTimer = 0;

/** One fixed simulation step of the running game. */
function step(dt) {
  state.time += dt;
  advanceClock(clock, dt);
  updateNpcs(world.npcs, dt, state.time);
  updatePlayer(player, world, input, dt);
  updateCamera(camera, player, dt);
  state.nearest = nearestInteractable(player, world, { cart });

  updateCollectibles(starfish, player, clock, () => {
    state.found += 1;
    audio.sparkle();
    toast('A starfish! The day lingers a little.');
  });

  // Landmarks the courier has walked up to (villagers ask after them).
  for (const lm of world.landmarks) {
    if (!state.visited.has(lm.id) && Math.hypot(player.x - lm.x, player.y - lm.y) < 110) state.visited.add(lm.id);
  }

  for (const t of state.toasts) t.age += dt;
  state.toasts = state.toasts.filter((t) => t.age < 4.5);

  if (player.mounted && player.moving) {
    pedalTimer -= dt;
    if (pedalTimer <= 0) {
      audio.pedal();
      pedalTimer = 0.22;
    }
  } else if (player.boating && player.moving) {
    stepTimer -= dt;
    if (stepTimer <= 0) {
      audio.row();
      stepTimer = 0.55;
    }
  } else if (!player.mounted && player.moving) {
    stepTimer -= dt;
    if (stepTimer <= 0) {
      audio.step();
      stepTimer = 0.34;
    }
  }

  if (errand.phase === 'done' && state.screen === 'play') {
    state.screen = 'won';
    audio.chime();
    if (errand.finishedAt !== null && (state.best === 0 || errand.finishedAt < state.best)) {
      state.best = errand.finishedAt;
      try {
        window.localStorage.setItem(BEST_KEY, String(state.best));
      } catch {
        // Private window: the best lasts this visit only.
      }
    }
  } else if (isNight(clock) && errand.phase !== 'done' && state.screen === 'play') {
    state.screen = 'nightfall';
    audio.lowBell();
  }
}

/** The keys that change what the game is doing (not where the courier is). */
function handleActions() {
  if (state.screen === 'title') {
    if (input.consume('interact')) {
      state.screen = 'play';
      announce('Ride! Load the oil at the harbor cart, then light the five beacons.');
      audio.arm();
    }
    return;
  }
  if (state.screen === 'won' || state.screen === 'nightfall') {
    if (input.consume('interact')) {
      window.location.reload();
    }
    return;
  }
  if (input.consume('pause')) {
    state.screen = state.screen === 'paused' ? 'play' : 'paused';
    announce(state.screen === 'paused' ? 'Paused.' : 'Riding.');
    return;
  }
  if (state.screen === 'play') {
    if (input.consume('map')) state.mapOpen = !state.mapOpen;
    const wheel = input.takeWheel();
    if (wheel !== 0) state.zoom = Math.min(1.6, Math.max(1, state.zoom - wheel * 0.001));
    if (!state.mapOpen && input.consume('interact')) interact();
    else input.consume('interact');
  }
}

const assets = {
  minimap,
  get next() {
    return nextBeacon(errand, world.beacons, player.x, player.y);
  },
};

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - (frame.last ?? now)) / 1000, MAX_FRAME);
  frame.last = now;
  handleActions();
  if (state.screen === 'play') step(dt);
  else {
    state.time += dt;
    for (const t of state.toasts) t.age += dt;
    updateNpcs(world.npcs, dt, state.time);
    updateCamera(camera, player, dt);
  }
  render(ctx, state, assets);
  input.endFrame();
}

if (shot) {
  const staged = stageShot(shot, state, world);
  let painted = 0;
  const paint = () => {
    render(ctx, state, assets);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  announce(staged.screen);
  requestAnimationFrame(paint);
} else {
  announce('Saltlight Isle. Press Enter or Space to ride.');
  requestAnimationFrame(frame);
}
