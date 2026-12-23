// Turns tracked body points from a video into a move for our fighter. No hand-made poses are used.
// It runs without a page or graphics, so it can be tested on its own.
import * as THREE from 'three';
import { RIG } from '../preview/standin.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// Numbers you can change.
export const tuning = {
  smoothing: 0.025,    // seconds; higher = smoother but softer hits
  minClear: 0.35,      // ignore a body point the tracker is less sure about than this (0 to 1)
  flatFeet: 0.8,       // how strongly a foot near the floor is laid flat (0 to 1)
  kickHeight: 0.35,    // metres one foot must rise above the other to count as a kick
  strikeSpeed: 1.2,    // metres per second a foot must reach to count as a kick
  // The next punch numbers are shares of the arm's length, so they fit big and small people.
  punchTravel: 0.15,   // how far a hand must go out or up to count as a punch
  guardDistance: 0.3,  // a hand closer to the nose than this is guarding, not punching
  hookSwing: 0.7,      // a fist that swings in from further to the side than this is a hook
  hookBend: 125,       // an elbow bent more than this (degrees, 180 = straight) is a hook
  longestPunch: 0.7,   // seconds a punch may take from start to hit
};

// MediaPipe's numbers for body points. Our F limbs are the person's right side, B the left.
const P = { nose: 0, earB: 7, earF: 8, shoulderB: 11, shoulderF: 12, elbowB: 13, elbowF: 14, wristB: 15, wristF: 16,
  hipB: 23, hipF: 24, kneeB: 25, kneeF: 26, ankleB: 27, ankleF: 28, heelB: 29, heelF: 30, toeB: 31, toeF: 32 };
const NAMES = Object.keys(P);

// Fills gaps and removes shaking. Points the tracker saw clearly count for more.
function cleanPath(times, samples) {
  const good = samples.map((s, i) => (s && s.clear >= tuning.minClear ? i : -1)).filter((i) => i >= 0);
  if (good.length === 0) return null;
  const filled = times.map((t, i) => {
    if (samples[i]?.clear >= tuning.minClear) return samples[i];
    const after = good.find((g) => g > i), before = good.findLast((g) => g < i);
    if (after === undefined || before === undefined) return { at: samples[after ?? before].at, clear: 0.2 };
    const mix = (t - times[before]) / (times[after] - times[before]);
    return { at: samples[before].at.clone().lerp(samples[after].at, mix), clear: 0.2 };
  });
  return times.map((t, i) => {
    const sum = V(); let total = 0;
    for (let k = Math.max(0, i - 4); k <= Math.min(times.length - 1, i + 4); k++) {
      const weight = Math.exp(-(((times[k] - t) / tuning.smoothing) ** 2) / 2) * filled[k].clear ** 2;
      sum.addScaledVector(filled[k].at, weight); total += weight;
    }
    return sum.divideScalar(total);
  });
}

const flat = (v) => V(v.x, 0, v.z);
const facing = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
// Builds a turn from an exact up direction and a rough right-hand direction.
function fromUpAndSide(up, side) {
  const y = up.clone().normalize();
  const x = y.clone().cross(side).normalize();
  return facing(x, y, x.clone().cross(y));
}

