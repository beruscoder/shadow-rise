// Knocked out: a different fall for each kind of hit. Angles are degrees, as in standin.js, and times are seconds.
// He is always hit from the front, so x goes down when he is thrown back. These are only pictures and never change the fight.

// Which fall each move causes.
export const FALL = {
  jab: 'fallKnees', frontKick: 'fallKnees', cross: 'fall', lowKick: 'fallLeg',
  hook: 'fallSpin', weapon: 'fallBig', backHook: 'fallSpin2', roundhouse: 'fallSpin2',
  uppercut: 'fallUp', frontUppercut: 'fallUp', sideKick: 'fallFly', reverseRoundhouse: 'fallFly', weaponFull: 'fallBlaze',
};
// far: how many metres behind him the furthest part of the body ends up.
// thuds: when a part of him hits the floor, how far behind him, and how hard (this makes the dust).
export const FALLS = {
  fall: { far: 1.7, thuds: [[0.6, 0.9, 0.8]] },
  fallKnees: { far: 1.75, thuds: [[0.72, 0.75, 0.4], [1.5, 0.3, 0.8]] },
  fallLeg: { far: 1.4, thuds: [[0.5, 0.5, 0.9]] },
  fallSpin: { far: 1.9, thuds: [[0.66, 0.65, 0.4], [0.98, 1.2, 1]] },
  fallSpin2: { far: 1.9, thuds: [[0.66, 0.65, 0.4], [0.98, 1.2, 1]] },
  fallUp: { far: 2.2, thuds: [[0.82, 1.4, 1.2], [1.14, 1.4, 0.5]] },
  fallFly: { far: 3, thuds: [[0.58, 1.6, 0.9], [0.84, 2.3, 0.8]] },
  fallBig: { far: 2.4, thuds: [[0.58, 1.5, 1.3], [0.88, 1.8, 0.6]] },
  fallBlaze: { far: 3.1, thuds: [[0.84, 2, 1.6], [1.16, 2.4, 0.8]] },
};

const ON_BACK = { spine: 0, twist: 0, head: 0, armF: 150, foreF: 14, armB: 24, foreB: 16, thighF: 20, shinF: -34, footF: 60, thighB: 4, shinB: -6, footB: 60 };
const ON_FACE = { spine: 0, twist: 0, head: 6, headTurn: 50, armF: 168, foreF: 12, armB: -4, foreB: 8, thighF: 8, shinF: -12, footF: -150, thighB: -2, shinB: -4, footB: -150, inward: 4 };

