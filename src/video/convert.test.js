// Checks the converter against moves where we know the right answer: our own fighter performs a
// move, we write down where the body points are, and the converter has to rebuild the move from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStandin } from '../preview/standin.js';
import { videoToMove } from './convert.js';

const plain = new THREE.MeshBasicMaterial();
const fighter = () => {
  const f = createStandin({ body: plain, cloth: plain });
  f.at = Object.fromEntries(f.joints.map((j) => [j.name, j]));
  f.mixer = new THREE.AnimationMixer(f.root);
  f.pose = (clip, t) => {
    f.mixer.stopAllAction();
    const action = f.mixer.clipAction(clip).reset().setLoop(THREE.LoopOnce).play();
    action.clampWhenFinished = true; action.time = t;
    f.mixer.update(0); f.root.updateMatrixWorld(true);
  };
  return f;
};

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
const LIMBS = [['arm', 'fore'], ['thigh', 'shin']];

function film(source, clip, { cameraTurn = 0, noise = 0, gap = [] } = {}) {
  const frames = [];
  for (let n = 0; n <= Math.round(clip.duration * 30); n++) {
    const t = Math.min(n / 30, clip.duration);
    source.pose(clip, t);
    const middle = source.at.hips.getWorldPosition(new THREE.Vector3());
    const point = (joint, x = 0, y = 0, z = 0) => {
      const p = source.at[joint].localToWorld(new THREE.Vector3(x, y, z)).sub(middle).applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraTurn);
      return { x: p.x + random() * noise, y: -p.y + random() * noise, z: -p.z + random() * noise, visibility: 1 };
    };
    const points = Array(33).fill(null);
    points[0] = point('head', 0.12, 0.14); points[7] = point('head', 0, 0.14, -0.08); points[8] = point('head', 0, 0.14, 0.08);
    for (const [s, k] of [['B', 0], ['F', 1]]) {
      points[11 + k] = point('arm' + s); points[13 + k] = point('fore' + s); points[15 + k] = point('fore' + s, 0, -0.27);
      points[23 + k] = point('thigh' + s); points[25 + k] = point('shin' + s); points[27 + k] = point('foot' + s);
      points[29 + k] = point('foot' + s, -0.04, -0.065); points[31 + k] = point('foot' + s, 0.17, -0.065);
    }
    frames.push({ t, points: gap.includes(n) ? null : points });
  }
  return frames;
}

// Average angle, in degrees, between where each arm and leg bone should point and where it does.
// The converter turns the whole move so the strike faces forward, so the original gets the same turn.
function limbError(source, original, copy, result) {
  let total = 0, count = 0, worst = 0;
  const down = (f, joint) => new THREE.Vector3(0, -1, 0).transformDirection(f.at[joint].matrixWorld);
  for (let t = 0; t < original.duration; t += 1 / 30) {
    source.pose(original, t); copy.pose(result.clip, t);
    for (const pair of LIMBS) for (const part of pair) for (const s of ['F', 'B']) {
      const angle = THREE.MathUtils.radToDeg(down(source, part + s).applyAxisAngle(new THREE.Vector3(0, 1, 0), result.turn).angleTo(down(copy, part + s)));
      total += angle; count++; worst = Math.max(worst, angle);
    }
  }
  return { average: total / count, worst };
}

const source = fighter(), copy = fighter();
for (const { name, clip } of source.moves.filter((m) => m.name !== 'fall')) {
  test(`copies ${name}`, (t) => {
    const result = videoToMove(film(source, clip));
    const error = limbError(source, clip, copy, result);
    t.diagnostic(`${name}: average ${error.average.toFixed(1)}°, worst ${error.worst.toFixed(0)}°, seen as: ${result.label}`);
    assert.ok(error.average < 12, `average error was ${error.average}`);
  });
}

test('recognises punches and kicks', () => {
  const see = (name) => videoToMove(film(source, source.moves.find((m) => m.name === name).clip)).label;
  assert.match(see('punch'), /left straight punch.*cross/);
  assert.match(see('Roundhouse'), /left leg, high swinging/);
  assert.match(see('Front kick'), /left leg, .*straight/);
  assert.match(see('Side kick'), /left leg, .*straight/);
  assert.match(see('Low kick'), /left leg, low/);
  assert.match(see('Reverse roundhouse'), /right leg/);
  assert.match(see('idle'), /no clear/);
});

