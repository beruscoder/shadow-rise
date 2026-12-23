// A rough practice fighter, used only until real animations are added.
// Its moves are lists of joint angles in degrees. Positive angles swing a limb forward.
// F = front limb, B = back limb. twist turns the shoulders: negative brings the back shoulder forward.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dressFighter } from '../characters/body.js';
import { falls } from '../characters/falls.js';
import { lowMoves } from '../characters/low.js';
import { MOVES as RULES } from '../rules/moves.js';
import { FIGHT_MOVES } from '../characters/fight-moves.js';
import { weaponMoves } from '../characters/weapon-moves.js';
import { bodyMoves } from '../characters/motion.js';
import { KICKS, makeKickClip } from './kicks.js';
import { PUNCHES, makePunchClip } from './punches.js';

const THIGH = 0.44, SHIN = 0.43, TORSO = 0.52, UPPER = 0.29, FORE = 0.27, FOOT = 0.17;
const rad = THREE.MathUtils.degToRad;

const GUARD = {
  x: 0, hips: 0, spine: -10, twist: 25, head: 6,
  armF: 48, foreF: 88, armB: 22, foreB: 118,
  thighF: 30, shinF: -30, footF: 0, thighB: -16, shinB: -19, footB: -14,
  turn: 0, lift: 0,           // turn: spins the whole body; lift: metres above the ground
  headTurn: 0, inward: 12,    // headTurn: looks sideways; inward: how far the arms close towards the middle
};
const pose = (changes) => ({ ...GUARD, ...changes });

// Standing, walking and being hit are in src/characters/motion.js. Each entry is [time in seconds, pose].
const MOVES = {
  punch: { loop: false, keys: [
    [0, GUARD],
    [0.12, pose({ x: -0.04, spine: -2, twist: 45, armB: -28, foreB: 125, thighB: -10, shinB: -40 })],
    [0.2, pose({ x: 0.14, spine: -24, twist: -50, head: 16, armB: 112, foreB: 2, armF: 30, foreF: 120, thighF: 42, shinF: -42, thighB: -36, shinB: -6, footB: -28 })],
    [0.28, pose({ x: 0.15, spine: -25, twist: -54, head: 16, armB: 113, foreB: 0, armF: 30, foreF: 120, thighF: 43, shinF: -43, thighB: -37, shinB: -6, footB: -28 })],
    [0.55, GUARD],
  ] },
  fall: { loop: false, flow: true, keys: [
    [0, GUARD],
    [0.1, pose({ x: -0.08, spine: 16, head: 26, armF: 70, foreF: 40, armB: 60, foreB: 40 })],
    [0.35, pose({ x: -0.4, hips: 38, spine: 12, head: 10, armF: 100, foreF: 20, armB: 85, foreB: 25, thighF: 42, shinF: -40, thighB: 12, shinB: -50, footF: 20, footB: 10 })],
    [0.6, pose({ x: -0.72, hips: 88, spine: 2, twist: 8, head: -4, armF: 120, foreF: 10, armB: 60, foreB: 20, thighF: 40, shinF: -34, footF: 60, thighB: 22, shinB: -40, footB: 60 })],
    [0.72, pose({ x: -0.76, hips: 86, spine: 6, twist: 4, head: -10, armF: 100, foreF: 20, armB: 40, foreB: 20, thighF: 22, shinF: -30, footF: 60, thighB: 12, shinB: -16, footB: 60 })],
    [0.95, pose({ x: -0.78, hips: 90, spine: 0, twist: 0, head: 0, armF: 155, foreF: 10, armB: 12, foreB: 12, thighF: 14, shinF: -22, footF: 60, thighB: 3, shinB: -4, footB: 60 })],
    [1.6, pose({ x: -0.78, hips: 90, spine: 0, twist: 0, head: 0, armF: 155, foreF: 10, armB: 12, foreB: 12, thighF: 14, shinF: -22, footF: 60, thighB: 3, shinB: -4, footB: 60 })],
  ] },
};

