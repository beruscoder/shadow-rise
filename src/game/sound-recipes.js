// Every sound in the game, made from numbers instead of recordings, so there are no sound files.
// Each recipe gives back a list of numbers from -1 to 1: how far the loudspeaker moves, RATE times a second.
// Nothing here needs a browser, so the sounds can be measured in Node.
export const RATE = 44100;

// Noise that is the same every time.
function noiseFrom(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 2147483648 - 1; };
}
// Lets through only a part of a sound: low, middle (band) or high. freq is where, in vibrations a second. sharp: how narrow.
function filter(sharp = 0.7) {
  let a = 0, b = 0;
  return (input, freq) => {
    const g = Math.tan((Math.PI * Math.min(freq, RATE * 0.45)) / RATE), k = 1 / sharp, high = (input - (g + k) * a - b) / (1 + g * (g + k));
    const band = g * high + a, low = g * band + b;
    a = g * high + band; b = g * band + low;
    return { low, band: band * k, high };
  };
}
const fade = (t, long) => Math.exp(-t / long);                             // loud at once, then dies away
const bell = (t, long) => Math.sin(Math.PI * Math.min(Math.max(t / long, 0), 1)) ** 2; // swells and goes away again
const slide = (from, to, t, long) => to + (from - to) * Math.exp(-t / long);
const TAU = Math.PI * 2;

// Fills a list with sound(t), makes the loudest point exactly 0.9, and ends softly so it never clicks.
function make(seconds, sound) {
  const list = Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => sound(i / RATE));
  const most = list.reduce((max, v) => Math.max(max, Math.abs(v)), 1e-9), end = Math.min(0.03 * RATE, list.length / 4);
  return list.map((v, i) => (v / most) * 0.9 * Math.min((list.length - 1 - i) / end, 1));
}
// A tone whose height may change: height(t) in vibrations a second. shape turns the angle into a wave.
function tone(height, shape = Math.sin) {
  let angle = 0;
  return (t) => { angle += (TAU * height(t)) / RATE; return shape(angle); };
}
// A very low thump, with a knock above it. Small laptop speakers cannot play the low part, so there the knock does the work.
function thumper(from, to, drop, long, knock) {
  const low = tone((t) => slide(from, to, t, drop)), middle = tone((t) => slide(knock * 1.7, knock, t, 0.02)), upper = tone((t) => slide(knock * 3.1, knock * 2.1, t, 0.012));
  return (t) => Math.tanh(2 * low(t) * fade(t, long)) + middle(t) * fade(t, Math.min(long * 0.8, 0.12)) * 1.1 + upper(t) * fade(t, Math.min(long * 0.4, 0.05)) * 0.6;
}
const buzz = (angle) => { let sum = 0; for (let n = 1; n <= 9; n++) sum += Math.sin(angle * n) / n; return sum * 0.6; }; // rich, like a horn or a throat

// ---- moving
function whoosh(long, from, to, seed) {
  const noise = noiseFrom(seed), pass = filter(1.6);
  return make(long, (t) => pass(noise(), from + (to - from) * bell(t, long)).band * bell(t, long));
}
function step(seed, height = 95) { // a foot on sand and stone
  const noise = noiseFrom(seed), grit = filter(0.8), thump = tone((t) => slide(height, 48, t, 0.02));
  return make(0.16, (t) => thump(t) * fade(t, 0.028) * 0.8 + grit(noise(), 1700).band * (fade(t, 0.02) + 0.45 * bell(t - 0.03, 0.1)) * 0.5);
}
function scrape(long, seed) { // a body rolling over sand
  const noise = noiseFrom(seed), grit = filter(0.7), low = filter(0.7);
  return make(long, (t) => bell(t, long) * (grit(noise(), 1300).band + low(noise(), 220).low * 1.5) * (0.7 + 0.3 * Math.sin(t * 70)));
}

// ---- hitting. deep: how low the thump is, long: how long it rings, snap: how sharp the slap on top is
function hit({ deep, long, snap, seed }) {
  const noise = noiseFrom(seed), skin = filter(0.9), dull = filter(0.7), thump = thumper(deep * 3.2, deep, 0.018, long, 130 + deep);
  return make(long * 5, (t) => Math.tanh(1.3 * (thump(t) + dull(noise(), 800).low * fade(t, 0.02 + long * 0.25) * 1.8 + skin(noise(), 2600).band * fade(t, 0.011) * snap)));
}
function blocked(seed) { // arms against arms: short, dry and wooden
  const noise = noiseFrom(seed), dull = filter(2.2), knock = tone((t) => slide(330, 190, t, 0.012));
  return make(0.17, (t) => knock(t) * fade(t, 0.022) + dull(noise(), 950).band * fade(t, 0.025) * 1.1);
}
function thud(deep, long, seed) { // a body, or something giant, hitting the ground
  const noise = noiseFrom(seed), dust = filter(0.7), thump = thumper(deep * 2.4, deep, 0.03, long, 95 + deep);
  return make(long * 4.5, (t) => thump(t) + dust(noise(), slide(1500, 250, t, 0.09)).low * fade(t, long * 0.8) * 0.9);
}

