// Checks that what the rules call a hit matches what the animation shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStandin } from '../preview/standin.js';
import { MOVES } from '../rules/moves.js';

const plain = new THREE.MeshBasicMaterial();
const { root, moves, joints } = createStandin({ body: plain, cloth: plain });
const joint = Object.fromEntries(joints.map((j) => [j.name, j]));
const LIMB = { jab: 'foreF', cross: 'foreB', hook: 'foreF', uppercut: 'foreB', frontKick: 'footB', roundhouse: 'footB', lowKick: 'footB',
  sideKick: 'footB', backHook: 'foreB', reverseRoundhouse: 'footF', frontUppercut: 'foreF', questionKick: 'footB', spinningHook: 'footB' };

for (const [name, move] of Object.entries(MOVES)) {
  test(`${name} hits where the ${LIMB[name].startsWith('fore') ? 'fist' : 'foot'} is`, () => {
    const { clip } = moves.find((m) => m.name === move.animation);
    assert.equal(Math.round(clip.duration * 60), move.total);
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(clip).play();
    let furthest = 0;
    for (let frame = move.start; frame < move.start + move.active; frame++) {
      mixer.setTime(frame / 60); root.updateMatrixWorld(true);
      const tip = joint[LIMB[name]].localToWorld(LIMB[name].startsWith('fore') ? new THREE.Vector3(0, -0.29, 0) : new THREE.Vector3(0.05, -0.02, 0));
      assert.ok(tip.y > move.low - 0.08 && tip.y < move.high + 0.08, `frame ${frame}: height ${tip.y.toFixed(2)}`);
      furthest = Math.max(furthest, tip.x);
    }
    assert.ok(Math.abs(furthest - move.reach) < 0.13, `reaches ${furthest.toFixed(2)}`);
    mixer.stopAllAction();
  });
}