// Used by the game page only. The game decides how high the fighter is, so these are just body shapes.
const MOVEMENT = {
  crouch: { loop: false, keys: [
    [0, GUARD],
    [0.12, pose({ spine: -20, head: 14, armF: 58, foreF: 84, armB: 30, foreB: 112, thighF: 75, shinF: -103, thighB: 8.5, shinB: -99.5, footB: -30 })],
  ] },
  jump: { loop: false, float: true, keys: [ // 0 = take-off, 1 = landing
    [0, pose({ spine: -6, armF: 70, armB: 40, thighF: 16, shinF: -14, footF: -28, thighB: -14, shinB: -10, footB: -40 })],
    [0.3, pose({ spine: -16, armF: 62, armB: 34, thighF: 68, shinF: -84, footF: -22, thighB: 18, shinB: -86, footB: -48 })],
    [0.65, pose({ spine: -16, armF: 58, armB: 30, thighF: 66, shinF: -78, footF: -18, thighB: 14, shinB: -76, footB: -44 })],
    [1, pose({ spine: -10, thighF: 32, shinF: -34, footF: -6, thighB: -14, shinB: -24, footB: -22 })],
  ] },
  // Low and quick. The game spreads the legs and leans the body towards the side he jumps to.
  sideJump: { loop: false, float: true, keys: [
    [0, pose({ spine: -14, armF: 40, foreF: 78, armB: 6, foreB: 96, thighF: 26, shinF: -20, footF: -26, thighB: -4, shinB: -22, footB: -36 })],
    [0.35, pose({ spine: -20, armF: 58, foreF: 70, armB: 34, foreB: 96, thighF: 44, shinF: -62, footF: -20, thighB: 18, shinB: -62, footB: -36 })],
    [0.7, pose({ spine: -18, armF: 52, foreF: 78, armB: 28, foreB: 106, thighF: 38, shinF: -46, footF: -10, thighB: 4, shinB: -40, footB: -26 })],
    [1, pose({ spine: -22, armF: 38, foreF: 84, armB: 14, foreB: 108, thighF: 36, shinF: -46, footF: 0, thighB: -4, shinB: -42, footB: -22 })],
  ] },
};

// Blocking: 0 = holding the block, then the arms are knocked back by a hit, 1 = steady again.
const HIGH_BLOCK = pose({ x: -0.03, spine: -8, twist: 4, head: -10, armF: 84, foreF: 98, armB: 74, foreB: 110, thighF: 34, shinF: -40, thighB: -16, shinB: -32 });
const LOW_BLOCK = pose({ spine: -26, twist: 6, head: 14, armF: 34, foreF: 30, armB: 40, foreB: 62, thighF: 75, shinF: -103, thighB: 8.5, shinB: -99.5, footB: -30 });
for (const [name, block, hit] of [
  ['blockHigh', HIGH_BLOCK, { x: -0.09, spine: 4, head: -4, armF: 68, foreF: 116, armB: 58, foreB: 124 }],
  ['blockLow', LOW_BLOCK, { x: -0.06, spine: -18, armF: 22, foreF: 40, armB: 28, foreB: 72 }],
]) MOVEMENT[name] = { loop: false, keys: [[0, block], [0.25, { ...block, ...hit }], [1, block]] };

Object.assign(MOVEMENT, lowMoves(pose), falls(pose)); // crawling, rolling and being knocked out

const PARENT = {
  hips: null, spine: 'hips', head: 'spine', armF: 'spine', armB: 'spine', foreF: 'armF', foreB: 'armB',
  thighF: 'hips', thighB: 'hips', shinF: 'thighF', shinB: 'thighB', footF: 'shinF', footB: 'shinB',
};
const JOINTS = Object.keys(PARENT);
// Where each joint sits on its parent. The third number separates near and far limbs.
const OFFSET = {
  hips: [0, 0, 0], spine: [0, 0.05, 0], head: [0, TORSO + 0.04, 0],
  armF: [0, TORSO - 0.05, 0.17], armB: [0, TORSO - 0.05, -0.17], foreF: [0, -UPPER, 0], foreB: [0, -UPPER, 0],
  thighF: [0, 0, 0.09], thighB: [0, 0, -0.09], shinF: [0, -THIGH, 0], shinB: [0, -THIGH, 0],
  footF: [0, -SHIN, 0], footB: [0, -SHIN, 0],
};
// The skeleton, for other files that need to pose this fighter.
export const RIG = { JOINTS, PARENT, OFFSET, FOOT };

