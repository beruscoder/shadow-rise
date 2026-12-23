// How a fighter stands, walks, is hit and falls. Punches and kicks are in src/preview.
// Angles are degrees, as in standin.js. style (in king.js, viking.js and the others) makes each fighter move in their own way.
import { tuning } from '../rules/tuning.js';
const THIGH = 0.44, SHIN = 0.43, LEG = THIGH + SHIN - 0.002;
const deg = (r) => (r * 180) / Math.PI, rad = (d) => (d * Math.PI) / 180;
const ease = (t) => t * t * (3 - 2 * t);

// Where the feet are in the fighting stance, measured from the hips: [forward, up].
const FEET = { F: [0.22, -0.811], B: [-0.3683, -0.7752] };
const HIPS = 0.876, ANKLE = 0.065, SOLE = 0.13; // heights when standing; SOLE = ankle to the ball of the foot

export const STYLE = {
  // breath: seconds for one breath; heave: how much the chest moves; sway: metres the weight shifts; low: how far the knees bend
  idle: { breath: 1.5, heave: 2.5, sway: 0.02, low: 0.02, bounce: 0.012, pose: {} },
  // stride: metres for two steps; height: of the hips; bob: how much the body rises and falls; swing: of the shoulders
  walk: { stride: 1.4, height: 0.812, bob: 0.014, swing: 7, lift: 0.1, pose: {} },
};

// Bends a leg so that the foot lands exactly on a spot. The knee always points forward.
export function leg(side, [x, y]) {
  const far = Math.min(Math.hypot(x, y), LEG), way = Math.atan2(x, -y);
  const thigh = way + Math.acos((THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far));
  const knee = [THIGH * Math.sin(thigh), -THIGH * Math.cos(thigh)];
  const end = [Math.sin(way) * far, -Math.cos(way) * far];
  return { ['thigh' + side]: deg(thigh), ['shin' + side]: deg(Math.atan2(end[0] - knee[0], knee[1] - end[1]) - thigh) };
}

