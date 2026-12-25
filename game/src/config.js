// Every tuning number, colour and name in one place. The world is drawn in a fixed 1280x720
// logical frame and scaled to the window, so no rule here depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** World grid: 32 px tiles. The island spans ISLAND tiles of sea around it. */
export const TILE = 32;
export const WORLD = { cols: 200, rows: 150 };

export const PLAYER = {
  radius: 10,
  walkSpeed: 150,
  bikeSpeed: 340,
  bikeOffRoad: 190,
  rowSpeed: 175,
  sprintFactor: 1.35,
  interactRange: 44,
};

export const CAMERA = { lerp: 0.12, lookAhead: 90 };

/** Seconds between dawn and nightfall; the day counter shows on the HUD dial. */
export const DAY = { seconds: 480, startHour: 8.5 };

export const QUEST = { beacons: 5 };

export const PALETTE = {
  deepWater: '#123c4c',
  water: '#1d5a6e',
  shallow: '#2f7d8c',
  foam: '#bfe6e2',
  sand: '#d8c08a',
  sandDark: '#c2a76f',
  grass: '#7fa05a',
  meadow: '#93b268',
  forest: '#4c7046',
  forestDark: '#3a5a38',
  rock: '#8d8578',
  cliff: '#6c6459',
  road: '#b9a07a',
  roadEdge: '#9c835f',
  trail: '#a68f6a',
  plaza: '#c8b48c',
  ink: '#2b2620',
  parchment: '#efe3c8',
  parchmentDark: '#dccb9f',
  lantern: '#ffcf6e',
  lanternGlow: 'rgba(255, 196, 92, 0.35)',
  dusk: 'rgba(64, 32, 70, 0.35)',
  text: '#f7efdd',
  muted: '#b9ac95',
  panel: 'rgba(30, 26, 22, 0.82)',
  accent: '#ffb454',
  good: '#9ed36a',
};

export const FONT = '"Iowan Old Style", "Palatino Linotype", Georgia, serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best crossing time is kept between visits (this browser only). */
export const BEST_KEY = 'saltlight-isle.best';