// Rough size of each body part (start, end, thickness), used to rest the body on the ground.
const PARTS = {
  hips: [[0, 0, -0.05], [0, 0, 0.05], 0.125],
  spine: [[0, 0.06, 0], [0.01, TORSO - 0.12, 0], 0.145],
  head: [[0.01, 0.12, 0], [0.02, 0.17, 0], 0.105],
  armF: [[0, 0, 0], [0, -UPPER, 0], 0.058], armB: [[0, 0, 0], [0, -UPPER, 0], 0.058],
  foreF: [[0, 0, 0], [0, -FORE, 0], 0.05], foreB: [[0, 0, 0], [0, -FORE, 0], 0.05],
  thighF: [[0, 0, 0], [0, -THIGH, 0], 0.085], thighB: [[0, 0, 0], [0, -THIGH, 0], 0.085],
  shinF: [[0, 0, 0], [0, -SHIN, 0], 0.06], shinB: [[0, 0, 0], [0, -SHIN, 0], 0.06],
  footF: [[0, -0.02, 0], [FOOT, -0.02, 0], 0.045], footB: [[0, -0.02, 0], [FOOT, -0.02, 0], 0.045],
};

// A rounded limb that hangs down from its joint. shape(t) gives the thickness from top (0) to bottom (1).
function limb(length, shape, material) {
  const points = [];
  const top = shape(0), bottom = shape(1);
  for (let i = 0; i <= 6; i++) points.push([top * Math.sin((i / 6) * Math.PI / 2), top * Math.cos((i / 6) * Math.PI / 2)]);
  for (let i = 1; i < 14; i++) points.push([shape(i / 14), -length * (i / 14)]);
  for (let i = 6; i >= 0; i--) points.push([bottom * Math.sin((i / 6) * Math.PI / 2), -length - bottom * Math.cos((i / 6) * Math.PI / 2)]);
  const outline = points.reverse().map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.Mesh(new THREE.LatheGeometry(outline, 20), material);
}

function ball(size, place, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
  mesh.scale.set(...size);
  mesh.position.set(...place);
  return mesh;
}

function band(radius, thick, scale, place, material) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, thick, 8, 32), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.scale.set(scale[0], scale[1], 2);
  mesh.position.set(...place);
  return mesh;
}

// A strip of cloth, used for the headband and belt ends.
function ribbon(length, wide, place, turn, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, wide, 0.012), material);
  mesh.position.set(...place);
  mesh.rotation.set(...turn);
  return mesh;
}

const between = (a, b, bulge = 0) => (t) => a + (b - a) * t + bulge * Math.sin(Math.PI * t);

function buildBody(joints, { body, cloth }) {
  joints.hips.add(
    ball([0.125, 0.12, 0.165], [0, 0.01, 0], body),
    band(0.125, 0.018, [0.98, 1.18], [0, 0.08, 0], cloth),
    ribbon(0.2, 0.045, [0.13, -0.03, 0.05], [0, 0.2, -1.35], cloth),
    ribbon(0.17, 0.045, [0.13, -0.02, -0.01], [0, -0.2, -1.65], cloth),
  );
  const torso = limb(TORSO - 0.1, between(0.1, 0.108, 0.055), body);
  torso.position.y = TORSO - 0.05;
  torso.scale.set(0.88, 1, 1.12);
  joints.spine.add(torso, ball([0.09, 0.075, 0.185], [0, TORSO - 0.08, 0], body));
  for (const z of [0.065, -0.065]) joints.spine.add(ball([0.055, 0.07, 0.08], [0.085, TORSO - 0.16, z], body)); // chest
  const neck = limb(0.1, between(0.05, 0.062), body);
  neck.position.y = 0.06;
  joints.head.add(
    neck,
    ball([0.1, 0.122, 0.084], [0.015, 0.155, 0], body),
    ball([0.062, 0.05, 0.055], [0.055, 0.085, 0], body), // jaw
    ball([0.022, 0.026, 0.016], [0.112, 0.14, 0], body), // nose
    ball([0.045, 0.045, 0.04], [-0.07, 0.275, 0], body), // hair knot
    band(0.093, 0.011, [1.08, 0.93], [0.012, 0.19, 0], cloth),
    ribbon(0.26, 0.032, [-0.2, 0.145, 0.03], [0, 0.25, 0.35], cloth),
    ribbon(0.21, 0.032, [-0.17, 0.11, -0.02], [0, -0.2, 0.7], cloth),
  );
  for (const side of ['F', 'B']) {
    joints['arm' + side].add(ball([0.076, 0.08, 0.072], [0, -0.01, 0], body), limb(UPPER, between(0.055, 0.044, 0.016), body));
    joints['fore' + side].add(
      limb(FORE - 0.04, between(0.045, 0.034, 0.012), body),
      band(0.039, 0.009, [1, 1], [0, -FORE + 0.06, 0], cloth), // wrist wrap
      ball([0.05, 0.056, 0.045], [0.004, -FORE - 0.01, 0], body), // fist
    );
    joints['thigh' + side].add(limb(THIGH, between(0.092, 0.072, 0.012), body));
    joints['shin' + side].add(limb(SHIN - 0.05, between(0.072, 0.058, 0.02), body));
    joints['foot' + side].add(ball([0.055, 0.05, 0.045], [0, -0.012, 0], body), ball([0.115, 0.036, 0.046], [0.075, -0.029, 0], body));
  }
}