// ---- weapons
// Metal rings in many tones that do not fit together.
const RING = [1, 2.32, 3.86, 5.21, 6.9, 8.43];
function ring(height, long, seed) {
  const noise = noiseFrom(seed), parts = RING.map((r) => ({ tone: tone(() => height * r * (1 + noise() * 0.0008)), long: long / Math.sqrt(r) }));
  return (t) => parts.reduce((sum, part, n) => sum + (part.tone(t) * fade(t, part.long)) / (n + 1.5), 0);
}
function draw(seed) { // a blade coming out of its case
  const noise = noiseFrom(seed), slip = filter(3), metal = ring(1450, 0.5, seed + 1);
  return make(1.1, (t) => slip(noise(), 2500 + 5200 * Math.min(t / 0.28, 1)).band * bell(t, 0.34) * 0.8 + (t > 0.24 ? metal(t) * Math.min((t - 0.24) / 0.01, 1) * 0.6 : 0));
}
function slash(seed) {
  const noise = noiseFrom(seed), air = filter(1.8), metal = ring(1150, 0.2, seed + 1), thump = thumper(210, 62, 0.02, 0.07, 200);
  return make(0.6, (t) => air(noise(), slide(7500, 1500, t, 0.05)).band * fade(t, 0.06) * 1.3 + metal(t) * 0.35 + thump(t) * 0.7);
}
function heavy(seed) { // an axe or a club
  const noise = noiseFrom(seed), crack = filter(1.2), metal = ring(420, 0.14, seed + 1), thump = thumper(170, 44, 0.03, 0.13, 170);
  return make(0.75, (t) => thump(t) + crack(noise(), 1400).band * fade(t, 0.035) * 1.2 + metal(t) * 0.25);
}
function bow(seed) { // the string, then the arrow landing
  const noise = noiseFrom(seed), air = filter(2.5), string = tone((t) => 150 + 40 * fade(t, 0.03), buzz), knock = tone((t) => slide(260, 80, t - 0.13, 0.02));
  return make(0.5, (t) => string(t) * fade(t, 0.05) * 0.7 + air(noise(), 3600).band * bell(t, 0.15) * 0.7 + (t > 0.13 ? knock(t) * fade(t - 0.13, 0.05) * 1.2 : 0));
}

// ---- power
function charge(long, seed) { // rises while the weapon is drawn
  const noise = noiseFrom(seed), air = filter(1.5), low = tone((t) => 55 + 95 * (t / long) ** 2, buzz), high = tone((t) => 220 + 520 * (t / long) ** 2);
  return make(long, (t) => { const up = (t / long) ** 1.4 * Math.min((long - t) / 0.05, 1); return up * (low(t) * 0.7 + high(t) * 0.16 + air(noise(), 300 + 2600 * (t / long)).band * 0.6); });
}
function burst(seed) { // the booster
  const noise = noiseFrom(seed), fire = filter(0.7), thump = tone((t) => slide(150, 42, t, 0.05)), glow = tone((t) => slide(240, 660, t, 0.16));
  return make(1.2, (t) => Math.tanh(1.8 * thump(t) * fade(t, 0.2)) + fire(noise(), slide(4200, 300, t, 0.16)).low * fade(t, 0.26) * 1.2 + glow(t) * bell(t, 0.7) * 0.2);
}
function heal() {
  const notes = [523, 659, 784, 1047].map((height) => tone(() => height));
  return make(1, (t) => notes.reduce((sum, note, n) => { const since = t - n * 0.075, v = note(t); return since > 0 ? sum + v * Math.min(since / 0.008, 1) * fade(since, 0.22) : sum; }, 0));
}
function knockout(seed) { // the last hit: a crack, a very deep boom and a long echo
  const noise = noiseFrom(seed), crack = filter(0.8), echo = filter(0.7), thump = thumper(140, 33, 0.07, 0.5, 120);
  return make(2.4, (t) => thump(t) + crack(noise(), 2200).band * fade(t, 0.03) * 1.6 + echo(noise(), slide(900, 120, t, 0.4)).low * fade(t, 0.65) * 1.1);
}