// Made-up punches: the fighter stands on guard and one fist follows a path of our choosing.
// Numbers are metres from the shoulder: forward, up, outward.
const GUARD = [0.2, -0.02, -0.05];
const PUNCHES = {
  straight: { path: [GUARD, GUARD, [0.5, 0, -0.1], [0.5, 0, -0.1], GUARD], elbow: [0, -1, 0] },
  hook: { path: [GUARD, [0.1, 0, 0.35], [0.38, 0, -0.15], [0.38, 0, -0.15], GUARD], elbow: [0, 0.2, 1] },
  uppercut: { path: [GUARD, [0.15, -0.35, 0.05], [0.32, 0.08, -0.1], [0.32, 0.08, -0.1], GUARD], elbow: [0, -1, 0] },
};
function makePunch(kind, side, { seconds = 1, cameraTurn = 0, noise = 0, hideOther = false } = {}) {
  const guard = film(source, source.moves.find((m) => m.name === 'idle').clip)[0].points;
  const { path, elbow } = PUNCHES[kind], out = side === 'right' ? 1 : -1;
  const up = new THREE.Vector3(0, 1, 0), count = Math.round(seconds * 30);
  return Array.from({ length: count + 1 }, (_, n) => {
    const at = guard.map((p) => p && new THREE.Vector3(p.x, -p.y, -p.z));
    const along = (n / count) * (path.length - 1), k = Math.min(Math.floor(along), path.length - 2);
    const put = (word, from, to, mix) => {
      const right = word === 'right' ? 1 : 0, sign = right ? 1 : -1;
      const reach = new THREE.Vector3(...from).lerp(new THREE.Vector3(...to), THREE.MathUtils.smoothstep(mix, 0, 1));
      reach.z *= sign;
      const pole = new THREE.Vector3(elbow[0], elbow[1], elbow[2] * sign).projectOnPlane(reach.clone().normalize()).normalize();
      const bend = Math.sqrt(Math.max(0, 0.275 ** 2 - reach.lengthSq() / 4));
      at[15 + right] = at[11 + right].clone().add(reach);
      at[13 + right] = at[11 + right].clone().addScaledVector(reach, 0.5).addScaledVector(pole, bend);
    };
    put(out > 0 ? 'left' : 'right', GUARD, GUARD, 0);
    put(side, path[k], path[k + 1], along - k);
    // A hidden arm: the tracker guesses, badly, and says it is unsure.
    const other = out > 0 ? [13, 15] : [14, 16];
    if (hideOther) for (const p of other) at[p].add(new THREE.Vector3(random(), random(), random()).multiplyScalar(0.2));
    return { t: n / 30, points: at.map((p, i) => {
      if (!p) return null;
      p.applyAxisAngle(up, cameraTurn);
      return { x: p.x + random() * noise, y: -p.y + random() * noise, z: -p.z + random() * noise, visibility: hideOther && other.includes(i) ? 0.45 : 1 };
    }) };
  });
}

for (const kind of Object.keys(PUNCHES)) {
  test(`names a ${kind} with either hand, fast or slow, from any side`, () => {
    for (const side of ['left', 'right']) for (const seconds of [0.8, 1.5, 2.4]) for (const cameraTurn of [0, 0.8, -2]) for (const hideOther of [false, true]) {
      const { label } = videoToMove(makePunch(kind, side, { seconds, cameraTurn, hideOther, noise: 0.01 }));
      assert.ok(label.startsWith(`${side} ${kind}`), `${side} ${kind}, ${seconds} s, camera ${cameraTurn}, other hand hidden ${hideOther}: called "${label}"`);
    }
  });
}

test('a shaky hidden hand on its own is not a punch', () => {
  for (let i = 0; i < 300; i++) {
    const frames = makePunch('straight', 'right', { hideOther: true }).slice(0, 7);
    assert.match(videoToMove(frames).label, /no clear/);
  }
});

test('a strike always goes forward, whichever way it was filmed', () => {
  const { clip } = source.moves.find((m) => m.name === 'punch');
  for (const cameraTurn of [0, 1, Math.PI, -2]) {
    const result = videoToMove(film(source, clip, { cameraTurn }));
    copy.pose(result.clip, result.hitTime);
    const reach = copy.at.foreB.localToWorld(new THREE.Vector3(0, -0.27, 0)).sub(copy.at.hips.getWorldPosition(new THREE.Vector3()));
    assert.ok(reach.x > 0.5 && Math.abs(reach.z) < 0.2, `fist went to ${reach.x.toFixed(2)}, ${reach.z.toFixed(2)}`);
  }
});

test('survives shaking and missing frames', () => {
  const { clip } = source.moves.find((m) => m.name === 'punch');
  const result = videoToMove(film(source, clip, { noise: 0.02, gap: [3, 4, 11] }));
  assert.ok(limbError(source, clip, copy, result).average < 14);
  for (const track of result.clip.tracks) assert.ok(track.values.every(Number.isFinite));
});

test('says so when nobody is in the video', () => {
  assert.throws(() => videoToMove(Array.from({ length: 30 }, (_, i) => ({ t: i / 30, points: null }))), /could not find a person/);
});