// Pieces on the same joint never move apart, so join them. Fewer pieces are much faster to draw.
function joinPieces(joint) {
  const byMaterial = new Map();
  for (const mesh of joint.children.filter((child) => child.isMesh)) {
    mesh.updateMatrix();
    if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, []);
    byMaterial.get(mesh.material).push(mesh.geometry.applyMatrix4(mesh.matrix));
    joint.remove(mesh);
  }
  for (const [material, pieces] of byMaterial) joint.add(new THREE.Mesh(mergeGeometries(pieces), material));
}

const smooth = (t) => t * t * (3 - 2 * t);

function poseAt(keys, time) {
  let i = 0;
  while (i < keys.length - 2 && time > keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1];
  const mix = smooth(THREE.MathUtils.clamp((time - t0) / (t1 - t0), 0, 1));
  return Object.fromEntries(Object.keys(GUARD).map((k) => [k, a[k] + (b[k] - a[k]) * mix]));
}

// The same, but it flows through the keys without slowing down at each one, for a body that is thrown.
// It never goes beyond the keys on either side.
function flowAt(keys, time) {
  let i = 0;
  while (i < keys.length - 2 && time > keys[i + 1][0]) i++;
  const slope = (k, n) => (n < 0 || n > keys.length - 2 ? 0 : (keys[n + 1][1][k] - keys[n][1][k]) / (keys[n + 1][0] - keys[n][0]));
  const speed = (k, n) => { const a = slope(k, n - 1), b = slope(k, n); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const [t0, a] = keys[i], [t1, b] = keys[i + 1], long = t1 - t0, t = THREE.MathUtils.clamp((time - t0) / long, 0, 1);
  return Object.fromEntries(Object.keys(GUARD).map((k) => [k,
    a[k] * (1 + 2 * t) * (1 - t) ** 2 + b[k] * t * t * (3 - 2 * t) + long * (speed(k, i) * t * (1 - t) ** 2 - speed(k, i + 1) * t * t * (1 - t))]));
}

// Joint turns in radians. Foot angles are measured from the ground, so convert them.
function turnsFor(p) {
  const turns = Object.fromEntries(JOINTS.map((j) => [j, rad(p[j])]));
  for (const side of ['F', 'B']) {
    turns['foot' + side] -= turns.hips + turns['thigh' + side] + turns['shin' + side];
  }
  return turns;
}

// Finds the lowest point of the body, so we can rest it exactly on the ground.
function lowestPoint(turns) {
  const placed = {};
  let low = Infinity;
  for (const joint of JOINTS) {
    const parent = placed[PARENT[joint]] ?? { x: 0, y: 0, turn: 0 };
    const at = (origin, [x, y]) => ({
      x: origin.x + x * Math.cos(origin.turn) - y * Math.sin(origin.turn),
      y: origin.y + x * Math.sin(origin.turn) + y * Math.cos(origin.turn),
    });
    placed[joint] = { ...at(parent, OFFSET[joint]), turn: parent.turn + turns[joint] };
    const [a, b, radius] = PARTS[joint];
    low = Math.min(low, at(placed[joint], a).y - radius, at(placed[joint], b).y - radius);
  }
  return low;
}

const UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1);
const SPIN = new THREE.Quaternion(), LEAN = new THREE.Quaternion();

