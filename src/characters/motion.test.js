// Checks the movement of the real characters: feet that stay put, nobody under the floor, and a reaction for every move.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { HURT } from '../game/actor.js';
import { createStandin } from '../preview/standin.js';
import { MOVES, plainMove } from '../rules/moves.js';
import { archer } from './archer.js';
import { jaguar } from './jaguar.js';
import { FALL, FALLS } from './falls.js';
import { CRAWL } from './low.js';
import { king } from './king.js';
import { mirror } from './mirror.js';
import { samurai } from './samurai.js';
import { spartan } from './spartan.js';
import { viking } from './viking.js';

const plain = new THREE.MeshBasicMaterial();
const materials = { body: plain, cloth: plain, skin: plain, clothSide: plain };

for (const look of [king, viking, samurai, archer, spartan, jaguar, mirror]) {
  const { root, moves, joints } = createStandin(materials, look);
  root.scale.setScalar(1);
  const joint = Object.fromEntries(joints.map((j) => [j.name, j])), mixer = new THREE.AnimationMixer(root);
  // Calls see(time, place) 60 times a second, where place(name) is the position of a joint.
  function watch(name, see) {
    const { clip } = moves.find((m) => m.name === name);
    mixer.stopAllAction();
    const action = mixer.clipAction(clip).reset().play();
    action.setLoop(THREE.LoopOnce); action.clampWhenFinished = true;
    for (let frame = 0; frame <= Math.round(clip.duration * 60); frame++) {
      mixer.setTime(Math.min(frame / 60, clip.duration - 1e-6)); root.updateMatrixWorld(true);
      see(frame / 60, (j) => new THREE.Vector3().setFromMatrixPosition(joint[j].matrixWorld));
    }
  }

  for (const name of ['idle', 'start', 'win']) test(`${look.name}: feet stay in place during ${name}`, () => {
    const first = {};
    watch(name, (time, place) => { for (const foot of ['footF', 'footB']) {
      const at = place(foot); first[foot] ??= at;
      assert.ok(at.distanceTo(first[foot]) < 0.02, `${foot} moved ${at.distanceTo(first[foot]).toFixed(3)} at ${time.toFixed(2)}`);
    } });
  });

  test(`${look.name}: a foot on the floor does not slide while walking`, () => {
    const speed = look.motion.walk.stride / 0.8; let last = null;
    watch('walk', (time, place) => {
      const x = place('footF').x + time * speed;
      if (time > 0.1 && time < 0.27) { if (last !== null) assert.ok(Math.abs(x - last) < 0.004, `slid ${(x - last).toFixed(4)} at ${time.toFixed(2)}`); last = x; }
    });
  });

  test(`${look.name}: hands and feet do not slide while crawling, and he stays low`, () => {
    const last = {};
    watch('crawl', (time, place) => {
      for (const [name, from, to] of [['footB', 0.04, 0.3], ['footF', 0.34, 0.6]]) {
        const x = place(name).x + (time * CRAWL.stride) / CRAWL.time;
        if (time > from && time < to) { if (last[name] !== undefined) assert.ok(Math.abs(x - last[name]) < 0.004, `${name} slid ${(x - last[name]).toFixed(4)} at ${time.toFixed(2)}`); last[name] = x; }
      }
      for (const j of joints) assert.ok(place(j.name).y < 0.75, `${j.name} at ${place(j.name).y.toFixed(2)}`);
    });
  });

  test(`${look.name}: a roll begins and ends in the guard`, () => {
    for (const name of ['roll', 'rollBack']) {
      const ends = []; let turned = Infinity;
      watch(name, (_, place) => { ends.push(place('head')); turned = Math.min(turned, place('head').y - place('hips').y); });
      assert.ok(ends[0].distanceTo(ends.at(-1)) < 0.03, `${name}: ${ends[0].distanceTo(ends.at(-1))}`);
      assert.ok(turned < -0.1, 'he goes head over heels');
    }
  });

  test(`${look.name}: no body part goes through the floor`, () => {
    for (const { name } of moves.filter((m) => m.name !== 'jump')) watch(name, (time, place) => {
      for (const j of ['head', 'foreF', 'foreB', 'shinF', 'shinB', 'footF', 'footB']) assert.ok(place(j).y > 0.03, `${name}: ${j} at ${place(j).y.toFixed(2)}, ${time.toFixed(2)} s`);
    });
  });

  test(`${look.name}: reactions end where they began, and falls end lying down`, () => {
    for (const name of new Set(Object.values(HURT))) {
      let start, end;
      watch(name, (_, place) => { end = place('foreF'); start ??= end; });
      assert.ok(start.distanceTo(end) < 0.02, name);
    }
    for (const name of new Set(Object.values(FALL))) {
      let head; const far = [];
      watch(name, (_, place) => { head = place('head'); for (const j of ['head', 'footF', 'footB']) far.push(-place(j).x); });
      assert.ok(head.y < 0.35, `${name}: head at ${head.y.toFixed(2)}`);
      assert.ok(Math.max(...far) < FALLS[name].far + 0.05, `${name} reaches ${Math.max(...far).toFixed(2)} m`);
    }
  });
}

test('every move has a reaction and a knockout fall', () => { for (const list of [HURT, FALL]) assert.deepEqual(Object.keys(list).sort(), [...new Set(Object.keys(MOVES).map(plainMove))].sort()); });
