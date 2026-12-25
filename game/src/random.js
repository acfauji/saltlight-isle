// Seeded randomness and the smooth noise the island is grown from. Every function here is pure:
// the same seed gives the same island on every visit, so screenshots and gameplay match.

/** Mulberry32: a small, fast, seedable PRNG returning floats in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer hash of a grid point and a salt, in [0, 1): the noise lattice. */
function hash2(x, y, salt) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(salt | 0, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);

/** Value noise: smooth interpolation of the lattice hash at (x, y). */
export function noise2(x, y, salt = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = hash2(x0, y0, salt);
  const b = hash2(x0 + 1, y0, salt);
  const c = hash2(x0, y0 + 1, salt);
  const d = hash2(x0 + 1, y0 + 1, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** Fractal noise: `octaves` layers of value noise, each finer and weaker. Range ~[0, 1). */
export function fbm(x, y, { octaves = 4, salt = 0, gain = 0.5, scale = 1 } = {}) {
  let sum = 0;
  let amplitude = 1;
  let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    sum += noise2(x * scale * 2 ** o, y * scale * 2 ** o, salt + o * 101) * amplitude;
    total += amplitude;
    amplitude *= gain;
  }
  return sum / total;
}

/** Shuffle `list` in place with `random` and return it. */
export function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Pick one element of `list` with `random`. */
export function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

/** A random float in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}