// ---- rounds
function gong(height, long, seed) {
  const noise = noiseFrom(seed), felt = filter(0.7), parts = [1, 1.51, 1.98, 2.44, 2.93, 3.7, 4.6].map((r, n) => ({ tone: tone((t) => height * r * (1 + 0.004 * fade(t, 0.3))), long: long / (1 + n * 0.35), slow: 0.012 * n }));
  return make(long * 2.6, (t) => parts.reduce((sum, p, n) => sum + p.tone(t) * fade(t, p.long) * Math.min(t / (0.004 + p.slow), 1) / (1 + n * 0.55), 0) + felt(noise(), 500).low * fade(t, 0.03));
}
function drum(deep, seed) {
  const noise = noiseFrom(seed), skin = filter(0.9), thump = thumper(deep * 1.8, deep, 0.03, 0.16, deep * 2.6);
  return make(0.8, (t) => thump(t) + skin(noise(), 1100).band * fade(t, 0.018));
}
function drums(times, deep, seed) { // several beats after each other: [second, loudness]
  const one = drum(deep, seed), list = new Float32Array(Math.round((times.at(-1)[0] + 0.8) * RATE));
  for (const [at, loud] of times) one.forEach((v, i) => { const k = Math.round(at * RATE) + i; if (k < list.length) list[k] += v * loud; });
  return make(list.length / RATE, (t) => list[Math.round(t * RATE)] ?? 0);
}
const tick = () => { const wood = tone(() => 1250); return make(0.09, (t) => wood(t) * fade(t, 0.014)); };

// ---- the giant endings, when they appear
function elephant(seed) { // a trumpet call
  const noise = noiseFrom(seed), throat = filter(2.2), rough = tone(() => 43);
  const call = tone((t) => 330 + 260 * Math.min(t / 0.22, 1) - 150 * Math.max(t - 0.75, 0) + 14 * Math.sin(t * 38) + 10 * noise(), buzz);
  return make(1.5, (t) => { const v = call(t) * (0.75 + 0.25 * rough(t)) + noise() * 0.18; return (throat(v, 1250).band + v * 0.3) * Math.min(t / 0.05, 1) * Math.min((1.5 - t) / 0.45, 1); });
}
function tiger(seed) { // a roar
  const noise = noiseFrom(seed), throat = filter(1.4), chest = filter(0.8), growl = tone((t) => 31 - 6 * t);
  const voice = tone((t) => 95 + 55 * bell(t, 1.1) + 9 * noise(), buzz);
  return make(1.5, (t) => { const v = (voice(t) + noise() * 0.9) * (0.55 + 0.45 * growl(t)); return Math.tanh(2 * (throat(v, 520 + 480 * bell(t, 1.1)).band + chest(v, 240).low)) * Math.min(t / 0.09, 1) * Math.min((1.5 - t) / 0.7, 1); });
}
function pieces(seed, { count, long, low, high, ring: rings, ground = 0 }) { // many small bright sounds: ice or glass
  const noise = noiseFrom(seed), hiss = filter(0.8), rand = () => (noise() + 1) / 2, thump = tone((t) => slide(150, 50, t, 0.03));
  const list = Array.from({ length: count }, () => ({ at: rand() ** 2 * long * 0.6, tone: tone(((height) => () => height)(low + rand() * (high - low))), long: rings * (0.4 + rand()), loud: 0.3 + rand() }));
  return make(long, (t) => list.reduce((sum, p) => { const v = p.tone(t), since = t - p.at; return since > 0 ? sum + v * fade(since, p.long) * p.loud * Math.min(since / 0.001, 1) : sum; }, 0) * 0.3 + hiss(noise(), 5200).band * fade(t, long * 0.12) * 0.8 + thump(t) * fade(t, 0.12) * ground);
}
function thunder(seed) {
  const noise = noiseFrom(seed), crack = filter(0.7), roll = filter(0.7), slow = filter(0.7);
  return make(2.4, (t) => { const wave = 0.6 + 2.2 * Math.abs(slow(noise(), 5).low * 6); return crack(noise(), slide(8000, 700, t, 0.12)).low * fade(t, 0.08) * 1.6 + roll(noise(), slide(420, 90, t, 0.5)).low * Math.min(wave, 2.2) * fade(t, 0.8) * 1.8; });
}
function moons(seed) { // a low swell with a clear chord above it
  const noise = noiseFrom(seed), air = filter(1.2), chord = [110, 164.8, 220, 329.6, 493.9, 740].map((height) => tone((t) => height * (1 + 0.002 * Math.sin(t * 5 + height))));
  return make(2, (t) => bell(t, 2) * (chord.reduce((sum, note, n) => sum + note(t) / (1 + n * 0.6), 0) + air(noise(), 1200).band * 0.5));
}
function arrows(seed) { // whistling down, one after the other
  const noise = noiseFrom(seed), rand = () => (noise() + 1) / 2;
  const list = Array.from({ length: 9 }, () => ({ at: rand() * 0.75, air: filter(5), from: 3200 + rand() * 1500 }));
  return make(1.4, (t) => { const n = noise(); return list.reduce((sum, a) => { const since = t - a.at; return sum + (since > 0 && since < 0.6 ? a.air(n, a.from - 3000 * since).band * bell(since, 0.6) : 0); }, 0); });
}

