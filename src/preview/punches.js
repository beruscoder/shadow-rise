// Six boxing punches for the practice fighter, posed by hand.
// The power comes from the floor up: the foot turns, then the hips, then the shoulders, then the fist.
//
// Each punch is a list of [time in seconds, changes from the fighting stance].
//   F, B        where the front and back fist are, measured in metres from the neck: [forward, up, towards camera]
//   elbowF/B    the direction the elbow points
//   yaw         turn of the hips;  twist = extra turn of the shoulders  (+ front shoulder forward, - back shoulder forward)
//   lean, tilt  how far the body leans forward (-), and sideways
//   px, drop    hips forward, and how far they sink
//   toeF/B      turn of each foot;  heelF/B = how far that heel lifts (degrees)
import * as THREE from 'three';
import { curve, solveLeg } from './kicks.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const rad = THREE.MathUtils.degToRad;
const about = (axis, degrees) => Q().setFromAxisAngle(axis, rad(degrees));

const CHIN_F = { F: [0.19, 0.03, 0.09], elbowF: [0, -1, 0.35] }; // the resting hand guards the chin
const CHIN_B = { B: [0.17, 0.03, -0.08], elbowB: [0, -1, -0.35] };
const DOWN = [0, -1, 0];

const JAB = { ...CHIN_B, F: [0.72, 0, 0], elbowF: [0, -1, 0.3], yaw: 14, twist: 46, lean: -7, px: 0.1, drop: 0.01, heelB: 28 };
const CROSS = { ...CHIN_F, B: [0.74, 0, 0], elbowB: [0, -1, -0.3], yaw: -48, twist: -22, lean: -10, px: 0.14, drop: 0.03, toeB: -42, heelB: 48, toeF: -4 };
const HOOK_F = { ...CHIN_B, yaw: 46, twist: 32, lean: -3, px: 0.05, drop: 0.03, toeF: 48, heelF: 26, toeB: 8, elbowF: [0, 0.25, 1] };
const HOOK_B = { ...CHIN_F, yaw: -54, twist: -28, lean: -6, px: 0.12, drop: 0.03, toeB: -52, heelB: 48, elbowB: [0, 0.25, -1] };

export const PUNCHES = [
  { name: 'Jab', keys: [
    [0.05, { ...CHIN_B, F: [0.24, 0.0, 0.1], twist: 22, px: 0.02 }],
    [0.15, JAB],
    [0.2, JAB],
    [0.42, {}],
  ] },
  { name: 'Cross', keys: [
    [0.08, { ...CHIN_F, B: [0.13, -0.02, -0.13], twist: 34, yaw: 6, px: -0.02, drop: 0.02 }],
    [0.21, CROSS],
    [0.27, CROSS],
    [0.58, {}],
  ] },
  { name: 'Hook, front hand', keys: [
    [0.13, { ...CHIN_B, F: [0.2, -0.05, 0.26], elbowF: [-0.2, -0.5, 1], yaw: -18, twist: 6, lean: -5, tilt: 5, px: 0.05, drop: 0.05 }],
    [0.21, { ...HOOK_F, F: [0.4, 0.02, 0.36], yaw: 16, twist: 22, toeF: 22, heelF: 14 }],
    [0.28, { ...HOOK_F, F: [0.55, 0.05, 0.0] }],
    [0.35, { ...HOOK_F, F: [0.44, 0.05, -0.2], yaw: 52, twist: 34 }],
    [0.7, {}],
  ] },
  { name: 'Hook, back hand', keys: [
    [0.12, { ...CHIN_F, B: [0.08, -0.05, -0.32], elbowB: [-0.2, -0.4, -1], yaw: 10, twist: 34, px: 0, drop: 0.04 }],
    [0.22, { ...HOOK_B, B: [0.36, 0.02, -0.38], yaw: -20, twist: -8, toeB: -26, heelB: 34 }],
    [0.3, { ...HOOK_B, B: [0.56, 0.05, 0.0] }],
    [0.37, { ...HOOK_B, B: [0.44, 0.05, 0.2], yaw: -60, twist: -30 }],
    [0.74, {}],
  ] },
  { name: 'Uppercut, front hand', keys: [
    [0.14, { ...CHIN_B, F: [0.2, -0.4, 0.16], elbowF: [-1, -0.4, 0.3], yaw: -14, twist: 10, lean: -12, tilt: 7, px: 0.07, drop: 0.12 }],
    [0.21, { ...CHIN_B, F: [0.36, -0.24, 0.08], elbowF: [-0.3, -1, 0.2], yaw: 14, twist: 26, lean: -6, tilt: 3, px: 0.08, drop: 0.06, toeF: 14, heelF: 10 }],
    [0.28, { ...CHIN_B, F: [0.42, 0.1, 0.02], elbowF: DOWN, yaw: 32, twist: 32, lean: 2, px: 0.08, drop: 0, toeF: 28, heelF: 22 }],
    [0.35, { ...CHIN_B, F: [0.38, 0.2, 0.0], elbowF: DOWN, yaw: 36, twist: 34, lean: 4, px: 0.08, drop: 0, toeF: 30, heelF: 24 }],
    [0.7, {}],
  ] },
  { name: 'Uppercut, back hand', keys: [
    [0.14, { ...CHIN_F, B: [0.14, -0.42, -0.18], elbowB: [-1, -0.4, -0.3], yaw: 8, twist: 14, lean: -10, tilt: -7, px: 0.02, drop: 0.12 }],
    [0.22, { ...CHIN_F, B: [0.34, -0.26, -0.08], elbowB: [-0.3, -1, -0.2], yaw: -24, twist: -10, lean: -7, tilt: -3, px: 0.08, drop: 0.07, toeB: -24, heelB: 32 }],
    [0.3, { ...CHIN_F, B: [0.44, 0.1, 0.0], elbowB: DOWN, yaw: -48, twist: -22, lean: -1, px: 0.13, drop: 0.01, toeB: -42, heelB: 48 }],
    [0.37, { ...CHIN_F, B: [0.4, 0.21, 0.0], elbowB: DOWN, yaw: -52, twist: -24, lean: 2, px: 0.14, drop: 0, toeB: -44, heelB: 50 }],
    [0.76, {}],
  ] },
];

