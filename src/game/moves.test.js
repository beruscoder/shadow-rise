// Checks that what the rules call a hit matches what the animation shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStandin } from '../preview/standin.js';
import { archer } from '../characters/archer.js';
import { jaguar } from '../characters/jaguar.js';
import { king } from '../characters/king.js';
import { mirror } from '../characters/mirror.js';
import { samurai } from '../characters/samurai.js';
import { spartan } from '../characters/spartan.js';
import { viking } from '../characters/viking.js';
import { MOVES, finisherOf, moveOf } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';

const plain = new THREE.MeshBasicMaterial();
const PLAIN = { jab: 'foreF', cross: 'foreB', hook: 'foreF', uppercut: 'foreB', frontKick: 'footB', roundhouse: 'footB', lowKick: 'footB',
  sideKick: 'footB', backHook: 'foreB', reverseRoundhouse: 'footF', frontUppercut: 'foreF' };
// The part of the body that hits, where a style uses another one.
const LIMB = { plain: PLAIN, viking: { ...PLAIN, hook: 'head', frontKick: 'footF', reverseRoundhouse: 'foreF' }, jaguar: { ...PLAIN, frontKick: 'footF', reverseRoundhouse: 'foreF' } };
const TIP = { fore: [0, -0.29, 0], foot: [0.05, -0.02, 0], head: [0.1, 0.12, 0] };

for (const [style, look] of [['plain'], ['viking', viking], ['jaguar', jaguar]]) {
  const { root, moves, joints } = createStandin({ body: plain, cloth: plain, skin: plain, clothSide: plain }, look);
  root.scale.setScalar(1);
  const joint = Object.fromEntries(joints.map((j) => [j.name, j]));
  for (const [slot, limb] of Object.entries(LIMB[style])) {
    const name = style === 'plain' ? slot : `${style}-${slot}`, move = MOVES[name];
    test(`${name} hits where the ${limb.slice(0, 4)} is`, () => {
      const { clip } = moves.find((m) => m.name === move.animation);
      assert.equal(Math.round(clip.duration * 60), move.total);
      const mixer = new THREE.AnimationMixer(root);
      mixer.clipAction(clip).play();
      let furthest = 0;
      for (let frame = 0; frame < move.total; frame++) {
        mixer.setTime(frame / 60); root.updateMatrixWorld(true);
        for (const j of joints) assert.ok(new THREE.Vector3().setFromMatrixPosition(j.matrixWorld).y > 0.04, `${j.name} goes into the floor at frame ${frame}`);
        if (frame < move.start || frame >= move.start + move.active) continue;
        const tip = joint[limb].localToWorld(new THREE.Vector3(...TIP[limb.slice(0, 4)]));
        assert.ok(tip.y > move.low - 0.08 && tip.y < move.high + 0.08, `frame ${frame}: height ${tip.y.toFixed(2)}`);
        furthest = Math.max(furthest, tip.x);
      }
      assert.ok(Math.abs(furthest - move.reach) < 0.13, `reaches ${furthest.toFixed(2)}`);
      mixer.stopAllAction();
    });
  }
}

// ---- weapons: every strike touches the enemy at the moment the rules say, and the weapon never goes through the floor
const REACH = { sabre: 0.86, axe: 0.56, long: 0.8, straight: 0.84, leaf: 0.6, club: 0.68 };
for (const look of [king, viking, samurai, archer, spartan, jaguar, mirror]) {
  const all = createStandin({ body: plain, cloth: plain, skin: plain, clothSide: plain }, look).moves;
  test(`${look.name}: weapon strikes land when the rules say`, () => {
    for (const name of ['weapon', 'weaponFull', ...(finisherOf(look.style) ? ['weaponFinish'] : [])]) {
      const { start, total, scene } = MOVES[moveOf(look.style, name)], strikes = scene.hits.filter((hit) => !hit.spirit);
      for (const [clipName, frames, long] of [[name === 'weaponFinish' ? 'weaponFull' : name, [start], total], [scene.animation, [0, ...strikes.map((h) => h.at)], scene.total]]) {
        const { clip } = all.find((m) => m.name === clipName), list = clip.weapon;
        assert.equal(Math.round(clip.duration * 60), long);
        if (look.weapon.style === 'bow') { assert.deepEqual(list.shots.map((t) => Math.round(t * 60)), frames.filter(Boolean)); continue; }
        const tip = (n) => new THREE.Vector3(0, REACH[look.weapon.right], 0).applyQuaternion(list.F.spin[n]).add(list.F.grip[n]).multiplyScalar(look.size);
        for (const frame of frames) assert.ok(tip(frame * 3).x > tuning.sceneApart - 0.3 && Math.abs(tip(frame * 3).z) < 0.4, `${clipName} ${frame}: point at ${tip(frame * 3).toArray().map((v) => v.toFixed(2))}`);
        for (let n = 0; n < list.F.grip.length; n++) if (n / list.rate > list.out && n / list.rate < list.in) assert.ok(tip(n).y > 0.02, `${clipName}: ${tip(n).y.toFixed(2)} m high at ${(n / list.rate).toFixed(2)} s`);
      }
    }
  });
}