export function falls(pose) {
  const G = pose({});
  const list = (...keys) => ({ loop: false, flow: true, keys: [[0, G], ...keys] });

  // Spins round from a hook or a round kick, drops to his knees and falls on his face, away from the attacker. way: which way he spins.
  const spin = (way) => list(
    [0.1, pose({ x: -0.08, turn: way * 24, spine: 16, head: 30, twist: way * 58, headTurn: way * 20, armF: 14, foreF: 36, armB: -10, foreB: 50, thighF: 36, shinF: -20, footF: 8, thighB: -8, shinB: -34, footB: -20 })],
    [0.32, pose({ x: -0.3, turn: way * 110, hips: -4, spine: -8, head: 8, twist: way * 34, armF: 86, foreF: 18, armB: -52, foreB: 24, thighF: 40, shinF: -40, footF: 0, thighB: -20, shinB: -36, footB: -40 })],
    [0.52, pose({ x: -0.52, turn: way * 172, hips: -8, spine: -20, head: -10, twist: way * 10, armF: 50, foreF: 26, armB: -30, foreB: 30, thighF: 44, shinF: -84, footF: -40, thighB: 8, shinB: -74, footB: -70 })],
    [0.68, pose({ x: -0.66, turn: way * 180, hips: -18, spine: -18, head: -16, twist: 0, armF: 46, foreF: 30, armB: 10, foreB: 40, thighF: 26, shinF: -92, footF: -140, thighB: 14, shinB: -86, footB: -140 })],
    [0.86, pose({ x: -0.84, turn: way * 180, hips: -56, spine: -8, head: 14, armF: 96, foreF: 30, armB: 30, foreB: 40, thighF: 14, shinF: -56, footF: -148, thighB: 8, shinB: -48, footB: -148 })],
    [0.98, pose({ x: -1.02, turn: way * 180, hips: -90, ...ON_FACE, armF: 150, thighF: 6, shinF: -30, shinB: -24 })],
    [1.1, pose({ x: -1.08, lift: 0.035, turn: way * 180, hips: -88, ...ON_FACE, shinF: -34, shinB: -20 })],
    [1.26, pose({ x: -1.1, turn: way * 180, hips: -90, ...ON_FACE })],
    [1.7, pose({ x: -1.1, turn: way * 180, hips: -90, ...ON_FACE })],
  );

  return {
    fallSpin: spin(1), fallSpin2: spin(-1),
    // The strength leaves him: he folds, staggers back, kneels, sways, and falls on his face.
    fallKnees: list(
      [0.12, pose({ x: -0.14, spine: -36, head: -12, twist: 12, armF: 42, foreF: 80, armB: 32, foreB: 90, thighF: 44, shinF: -40, footF: 0, thighB: -14, shinB: -36, footB: -20 })],
      [0.4, pose({ x: -0.48, spine: -26, head: -18, twist: -6, armF: 30, foreF: 50, armB: 18, foreB: 60, thighF: 12, shinF: -46, footF: -34, thighB: 34, shinB: -52, footB: -4 })],
      [0.72, pose({ x: -0.76, hips: -4, spine: -22, head: -30, twist: 0, armF: 20, foreF: 22, armB: 14, foreB: 24, thighF: 14, shinF: -100, footF: -140, thighB: 2, shinB: -88, footB: -140 })],
      [0.98, pose({ x: -0.78, hips: 2, spine: 4, head: 22, twist: 6, armF: 2, foreF: 14, armB: -4, foreB: 16, thighF: 6, shinF: -98, footF: -148, thighB: -4, shinB: -88, footB: -148 })],
      [1.2, pose({ x: -0.76, hips: -12, spine: -10, head: -8, twist: 4, armF: 16, foreF: 12, armB: 8, foreB: 12, thighF: 8, shinF: -86, footF: -148, thighB: 0, shinB: -78, footB: -148 })],
      [1.4, pose({ x: -0.72, hips: -54, spine: -4, head: 0, armF: 60, foreF: 20, armB: 20, foreB: 16, thighF: 6, shinF: -46, footF: -148, thighB: 2, shinB: -40, footB: -148 })],
      [1.52, pose({ x: -0.7, hips: -90, ...ON_FACE, armF: 140, shinF: -26, shinB: -22 })],
      [1.64, pose({ x: -0.7, lift: 0.025, hips: -89, ...ON_FACE, shinF: -28, shinB: -18 })],
      [1.8, pose({ x: -0.7, hips: -90, ...ON_FACE })],
      [2.1, pose({ x: -0.7, hips: -90, ...ON_FACE })]),
    // His legs are kicked away from under him. He lands on his back, grabs the leg, and gives up.
    fallLeg: list(
      [0.1, pose({ x: 0, spine: -14, head: 10, armF: 70, foreF: 40, armB: 44, foreB: 60, thighF: 58, shinF: -30, footF: 20, thighB: -2, shinB: -34, footB: -20 })],
      [0.28, pose({ x: -0.06, lift: 0.3, hips: 44, spine: -10, head: 4, twist: -10, armF: 118, foreF: 20, armB: -20, foreB: 30, thighF: 76, shinF: -20, footF: 70, thighB: 40, shinB: -40, footB: 40 })],
      [0.5, pose({ x: -0.16, hips: 82, spine: -8, head: -22, twist: 0, armF: 96, foreF: 16, armB: -8, foreB: 20, thighF: 72, shinF: -40, footF: 80, thighB: 44, shinB: -50, footB: 60 })],
      [0.62, pose({ x: -0.2, lift: 0.05, hips: 88, spine: 0, head: 4, armF: 110, foreF: 24, armB: 20, foreB: 24, thighF: 60, shinF: -66, footF: 60, thighB: 26, shinB: -50, footB: 50 })],
      [0.95, pose({ x: -0.22, hips: 86, spine: -20, head: -24, twist: 6, armF: 66, foreF: 60, armB: 58, foreB: 62, thighF: 104, shinF: -116, footF: 40, thighB: 24, shinB: -52, footB: 40 })],
      [1.3, pose({ x: -0.22, hips: 88, spine: -14, head: -4, twist: -4, armF: 64, foreF: 58, armB: 54, foreB: 62, thighF: 96, shinF: -112, footF: 40, thighB: 34, shinB: -66, footB: 36 })],
      [1.75, pose({ x: -0.22, hips: 90, ...ON_BACK, armF: 128 })],
      [2.1, pose({ x: -0.22, hips: 90, ...ON_BACK, armF: 128 })]),
    // Lifted off the floor by an uppercut, over backwards, down on his shoulders.
    fallUp: list(
      [0.09, pose({ x: -0.04, lift: 0.1, spine: 24, head: 50, twist: 20, armF: 16, foreF: 30, armB: -14, foreB: 40, thighF: 18, shinF: -16, footF: -40, thighB: -8, shinB: -22, footB: -50 })],
      [0.36, pose({ x: -0.42, lift: 0.78, hips: 46, spine: 26, head: 36, twist: 10, armF: -10, foreF: 20, armB: -34, foreB: 26, thighF: 20, shinF: -40, footF: 0, thighB: -10, shinB: -30, footB: -20 })],
      [0.62, pose({ x: -0.8, lift: 0.66, hips: 92, spine: 16, head: 10, twist: 0, armF: 60, foreF: 20, armB: 30, foreB: 24, thighF: 56, shinF: -60, footF: 50, thighB: 34, shinB: -50, footB: 40 })],
      [0.82, pose({ x: -0.98, hips: 108, spine: -10, head: -24, armF: 116, foreF: 14, armB: 66, foreB: 16, thighF: 74, shinF: -46, footF: 80, thighB: 56, shinB: -44, footB: 70 })],
      [0.98, pose({ x: -1.08, lift: 0.16, hips: 92, spine: 8, head: 6, armF: 134, foreF: 20, armB: 40, foreB: 22, thighF: 46, shinF: -56, footF: 60, thighB: 22, shinB: -44, footB: 60 })],
      [1.14, pose({ x: -1.14, hips: 90, ...ON_BACK, head: -8, thighF: 34, shinF: -50 })],
      [1.4, pose({ x: -1.16, hips: 90, ...ON_BACK })],
      [1.8, pose({ x: -1.16, hips: 90, ...ON_BACK })]),
    // Folded over the kick and blown far back. He lands sitting, tips over and slides.
    fallFly: list(
      [0.08, pose({ x: -0.2, lift: 0.06, spine: -60, head: -26, twist: 4, armF: 78, foreF: 22, armB: 70, foreB: 26, thighF: 60, shinF: -30, footF: 10, thighB: 24, shinB: -36, footB: -20 })],
      [0.32, pose({ x: -0.95, lift: 0.42, hips: 16, spine: -58, head: -20, twist: 0, armF: 88, foreF: 12, armB: 82, foreB: 14, thighF: 82, shinF: -30, footF: 50, thighB: 66, shinB: -34, footB: 40 })],
      [0.58, pose({ x: -1.6, hips: 42, spine: -36, head: -18, armF: 60, foreF: 20, armB: 40, foreB: 24, thighF: 64, shinF: -34, footF: 60, thighB: 52, shinB: -44, footB: 50 })],
      [0.84, pose({ x: -1.98, hips: 94, spine: -4, head: -14, armF: 110, foreF: 16, armB: 76, foreB: 18, thighF: 86, shinF: -50, footF: 80, thighB: 66, shinB: -56, footB: 70 })],
      [1.1, pose({ x: -2.18, hips: 90, ...ON_BACK, armF: 138, thighF: 42, shinF: -60, thighB: 14, shinB: -24 })],
      [1.4, pose({ x: -2.26, hips: 90, ...ON_BACK })],
      [1.8, pose({ x: -2.26, hips: 90, ...ON_BACK })]),
    // The fire kick: thrown high, turning in the air, then a hard landing, a bounce and a slide.
    fallBlaze: list(
      [0.08, pose({ x: -0.14, lift: 0.14, turn: 40, hips: 8, spine: 20, head: 36, twist: 50, armF: 70, foreF: 20, armB: -40, foreB: 24, thighF: 34, shinF: -30, footF: -20, thighB: -14, shinB: -34, footB: -40 })],
      [0.36, pose({ x: -0.9, lift: 0.95, turn: 170, hips: 48, spine: 12, head: 14, twist: 20, armF: 120, foreF: 14, armB: -50, foreB: 20, thighF: 58, shinF: -50, footF: 20, thighB: -6, shinB: -50, footB: 0 })],
      [0.62, pose({ x: -1.5, lift: 0.7, turn: 300, hips: 82, spine: 6, head: 0, twist: 0, armF: 140, foreF: 12, armB: 60, foreB: 16, thighF: 60, shinF: -46, footF: 60, thighB: 24, shinB: -50, footB: 50 })],
      [0.84, pose({ x: -1.95, turn: 360, hips: 96, spine: -6, head: -20, armF: 112, foreF: 10, armB: 66, foreB: 12, thighF: 70, shinF: -46, footF: 70, thighB: 46, shinB: -42, footB: 60 })],
      [1, pose({ x: -2.12, lift: 0.22, turn: 360, hips: 86, spine: 8, head: 8, armF: 134, foreF: 20, armB: 40, foreB: 24, thighF: 44, shinF: -54, footF: 60, thighB: 22, shinB: -42, footB: 60 })],
      [1.16, pose({ x: -2.25, turn: 360, hips: 90, ...ON_BACK, head: -8, armF: 140, thighF: 32, shinF: -48 })],
      [1.55, pose({ x: -2.38, turn: 360, hips: 90, ...ON_BACK })],
      [1.9, pose({ x: -2.38, turn: 360, hips: 90, ...ON_BACK })]),
  };
}