// Works out the two arm directions that put the fist on its target, with the elbow pointing along `pole`.
function solveArm(shoulder, fist, pole, UPPER, FORE) {
  const line = fist.clone().sub(shoulder);
  const length = THREE.MathUtils.clamp(line.length(), 0.12, (UPPER + FORE) * 0.995);
  line.normalize();
  const hinge = pole.clone().cross(line).normalize();
  const bend = Math.acos(THREE.MathUtils.clamp((UPPER ** 2 + length ** 2 - FORE ** 2) / (2 * UPPER * length), -1, 1));
  const upper = line.clone().applyAxisAngle(hinge, -bend);
  const fore = line.clone().multiplyScalar(length).addScaledVector(upper, -UPPER).normalize();
  const facing = (bone) => {
    const up = bone.clone().negate();
    return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(hinge), up, hinge));
  };
  return { upper: facing(upper), fore: facing(fore) };
}

// Weapon moves use the same way of posing; what their extra numbers mean is in src/characters/weapon-moves.js.
// The clip of a weapon move also gets a list of where the weapon is (clip.weapon), because it is not a part of the skeleton.
const FINE = 180; // how many times a second that is written down
export function makePunchClip(punch, { GUARD, OFFSET, THIGH, SHIN, UPPER, FORE, FOOT, GROUND }) {
  const LEG = THIGH + SHIN, SIDES = ['F', 'B'];
  const at = (joint) => V(...OFFSET[joint]);
  const ball = V(FOOT * 0.75, -GROUND.ankle); // the part of the foot that stays on the floor

  // The fighting stance, worked out from its joint angles so every punch starts and ends exactly on it.
  const stance = { feet: {}, hands: {} };
  const guardHead = about(Y, GUARD.twist).multiply(about(Z, GUARD.spine)).multiply(about(Y, -GUARD.twist)).multiply(about(Z, GUARD.head));
  const guardChest = about(Y, GUARD.twist).multiply(about(Z, GUARD.spine));
  for (const s of SIDES) {
    const a = rad(GUARD['thigh' + s]), b = a + rad(GUARD['shin' + s]);
    const ankle = at('thigh' + s).add(V(THIGH * Math.sin(a) + SHIN * Math.sin(b), GROUND.hipHeight - THIGH * Math.cos(a) - SHIN * Math.cos(b)));
    stance.feet[s] = ankle.add(ball.clone().applyQuaternion(about(Z, GUARD['foot' + s])));
    const upper = guardChest.clone().multiply(about(Y, (s === 'F' ? 12 : -12) - GUARD.twist)).multiply(about(Z, GUARD['arm' + s]));
    const elbow = V(0, -UPPER).applyQuaternion(upper);
    const fist = V(0, -FORE).applyQuaternion(upper.multiply(about(Z, GUARD['fore' + s]))).add(elbow);
    const shoulder = at('arm' + s).sub(at('head')).applyQuaternion(guardChest);
    const line = fist.clone().normalize();
    stance.hands[s] = { fist: fist.add(shoulder).toArray(), elbow: elbow.addScaledVector(line, -elbow.dot(line)).normalize().toArray() };
  }
  const base = {
    yaw: 0, twist: GUARD.twist, lean: 0, tilt: 0, px: 0, drop: 0, toeF: 0, toeB: 0, heelF: -GUARD.footF, heelB: -GUARD.footB,
    F: stance.hands.F.fist, B: stance.hands.B.fist, elbowF: stance.hands.F.elbow, elbowB: stance.hands.B.elbow,
    turn: 0, lift: 0, tuck: 0, stepF: 0, stepB: 0, both: 0, pull: 0, nod: 0, D: [0.5, 0.86, 0], E: [0.86, -0.5, 0], D2: [0.5, 0.86, 0], E2: [0.86, -0.5, 0],
  };
  const keys = punch.keys[0][0] === 0 ? punch.keys : [[0, {}], ...punch.keys];
  const poses = keys.map(([t, change]) => [t, { ...base, ...change }]);
  const times = poses.map(([t]) => t);
  // One smooth curve for every number; places and directions have three each.
  const track = (pick) => curve(times, poses.map(([, p]) => pick(p)));
  const read = Object.fromEntries(Object.entries(base).map(([k, value]) => {
    if (!Array.isArray(value)) return [k, track((p) => p[k])];
    const parts = [0, 1, 2].map((n) => track((p) => p[k][n]));
    return [k, (t) => V(...parts.map((part) => part(t)))];
  }));

  const length = times.at(-1), steps = Math.round(length * 60);
  const clock = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * length);
  const positions = [], spins = {};
  function figure(time) {
    const p = Object.fromEntries(Object.entries(read).map(([k, value]) => [k, value(time)]));
    const world = {}, ankles = {};
    world.hips = about(Y, p.yaw);
    const hips = V(p.px, GROUND.hipHeight - p.drop + p.lift);
    for (const s of SIDES) {
      world['foot' + s] = about(Y, p['toe' + s]).multiply(about(Z, -p['heel' + s]));
      ankles[s] = stance.feet[s].clone().sub(ball.clone().applyQuaternion(world['foot' + s]));
      ankles[s].x += p['step' + s]; ankles[s].y += p.lift + p.tuck;
      // Sink a little if a leg would have to stretch longer than it is.
      const hip = at('thigh' + s).applyQuaternion(world.hips);
      const gap = Math.hypot(ankles[s].x - hips.x - hip.x, ankles[s].z - hip.z);
      hips.y = Math.min(hips.y, ankles[s].y - hip.y + Math.sqrt(Math.max((LEG * 0.995) ** 2 - gap ** 2, 0.01)));
    }
    for (const s of SIDES) {
      const hip = at('thigh' + s).applyQuaternion(world.hips).add(hips);
      const knee = X.clone().applyQuaternion(about(Y, p['toe' + s]));
      const leg = solveLeg(hip, ankles[s], knee, THIGH, SHIN);
      world['thigh' + s] = leg.thigh; world['shin' + s] = leg.shin;
    }
    const bow = about(Z, p.lean).multiply(about(X, p.tilt));
    world.spine = bow.clone().multiply(about(Y, p.yaw + p.twist)).multiply(about(Z, GUARD.spine));
    world.head = guardHead.clone().premultiply(Q().slerp(bow, 0.5)); // eyes stay on the target
    if (p.nod) world.head.premultiply(about(Z, p.nod));
    const neck = at('head').applyQuaternion(world.spine), whole = about(Y, p.turn);
    if (p.both) p.B = p.F.clone().addScaledVector(p.D.clone().normalize(), -p.both);
    const grips = {};
    for (const s of SIDES) {
      const arm = solveArm(at('arm' + s).applyQuaternion(world.spine), p[s].add(neck), p['elbow' + s], UPPER, FORE);
      world['arm' + s] = arm.upper; world['fore' + s] = arm.fore;
      grips[s] = at('arm' + s).applyQuaternion(world.spine).add(V(0, -UPPER).applyQuaternion(arm.upper)).add(V(0, -FORE - 0.03).applyQuaternion(arm.fore))
        .add(at('spine').applyQuaternion(world.hips)).applyQuaternion(whole).add(hips);
    }
    if (p.turn) for (const joint of Object.keys(world)) world[joint].premultiply(whole);
    return { p, world, hips, grips, whole };
  }
  for (const time of clock) {
    const { world, hips } = figure(time);
    positions.push(...hips.toArray());
    const parents = { spine: 'hips', head: 'spine' };
    for (const s of SIDES) Object.assign(parents, { ['arm' + s]: 'spine', ['fore' + s]: 'arm' + s, ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s });
    for (const joint of Object.keys(world)) {
      const spin = parents[joint] ? world[parents[joint]].clone().invert().multiply(world[joint]) : world[joint];
      (spins[joint] ??= []).push(...spin.toArray());
    }
  }
  const clip = new THREE.AnimationClip(punch.name, length, [
    new THREE.VectorKeyframeTrack('hips.position', clock, positions),
    ...Object.entries(spins).map(([joint, values]) => new THREE.QuaternionKeyframeTrack(`${joint}.quaternion`, clock, values)),
  ]);
  if (punch.out === undefined) return clip;
  // y points along the weapon and x to its edge.
  const list = { rate: FINE, length, out: punch.out, in: punch.in, calm: punch.calm, shots: punch.shots, pull: [], F: { grip: [], spin: [] }, B: { grip: [], spin: [] } };
  for (let i = 0; i <= Math.round(length * FINE); i++) {
    const { p, grips, whole } = figure(i / FINE);
    list.pull.push(p.pull);
    for (const [s, along, edge] of [['F', p.D, p.E], ['B', p.D2, p.E2]]) {
      const y = along.normalize(), x = edge.addScaledVector(y, -edge.dot(y));
      if (x.lengthSq() < 1e-4) x.set(y.y, -y.x, 0);
      x.normalize();
      list[s].grip.push(grips[s]);
      list[s].spin.push(whole.clone().multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)))));
    }
  }
  clip.weapon = list;
  return clip;
}