// ---- the place: soft wind and a crackling fire, made so that the end runs on into the beginning
export function windLoop(seconds = 8) {
  const noise = noiseFrom(77), low = filter(0.8), high = filter(2), extra = 1, total = Math.round((seconds + extra) * RATE);
  let snap = 0;
  const list = Float32Array.from({ length: total }, (_, i) => {
    const t = i / RATE, gust = 0.6 + 0.25 * Math.sin((TAU * t) / seconds) + 0.15 * Math.sin((TAU * 3 * t) / seconds + 1);
    if (noise() > 0.99983) snap = 0.5 + 0.5 * noise();
    snap *= 0.994;
    return low(noise(), 260 + 260 * gust).low * gust * 0.9 + high(noise() * snap, 2300).band * 0.55;
  });
  const long = Math.round(seconds * RATE), over = total - long; // mix the extra second at the end into the start
  return list.slice(0, long).map((v, i) => (i < over ? v * Math.sqrt(i / over) + list[long + i] * Math.sqrt(1 - i / over) : v) * 0.6);
}

// Sounds with more than one recipe are used in turn, so they do not sound like a machine.
export const RECIPES = {
  punchAir: [() => whoosh(0.17, 500, 1500, 1), () => whoosh(0.16, 600, 1750, 2)],
  kickAir: [() => whoosh(0.26, 280, 950, 3), () => whoosh(0.28, 260, 850, 4)],
  weaponAir: [() => whoosh(0.34, 500, 2600, 5)],
  step: [() => step(11), () => step(12, 88), () => step(13, 102), () => step(14, 92)],
  jump: [() => whoosh(0.22, 220, 700, 15)],
  land: [() => thud(58, 0.06, 16)],
  roll: [() => scrape(0.45, 17)],
  hitLight: [() => hit({ deep: 92, long: 0.045, snap: 1.5, seed: 21 }), () => hit({ deep: 100, long: 0.042, snap: 1.7, seed: 22 }), () => hit({ deep: 86, long: 0.048, snap: 1.4, seed: 23 })],
  hitMiddle: [() => hit({ deep: 70, long: 0.075, snap: 1.4, seed: 24 }), () => hit({ deep: 76, long: 0.07, snap: 1.6, seed: 25 }), () => hit({ deep: 66, long: 0.08, snap: 1.3, seed: 26 })],
  hitHeavy: [() => hit({ deep: 50, long: 0.13, snap: 1.6, seed: 27 }), () => hit({ deep: 46, long: 0.14, snap: 1.4, seed: 28 })],
  blocked: [() => blocked(31), () => blocked(32), () => blocked(33)],
  fall: [() => thud(52, 0.09, 34), () => thud(47, 0.1, 35)],
  stomp: [() => thud(34, 0.24, 36), () => thud(38, 0.22, 37)],
  draw: [() => draw(41)],
  charge: [() => charge(0.57, 42)],
  chargeFull: [() => charge(1, 43)],
  slash: [() => slash(44), () => slash(45), () => slash(46)],
  heavy: [() => heavy(47), () => heavy(48)],
  bow: [() => bow(49), () => bow(50)],
  boost: [() => burst(51)],
  heal: [heal],
  knockout: [() => knockout(52)],
  round: [() => gong(98, 0.9, 61)],
  fight: [() => drums([[0, 0.8], [0.13, 1]], 70, 62)],
  win: [() => drums([[0, 0.8], [0.18, 0.8], [0.36, 0.9], [0.72, 1.2]], 62, 63)],
  lose: [() => gong(62, 1, 64)],
  tick: [tick],
  elephant: [() => elephant(71)],
  tiger: [() => tiger(72)],
  ice: [() => pieces(73, { count: 46, long: 1.5, low: 1800, high: 6500, ring: 0.09 })],
  mirrors: [() => pieces(74, { count: 60, long: 1.4, low: 2600, high: 8800, ring: 0.06, ground: 0.6 })],
  lightning: [() => thunder(75)],
  moons: [() => moons(76)],
  arrows: [() => arrows(78)],
};