export function bodyMoves(pose, style = {}) {
  const idle = { ...STYLE.idle, ...style.idle }, walk = { ...STYLE.walk, ...style.walk };

  // A body shape with both feet staying where they are, while the hips move forward and down.
  const stand = (x, down, changes = {}) => pose({
    x, ...leg('F', [FEET.F[0] - x, FEET.F[1] + down]), ...leg('B', [FEET.B[0] - x, FEET.B[1] + down]), height: HIPS - down, ...changes,
  });

  const rest = pose(idle.pose);
  function idleAt(t) { // one shift of weight for every two breaths
    const turn = (t / (idle.breath * 2)) * Math.PI * 2, breath = Math.sin(turn * 2), late = Math.sin(turn * 2 - 0.9);
    return stand(idle.sway * Math.sin(turn), idle.low + idle.bounce * (0.5 - 0.5 * Math.cos(turn * 2)), {
      ...idle.pose,
      spine: rest.spine + breath * idle.heave * 0.6 - Math.sin(turn) * 1.5, head: rest.head - breath * idle.heave * 0.4,
      twist: rest.twist + Math.sin(turn + 0.6) * 2.5,
      armF: rest.armF + late * idle.heave, foreF: rest.foreF - late * idle.heave * 1.3,
      armB: rest.armB + late * idle.heave * 0.8, foreB: rest.foreB - Math.sin(turn * 2 - 1.4) * idle.heave,
    });
  }

  const ON = 0.58, reach = (walk.stride * ON) / 2; // ON: part of the cycle that a foot stays on the floor
  function foot(side, part) {
    let x, up = ANKLE, tilt;
    if (part < ON) { // standing on it: it moves back exactly as fast as the body goes forward
      const t = part / ON;
      tilt = t < 0.2 ? 14 * (1 - t / 0.2) : t > 0.6 ? -36 * ease((t - 0.6) / 0.4) : 0;
      x = reach * (1 - 2 * t);
      if (tilt < 0) { x += SOLE * (1 - Math.cos(rad(tilt))); up -= SOLE * Math.sin(rad(tilt)); }
    } else { // swinging it forward
      const t = (part - ON) / (1 - ON), from = -reach + SOLE * (1 - Math.cos(rad(36)));
      tilt = -36 + 50 * ease(t);
      x = from + (reach - from) * ease(t);
      up = ANKLE + SOLE * Math.sin(rad(36)) * (1 - ease(t)) + walk.lift * Math.sin(Math.PI * t);
    }
    return { side, x, up, tilt };
  }
  function walkAt(t) {
    const part = (t / WALK) % 1, turn = part * Math.PI * 2, base = pose(walk.pose);
    const feet = [foot('F', part), foot('B', (part + 0.5) % 1)];
    const height = walk.height - walk.bob * Math.cos(turn * 2 - 0.9); // lowest just after a foot lands
    const swing = Math.cos(turn); // 1 = front foot forward
    return pose({
      ...walk.pose, x: 0, height,
      ...Object.assign({}, ...feet.map(({ side, x, up, tilt }) => ({ ...leg(side, [x, up - height]), ['foot' + side]: tilt }))),
      twist: base.twist + swing * walk.swing, spine: base.spine + Math.cos(turn * 2 - 0.9) * walk.bob * -90,
      head: base.head + Math.cos(turn * 2 - 0.9) * walk.bob * 60,
      armF: base.armF - swing * walk.swing * 0.7, armB: base.armB + swing * walk.swing * 0.7,
      foreF: base.foreF + Math.sin(turn * 2) * 3, foreB: base.foreB - Math.sin(turn * 2) * 3,
    });
  }

  const G = pose({});
  // Being hit: 0 = the moment of the hit, 1 = recovered. The game stretches this to the length of the stun.
  const hurt = (...keys) => ({ loop: false, keys: [[0, G], ...keys, [1, G]] });
  const moves = {
    idle: { loop: true, length: idle.breath * 2, at: idleAt },
    walk: { loop: true, length: WALK, at: walkAt },
    // ---- light hits: the feet stay, the head or body gives way
    hurtHead: hurt(
      [0.14, stand(-0.05, 0.02, { spine: 6, head: 32, twist: 44, armF: 36, foreF: 76, armB: 10, foreB: 98 })],
      [0.45, stand(-0.04, 0.03, { spine: 0, head: 14, twist: 38, armF: 42, foreF: 82, armB: 14, foreB: 108 })]),
    hurtHead2: hurt(
      [0.13, stand(-0.07, 0.03, { spine: 10, head: 24, twist: -14, headTurn: 34, armF: 34, foreF: 70, armB: 20, foreB: 92 })],
      [0.45, stand(-0.05, 0.03, { spine: 3, head: 12, twist: 2, headTurn: 16, armF: 42, foreF: 80, armB: 20, foreB: 104 })]),
    hurtBody: hurt(
      [0.15, stand(-0.09, 0.05, { spine: -34, head: -8, twist: 14, armF: 42, foreF: 84, armB: 30, foreB: 94 })],
      [0.5, stand(-0.06, 0.05, { spine: -27, head: 0, twist: 18, armF: 44, foreF: 86, armB: 30, foreB: 102 })]),
    hurtLeg: hurt(
      [0.18, pose({ spine: -26, head: 6, twist: 4, armF: 28, foreF: 60, armB: 10, foreB: 84, thighF: 56, shinF: -94, footF: -14, thighB: 2, shinB: -66, footB: -24 })],
      [0.5, pose({ spine: -20, head: 6, twist: 14, armF: 40, foreF: 78, armB: 20, foreB: 106, thighF: 46, shinF: -68, footF: -8, thighB: -4, shinB: -50, footB: -20 })]),
    // ---- strong hits: the whole body is thrown and a leg catches it
    hurtHeadStrong: hurt(
      [0.12, pose({ x: -0.12, spine: 20, head: 34, twist: 62, headTurn: -30, armF: 6, foreF: 40, armB: -22, foreB: 56, thighF: 40, shinF: -16, footF: 16, thighB: -8, shinB: -44, footB: -10 })],
      [0.36, pose({ x: -0.18, spine: 24, head: 20, twist: 66, headTurn: -20, armF: 22, foreF: 30, armB: -30, foreB: 40, thighF: 46, shinF: -30, footF: 10, thighB: -20, shinB: -34, footB: -20 })],
      [0.66, pose({ x: -0.12, spine: -22, head: 6, twist: 34, armF: 30, foreF: 62, armB: 4, foreB: 84, thighF: 44, shinF: -52, footF: 0, thighB: -14, shinB: -42, footB: -20 })]),
    hurtHeadStrong2: hurt(
      [0.12, pose({ x: -0.12, spine: 14, head: 28, twist: -44, headTurn: 44, armF: 20, foreF: 30, armB: 34, foreB: 50, thighF: 38, shinF: -18, footF: 14, thighB: -10, shinB: -40, footB: -12 })],
      [0.36, pose({ x: -0.17, spine: 2, head: 8, twist: -52, headTurn: 26, armF: -8, foreF: 34, armB: 48, foreB: 36, thighF: 46, shinF: -36, footF: 6, thighB: -18, shinB: -38, footB: -20 })],
      [0.68, pose({ x: -0.1, spine: -26, head: 4, twist: 0, armF: 28, foreF: 66, armB: 24, foreB: 80, thighF: 44, shinF: -54, footF: 0, thighB: -12, shinB: -44, footB: -20 })]),
    hurtUp: hurt( // uppercuts lift him off his heels
      [0.13, pose({ x: -0.08, lift: 0.07, spine: 24, head: 46, twist: 20, armF: 20, foreF: 34, armB: -10, foreB: 44, thighF: 22, shinF: -20, footF: -34, thighB: -6, shinB: -30, footB: -44 })],
      [0.36, pose({ x: -0.2, spine: 24, head: 26, twist: 24, armF: 48, foreF: 26, armB: 10, foreB: 36, thighF: 48, shinF: -26, footF: 14, thighB: -16, shinB: -44, footB: -18 })],
      [0.68, pose({ x: -0.12, spine: -20, head: 10, twist: 22, armF: 34, foreF: 66, armB: 10, foreB: 88, thighF: 44, shinF: -50, footF: 0, thighB: -14, shinB: -42, footB: -20 })]),
    hurtBodyStrong: hurt( // folds over the kick
      [0.14, pose({ x: -0.2, lift: 0.03, spine: -58, head: -22, twist: 6, armF: 74, foreF: 26, armB: 66, foreB: 30, thighF: 62, shinF: -36, footF: 10, thighB: 16, shinB: -44, footB: -30 })],
      [0.42, pose({ x: -0.17, spine: -56, head: -4, twist: 12, armF: 36, foreF: 92, armB: 34, foreB: 96, thighF: 60, shinF: -76, footF: 0, thighB: 4, shinB: -76, footB: -30 })],
      [0.72, pose({ x: -0.08, spine: -34, head: 2, twist: 18, armF: 40, foreF: 88, armB: 30, foreB: 104, thighF: 46, shinF: -56, footF: 0, thighB: -8, shinB: -50, footB: -22 })]),
    hurtSpin: hurt( // the fire kick, when it does not knock him out: spun right round
      [0.12, pose({ x: -0.14, lift: 0.08, turn: 70, spine: 16, head: 26, twist: 50, armF: 60, foreF: 20, armB: -40, foreB: 24, thighF: 34, shinF: -40, footF: -24, thighB: -20, shinB: -40, footB: -40 })],
      [0.34, pose({ x: -0.24, lift: 0.02, turn: 230, spine: -14, head: 4, twist: 40, armF: 78, foreF: 16, armB: -46, foreB: 26, thighF: 48, shinF: -64, footF: -6, thighB: -10, shinB: -62, footB: -30 })],
      [0.56, pose({ x: -0.2, turn: 360, spine: -44, head: 0, twist: 16, armF: 34, foreF: 40, armB: 6, foreB: 50, thighF: 72, shinF: -98, footF: 0, thighB: 6, shinB: -96, footB: -32 })],
      [0.78, pose({ x: -0.1, turn: 360, spine: -36, head: 6, twist: 18, armF: 34, foreF: 60, armB: 14, foreB: 80, thighF: 60, shinF: -80, footF: 0, thighB: 0, shinB: -76, footB: -28 })]),
  };
  moves.hurtSpin.keys.at(-1)[1] = pose({ turn: 360 }); // a full circle, so it ends facing the same way

  // ---- knocked out by an energy move: he flies, lands on his back, bounces and slides
  const lying = { spine: 0, twist: 0, head: 0, armF: 150, foreF: 14, armB: 24, foreB: 16, thighF: 20, shinF: -34, footF: 60, thighB: 4, shinB: -6, footB: 60 };
  moves.fallBig = { loop: false, flow: true, keys: [
    [0, G],
    [0.07, pose({ x: -0.1, lift: 0.1, hips: 8, spine: 22, head: 40, twist: 60, headTurn: -30, armF: 60, foreF: 30, armB: -30, foreB: 30, thighF: 34, shinF: -20, footF: -20, thighB: -6, shinB: -30, footB: -40 })],
    [0.3, pose({ x: -0.55, lift: 0.62, hips: 64, spine: 10, head: 16, twist: 30, armF: 120, foreF: 16, armB: 70, foreB: 20, thighF: 62, shinF: -40, footF: 40, thighB: 30, shinB: -56, footB: 30 })],
    [0.46, pose({ x: -0.95, lift: 0.4, hips: 98, spine: 0, head: -6, twist: 10, armF: 140, foreF: 10, armB: 90, foreB: 14, thighF: 58, shinF: -30, footF: 60, thighB: 38, shinB: -44, footB: 60 })],
    [0.58, pose({ x: -1.12, hips: 94, spine: -4, head: -16, twist: 4, armF: 110, foreF: 10, armB: 60, foreB: 12, thighF: 66, shinF: -44, footF: 60, thighB: 44, shinB: -40, footB: 60 })],
    [0.72, pose({ x: -1.24, lift: 0.13, hips: 88, spine: 6, head: 4, twist: 0, armF: 130, foreF: 20, armB: 40, foreB: 24, thighF: 40, shinF: -50, footF: 60, thighB: 20, shinB: -40, footB: 60 })],
    [0.88, pose({ x: -1.34, hips: 90, ...lying, head: -8, armF: 140, thighF: 30, shinF: -46 })],
    [1.3, pose({ x: -1.42, hips: 90, ...lying })],
    [1.6, pose({ x: -1.42, hips: 90, ...lying })],
  ] };
  // ---- the booster: pulls himself together, then bursts open. It begins at 0.3 seconds (boostStart in tuning.js)
  const burst = { twist: 0, spine: 14, head: 22, armF: -26, foreF: 58, armB: -34, foreB: 58, inward: -24 };
  moves.boost = { loop: false, flow: true, keys: [
    [0, G],
    [0.17, stand(0, 0.13, { twist: 6, spine: -34, head: -14, armF: 34, foreF: 112, armB: 26, foreB: 116, inward: 24 })],
    [0.3, stand(-0.02, 0.05, burst)],
    [0.42, stand(-0.02, 0.06, { ...burst, spine: 11, head: 18 })],
    [tuning.boostPose / 60, G],
  ] };
  if (style.start) moves.start = { loop: false, keys: style.start(stand) };
  if (style.win) moves.win = { loop: false, keys: style.win(stand) };
  return moves;
}
export const WALK = 0.8; // seconds for one walk cycle at normal speed, used by the preview page
