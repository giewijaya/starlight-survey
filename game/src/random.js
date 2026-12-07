// Starlight Survey — the seeded random source. One generator per world, built from the
// mission seed, so a seed always grows the same sector and the same screenshot.

/** mulberry32: a small, fast, well-mixed 32-bit generator. */
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Float in [min, max). */
    range: (min, max) => min + next() * (max - min),
    /** Integer in [min, max], both ends included. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** True with probability p. */
    chance: (p) => next() < p,
    /** One element of a non-empty array. */
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}

/** Turn a seed written in the page address (?seed=abc) into a number, stably. */
export function seedFromText(text, fallback) {
  if (text === null || text === undefined || text === '') return fallback;
  const asNumber = Number(text);
  if (Number.isFinite(asNumber)) return Math.floor(asNumber) >>> 0;
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