// A move is a list of keys, or at(time) -> pose with a length. rest: put the lowest part of the body on the floor, instead of using the height of the pose.
function makeClip(name, { keys, float, flow, at, rest = !at, length = keys.at(-1)[0] }) {
  const steps = Math.round(length * 60);
  const times = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * length);
  const positions = [];
  const standing = -lowestPoint(turnsFor(GUARD));
  const spins = Object.fromEntries(JOINTS.map((j) => [j, []]));
  for (const time of times) {
    const p = at ? at(time) : (flow ? flowAt : poseAt)(keys, time);
    const turns = turnsFor(p);
    positions.push(p.x, (float ? standing : rest ? -lowestPoint(turns) : p.height) + p.lift, 0);
    // Shoulders twist; the arms and head turn back by the same amount, so punches still aim forward.
    const twist = rad(p.twist), inward = rad(p.inward);
    const sideways = { hips: rad(p.turn), spine: twist, head: rad(p.headTurn) - twist, armF: inward - twist, armB: -inward - twist };
    for (const j of JOINTS) {
      SPIN.setFromAxisAngle(UP, sideways[j] ?? 0).multiply(LEAN.setFromAxisAngle(OUT, turns[j]));
      spins[j].push(...SPIN.toArray());
    }
  }
  return new THREE.AnimationClip(name, length, [
    new THREE.VectorKeyframeTrack('hips.position', times, positions),
    ...JOINTS.map((j) => new THREE.QuaternionKeyframeTrack(`${j}.quaternion`, times, spins[j])),
  ]);
}

// look: a character from src/characters, or nothing for the plain practice body.
export function createStandin(materials, look) {
  const joints = {};
  const root = new THREE.Group();
  for (const j of JOINTS) {
    joints[j] = new THREE.Group();
    joints[j].name = j;
    joints[j].position.set(...OFFSET[j]);
    (joints[PARENT[j]] ?? root).add(joints[j]);
  }
  let weapon = null;
  let update = () => {}; // moves the loose cloth; call it after the pose has changed
  if (look) ({ update, weapon } = dressFighter(root, joints, look, materials));
  else {
    buildBody(joints, materials);
    Object.values(joints).forEach(joinPieces);
    root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }

  // Markers on the fists and toes, so power mode knows where to draw trails.
  const tip = (joint, x, y) => { const mark = new THREE.Object3D(); mark.position.set(x, y, 0); joints[joint].add(mark); return mark; };
  const tips = [tip('foreF', 0, -FORE), tip('foreB', 0, -FORE), tip('footF', FOOT, 0), tip('footB', FOOT, 0)];
  const { idle, walk, start, win, ...hits } = bodyMoves(pose, look?.motion);
  const shown = Object.entries({ idle, walk, start, win, ...MOVES }).filter(([, move]) => move);
  const moves = shown.map(([name, move]) => ({ name, loop: move.loop, clip: makeClip(name, move) }));
  for (const [name, move] of Object.entries({ ...MOVEMENT, ...hits })) moves.push({ name, group: hits[name] ? 'hits' : 'movement', loop: false, clip: makeClip(name, move) });
  const rig = { GUARD, OFFSET, THIGH, SHIN, UPPER, FORE, FOOT, GROUND: { hipHeight: -lowestPoint(turnsFor(GUARD)), ankle: 0.065 } };
  const own = FIGHT_MOVES[look?.style]; // some fighters have their own punches and kicks
  for (const punch of own?.strikes ?? PUNCHES) moves.push({ name: punch.name, group: 'punches', level: 'Punch', loop: false, clip: makePunchClip(punch, rig) });
  if (look?.weapon) for (const move of weaponMoves(look.weapon, look.style)) moves.push({ name: move.name, group: 'weapon', loop: false, clip: makePunchClip(move, rig) });
  for (const { animation, start, scene } of Object.values(RULES)) { // the scene after a weapon strike goes on where that strike ended
    const [first, then] = [animation, scene?.animation].map((name) => moves.find((m) => m.name === name)?.clip.weapon);
    if (then?.out === 0) Object.assign(then, { prior: first, priorTime: start / 60 });
  }
  for (const kick of own?.kicks ?? KICKS) moves.push({ name: kick.name, group: 'kicks', level: kick.level, loop: false, clip: makeKickClip(kick, rig) });
  return { root, moves, tips, update, weapon, joints: Object.values(joints) };
}