// Looks for the hand or foot that strikes. For hands, plain speed is a bad guide: a slow lesson has
// little of it, and a hidden hand that the tracker is guessing jumps about. So we ask how far the
// hand travels out or up, how clearly it was seen, and whether it ends away from the face
// (a hand going back to guard ends at the chin).
function findPunch(times, body, clear, side) {
  const tip = 'wrist' + side, mid = 'elbow' + side, root = 'shoulder' + side;
  const arm = times.map((_, i) => body[tip][i].clone().sub(body[root][i]));
  const size = Math.max(...times.map((_, i) => body[tip][i].distanceTo(body[mid][i]) + body[mid][i].distanceTo(body[root][i])));
  // A punch is only as trustworthy as its least clear moment.
  const sure = (from, to) => Math.min(...clear[tip].slice(from, to + 1), ...clear[mid].slice(from, to + 1));
  let best = null;
  for (let end = 1; end < times.length; end++) {
    const face = body[tip][end].distanceTo(body.nose[end]) / size;
    const away = THREE.MathUtils.smoothstep(face, tuning.guardDistance, tuning.guardDistance + 0.25);
    for (let start = end - 1; start >= 0 && times[end] - times[start] <= tuning.longestPunch; start--) {
      const rise = arm[end].y - arm[start].y;
      const out = flat(arm[end]).length() - flat(arm[start]).length();
      // A hand that falls while it moves out is dropping, not punching.
      const travel = (Math.max(0, out - Math.max(0, -rise)) + Math.max(0, rise) * 0.7) / size;
      if (sure(start, end) < 0.5) break; // mostly a guess: too weak to call a punch
      const score = travel * away * sure(start, end);
      // The small extra makes it pick the quickest part of the movement, not the wait around it.
      const rank = score - 0.03 * (times[end] - times[start]);
      if (!best || rank > best.rank) best = { rank, score, start, hit: end, rise: rise / size, out: out / size, face };
    }
  }
  if (!best || best.score < tuning.punchTravel) return null;
  const { start, hit } = best;
  const direction = flat(body[tip][hit].clone().sub(body.shoulderF[hit].clone().add(body.shoulderB[hit]).multiplyScalar(0.5)));
  const across = direction.clone().normalize().cross(UP);
  // How far outside the straight line to the target did the fist swing?
  let swing = 0, speed = 0;
  for (let k = 0; k <= hit; k++) if (times[hit] - times[k] <= tuning.longestPunch) {
    swing = Math.max(swing, Math.abs(arm[k].dot(across) - arm[hit].dot(across)) / size);
    if (k > start) speed = Math.max(speed, arm[k].distanceTo(arm[k - 1]) / (times[k] - times[k - 1]));
  }
  const straight = THREE.MathUtils.radToDeg(body[root][hit].clone().sub(body[mid][hit]).angleTo(body[tip][hit].clone().sub(body[mid][hit])));
  return { ...best, kind: 'punch', side, direction, swing, speed, straight };
}

function findKick(times, body, clear, side) {
  const tip = 'ankle' + side, other = 'ankle' + (side === 'F' ? 'B' : 'F'), root = 'hip' + side;
  const from = (i) => body.hipF[i].clone().add(body.hipB[i]).multiplyScalar(0.5);
  const leg = times.map((_, i) => body[tip][i].clone().sub(from(i)));
  let speed = 0, fastest = 0, rise = 0;
  for (let i = 1; i < times.length; i++) {
    const now = leg[i].distanceTo(leg[i - 1]) / (times[i] - times[i - 1]);
    if (now > speed) { speed = now; fastest = i; }
    if (clear[tip][i] > 0.5) rise = Math.max(rise, body[tip][i].y - body[other][i].y);
  }
  if (speed < tuning.strikeSpeed || rise < tuning.kickHeight) return null;
  // The hit is the moment of longest reach close to the fastest moment.
  let hit = fastest, longest = 0;
  for (let i = 0; i < times.length; i++) if (Math.abs(times[i] - times[fastest]) < 0.25) {
    const reach = flat(leg[i]).length();
    if (reach > longest) { longest = reach; hit = i; }
  }
  const direction = flat(leg[hit]);
  // Did it arrive from the side? Look at the path over the last moment before the hit.
  let start = hit;
  while (start > 0 && times[hit] - times[start] < 0.13) start--;
  const path = leg[hit].clone().sub(leg[start]);
  const sideways = Math.abs(path.dot(direction.clone().normalize().cross(UP))) / (path.length() || 1);
  return { kind: 'kick', side, hit, speed, score: speed, direction, sideways, height: body[tip][hit].y - body[root][hit].y };
}

function findStrike(times, body, clear) {
  const strongest = (find) => ['F', 'B'].map((side) => find(times, body, clear, side)).filter(Boolean).sort((a, b) => b.score - a.score)[0];
  return strongest(findKick) ?? strongest(findPunch) ?? null;
}

