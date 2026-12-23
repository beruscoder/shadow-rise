// Checks the body weight layer (weight.js) in a real fight. The feet are in weight-feet.test.js, so both can run at the same time.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { play } from './play-fight.js';

test('nothing breaks or goes through the floor in a whole fight, also when the picture is slow', () => {
  for (const every of [1, 3, 5]) play(900, (f) => ({ right: f % 90 < 30, punch: f % 40 === 35, kick: f % 70 === 60, jump: f % 200 === 150, crouch: f % 300 > 270, block: f % 230 > 210 }), (frame, place) => {
    for (const who of [0, 1]) for (const name of ['head', 'foreF', 'foreB', 'footF', 'footB', 'shinF', 'shinB']) {
      const at = place(who, name);
      assert.ok(Number.isFinite(at.x + at.y + at.z), `${name} at ${frame}`);
      assert.ok(at.y > 0.025, `${name} at ${at.y.toFixed(3)}, frame ${frame}, every ${every}`);
    }
  }, every);
});

test('a stronger hit moves the head further', () => {
  const far = (low) => { let start, most = 0; play(60, (f) => ({ punch: f === 25, crouch: low && f > 5 && f < 40 }), (frame, place, fight) => {
    const e = fight.fighters[1], at = place(1, 'head').sub(new THREE.Vector3(e.x, 0, e.z)); start ??= at; most = Math.max(most, at.distanceTo(start));
  }, 1, (fight) => { fight.fighters[0].x = fight.fighters[1].x - 0.9; }); return most; };
  const jab = far(false), uppercut = far(true);
  assert.ok(jab > 0.03 && uppercut > jab, `${jab.toFixed(3)} ${uppercut.toFixed(3)}`);
});
