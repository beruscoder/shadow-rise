// Moving close to the floor: the crawl on hands and feet, and the dodge roll.
// Angles are degrees, as in standin.js. How fast and how far he goes is decided by the rules, not here.
import { leg } from './motion.js';
import { tuning } from '../rules/tuning.js';

const UPPER = 0.29, FORE = 0.27, SHOULDER = 0.47; // lengths of the arm, and from the hips up to the shoulders
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), part = (t, from, to) => Math.min(Math.max((t - from) / (to - from), 0), 1);

// ---- crawl
export const CRAWL = {
  stride: 0.66,  // metres for one step of every hand and foot
  time: 0.6,     // seconds for one stride at normal speed, used by the preview page
  height: 0.58,  // of the hips
  spine: -97,    // how far the back leans forward (-90 = level)
  head: 60,      // how far he looks up
};
const ON = 0.56, REACH = (CRAWL.stride * ON) / 2; // ON: the part of the cycle that a hand or foot stays on the floor

// Where a hand or foot is: how far in front of its middle place, and how high it is lifted. On the floor it stays put.
function step(at) {
  const t = ((at % 1) + 1) % 1;
  if (t < ON) return [REACH * (1 - (2 * t) / ON), 0];
  const s = (t - ON) / (1 - ON);
  return [REACH * (2 * ease(s) - 1), Math.sin(Math.PI * s)];
}

// Bends an arm so that the wrist lands on a spot, measured from the shoulder. The elbow points back.
function arm(side, [x, y], spine) {
  const far = Math.min(Math.hypot(x, y), UPPER + FORE - 0.002), way = Math.atan2(x, -y);
  const upper = way - Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far));
  const elbow = [UPPER * Math.sin(upper), -UPPER * Math.cos(upper)], end = [Math.sin(way) * far, -Math.cos(way) * far];
  return { ['arm' + side]: deg(upper) - spine, ['fore' + side]: deg(Math.atan2(end[0] - elbow[0], elbow[1] - end[1]) - upper) };
}

function crawlAt(pose, time) {
  const at = time / CRAWL.time, sway = Math.sin(at * Math.PI * 2), bob = Math.cos(at * Math.PI * 4);
  const height = CRAWL.height + bob * 0.008, spine = CRAWL.spine + bob * 1.5;
  const shoulder = 0.05 + SHOULDER * Math.cos(rad(spine)) + height;
  const limbs = {};
  for (const [side, when] of [['F', 0], ['B', 0.5]]) { // a hand moves together with the foot of the other side
    const [hand, handUp] = step(at + when), [foot, footUp] = step(at + when + 0.5);
    Object.assign(limbs, arm(side, [hand + 0.02, 0.08 + handUp * 0.07 - shoulder], spine), leg(side, [foot - 0.1, 0.165 + footUp * 0.06 - height]), { ['foot' + side]: -48 - footUp * 12 });
  }
  return pose({ x: -0.42, height, spine, head: CRAWL.head - bob * 2, twist: sway * 5, inward: 0, ...limbs });
}

// ---- dodge roll
const LONG = tuning.rollTime / 60, DOWN = 0.03, UP = (tuning.rollMove + 1) / 60; // seconds: the whole roll, and when he starts and stops turning over
// toe: the foot, measured from the shin.
const READY = { spine: -10, twist: 25, head: 6, armF: 48, foreF: 88, armB: 22, foreB: 118, thighF: 30, shinF: -30, toeF: 0, thighB: -16, shinB: -19, toeB: 21, inward: 12 };
const DIVE = { spine: -62, twist: 0, head: -20, armF: 118, foreF: 24, armB: 112, foreB: 30, thighF: 84, shinF: -96, toeF: -20, thighB: 40, shinB: -84, toeB: -20, inward: 6 };
const SIT = { spine: -56, twist: 0, head: -24, armF: 62, foreF: 70, armB: 56, foreB: 76, thighF: 96, shinF: -118, toeF: -10, thighB: 78, shinB: -112, toeB: -10, inward: 14 };
const TUCK = { spine: -64, twist: 0, head: -44, armF: 58, foreF: 78, armB: 54, foreB: 84, thighF: 118, shinF: -132, toeF: -30, thighB: 110, shinB: -128, toeB: -30, inward: 16 };
const RISE = { spine: -40, twist: 12, head: 14, armF: 50, foreF: 70, armB: 34, foreB: 92, thighF: 88, shinF: -112, toeF: 18, thighB: 30, shinB: -104, toeB: 30, inward: 12 };
const MIDDLE = [0.24, 0.16]; // the middle of the tucked body, from the hips. He turns around this point

// over: -1 rolls forward, 1 rolls backward.
function rollAt(pose, time, over) {
  const shapes = [[0, READY], [0.07, over < 0 ? DIVE : SIT], [0.15, TUCK], [UP - 0.09, TUCK], [UP, RISE], [LONG, READY]];
  let i = 0;
  while (i < shapes.length - 2 && time > shapes[i + 1][0]) i++;
  const [t0, a] = shapes[i], [t1, b] = shapes[i + 1], t = ease(part(time, t0, t1));
  const { toeF, toeB, ...shape } = Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
  const turn = part(time, DOWN, UP), hips = over * 360 * mix(turn, ease(turn), 0.5), angle = rad(hips);
  const tucked = ease(part(time, 0, 0.1)) * (1 - ease(part(time, UP - 0.04, LONG)));
  const x = -tucked * (MIDDLE[0] * Math.cos(angle) - MIDDLE[1] * Math.sin(angle));
  return pose({ ...shape, x, hips, footF: hips + shape.thighF + shape.shinF + toeF, footB: hips + shape.thighB + shape.shinB + toeB });
}

export const lowMoves = (pose) => ({
  crawl: { loop: true, length: CRAWL.time, at: (time) => crawlAt(pose, time) },
  roll: { loop: false, length: LONG, rest: true, at: (time) => rollAt(pose, time, -1) },
  rollBack: { loop: false, length: LONG, rest: true, at: (time) => rollAt(pose, time, 1) },
});