function nameStrike(strike, body, forward) {
  const side = strike.side === 'F' ? 'right' : 'left';
  if (strike.kind === 'kick') {
    const level = strike.height > 0.15 ? 'high' : strike.height > -0.3 ? 'middle' : 'low';
    return `${side} leg, ${level} ${strike.sideways > 0.5 ? 'swinging' : 'straight'} kick`;
  }
  const other = strike.side === 'F' ? 'B' : 'F';
  const ahead = body['ankle' + strike.side][strike.hit].clone().sub(body['ankle' + other][strike.hit]).dot(forward);
  const hand = ahead > 0 ? 'front hand' : 'back hand';
  if (strike.straight < 130 && strike.rise > strike.out) return `${side} uppercut from the ${hand}`;
  if (strike.straight < tuning.hookBend || strike.swing > tuning.hookSwing) return `${side} hook punch from the ${hand}`;
  return `${side} straight punch from the ${hand} (${ahead > 0 ? 'jab' : 'cross'})`;
}

// frames: [{ t: seconds, points: MediaPipe world points or null }]
export function videoToMove(frames, name = 'video move') {
  const seen = frames.filter((f) => f.points);
  if (seen.length < 5) throw new Error('I could not find a person in enough of this video.');
  const times = frames.map((f) => f.t - frames[0].t);
  const body = {}, clear = {};
  let clearness = 0;
  for (const point of NAMES) {
    const samples = frames.map(({ points }) => {
      const p = points?.[P[point]];
      // MediaPipe measures down and away from the camera; we use up and towards it.
      return p ? { at: V(p.x, -p.y, -p.z), clear: p.visibility ?? 1 } : null;
    });
    clearness += seen.reduce((sum, f) => sum + (f.points[P[point]].visibility ?? 1), 0) / seen.length / NAMES.length;
    body[point] = cleanPath(times, samples);
    clear[point] = samples.map((p) => (p && p.clear >= tuning.minClear ? p.clear : 0));
    if (!body[point]) throw new Error(`I could never see the ${point.replace(/[FB]$/, '')} clearly. Film the whole body.`);
  }

  // Turn everything so the strike goes forward (to the right in the game).
  const strike = findStrike(times, body, clear);
  let forward = strike?.direction ?? V();
  if (forward.length() < 0.15) { // no strike, or it goes straight up: use the direction of the chest
    forward = V();
    times.forEach((_, i) => forward.add(flat(UP.clone().cross(body.shoulderF[i].clone().sub(body.shoulderB[i])))));
  }
  forward.normalize();
  // If nothing was found, say when a hidden hand may be the reason.
  const hidden = [['right', 'F'], ['left', 'B']].filter(([, side]) => clear['wrist' + side].filter((c) => c < 0.5).length > times.length * 0.3).map(([word]) => word);
  const label = strike ? nameStrike(strike, body, forward)
    : `no clear punch or kick${hidden.length ? ` (the ${hidden.join(' and ')} hand was hard to see)` : ''}`;
  const turn = Math.atan2(forward.z, forward.x);
  for (const path of Object.values(body)) for (const p of path) p.applyAxisAngle(UP, turn);

  const count = times.length;
  const world = Object.fromEntries(RIG.JOINTS.map((j) => [j, []]));
  const diff = (a, b, i) => body[a][i].clone().sub(body[b][i]);

  for (let i = 0; i < count; i++) {
    const hips = body.hipF[i].clone().add(body.hipB[i]).multiplyScalar(0.5);
    const chest = body.shoulderF[i].clone().add(body.shoulderB[i]).multiplyScalar(0.5);
    const torso = chest.sub(hips);
    world.spine.push(fromUpAndSide(torso, diff('shoulderF', 'shoulderB', i)));
    world.hips.push(fromUpAndSide(torso.clone().normalize().add(UP.clone().multiplyScalar(0.6)), diff('hipF', 'hipB', i)));
    const ears = diff('earF', 'earB', i).normalize();
    const face = body.nose[i].clone().sub(body.earF[i].clone().add(body.earB[i]).multiplyScalar(0.5));
    world.head.push(fromUpAndSide(ears.clone().cross(face), ears));
  }

  // Arms and legs: each has two bones and a hinge. A straight limb hides which way its hinge
  // faces, so we trust bent moments more and share that knowledge with nearby frames.
  const limb = (upperName, lowerName, [a, b, c], bendSign, bodyPart) => {
    const uppers = [], lowers = [], hinges = [];
    for (let i = 0; i < count; i++) {
      uppers.push(diff(b, a, i).normalize()); lowers.push(diff(c, b, i).normalize());
      const usual = V(0, 0, 1).applyQuaternion(world[bodyPart][i]).multiplyScalar(0.12);
      hinges.push(uppers[i].clone().cross(lowers[i]).multiplyScalar(bendSign).add(usual));
    }
    for (let i = 0; i < count; i++) {
      const hinge = V();
      for (let k = Math.max(0, i - 3); k <= Math.min(count - 1, i + 3); k++) hinge.addScaledVector(hinges[k], Math.exp(-((k - i) ** 2) / 4));
      world[upperName].push(fromUpAndSide(uppers[i].clone().negate(), hinge));
      world[lowerName].push(fromUpAndSide(lowers[i].clone().negate(), hinge));
    }
  };
  for (const s of ['F', 'B']) {
    limb('arm' + s, 'fore' + s, ['shoulder' + s, 'elbow' + s, 'wrist' + s], 1, 'spine');
    limb('thigh' + s, 'shin' + s, ['hip' + s, 'knee' + s, 'ankle' + s], -1, 'hips');
    for (let i = 0; i < count; i++) {
      const x = diff('toe' + s, 'heel' + s, i).normalize();
      const shinUp = V(0, 1, 0).applyQuaternion(world['shin' + s][i]);
      // The tracker is weak at foot angles. A foot close to the floor should lie nearly flat on it.
      const floor = Math.min(...['toeF', 'heelF', 'toeB', 'heelB'].map((point) => body[point][i].y));
      const lift = Math.min(body['toe' + s][i].y, body['heel' + s][i].y) - floor;
      const flatten = tuning.flatFeet * (1 - THREE.MathUtils.smoothstep(lift, 0.05, 0.18));
      x.y *= 1 - flatten;
      x.normalize();
      shinUp.lerp(UP, flatten).normalize();
      const z = x.clone().cross(shinUp).normalize();
      world['foot' + s].push(facing(x, z.clone().cross(x), z));
    }
  }

  // Put the body on the floor and keep the standing foot still, so the fighter never slides.
  const place = Array.from({ length: count }, (_, i) => {
    const at = {};
    for (const j of RIG.JOINTS) {
      const parent = RIG.PARENT[j];
      at[j] = parent ? V(...RIG.OFFSET[j]).applyQuaternion(world[parent][i]).add(at[parent]) : V();
    }
    const sole = {};
    for (const s of ['F', 'B']) sole[s] = [V(-0.04, -0.065), V(RIG.FOOT * 0.8, -0.065)].map((p) => p.applyQuaternion(world['foot' + s][i]).add(at['foot' + s]));
    const low = Math.min(...[...sole.F, ...sole.B].map((p) => p.y), ...['hips', 'head', 'shinF', 'shinB', 'foreF', 'foreB'].map((j) => at[j].y - 0.06));
    return { sole, low };
  });
  const hipsAt = [];
  let x = 0, z = 0;
  for (let i = 0; i < count; i++) {
    if (i > 0) {
      let total = 0; const slide = V();
      for (const s of ['F', 'B']) for (const k of [0, 1]) {
        const now = place[i].sole[s][k], then = place[i - 1].sole[s][k];
        const lift = Math.max(now.y - place[i].low, then.y - place[i - 1].low);
        const weight = Math.exp(-((lift / 0.035) ** 2)) + 1e-6;
        slide.addScaledVector(now.clone().sub(then), weight); total += weight;
      }
      x -= slide.x / total; z -= slide.z / total;
    }
    hipsAt.push(x, -place[i].low, z);
  }

  const tracks = [new THREE.VectorKeyframeTrack('hips.position', times, hipsAt)];
  for (const j of RIG.JOINTS) {
    const parent = RIG.PARENT[j], values = [];
    for (let i = 0; i < count; i++) {
      const spin = parent ? world[parent][i].clone().invert().multiply(world[j][i]) : world[j][i];
      values.push(...spin.toArray());
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${j}.quaternion`, times, values));
  }
  return {
    clip: new THREE.AnimationClip(name, times.at(-1), tracks),
    turn, // how far the video was turned, so the camera can show the same angle
    label,
    hitTime: strike ? times[strike.hit] : null,
    speed: strike?.speed ?? 0,
    found: seen.length / frames.length,
    clearness,
    strike,
  };
}
