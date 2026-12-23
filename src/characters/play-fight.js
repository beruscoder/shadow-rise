// Used by the tests only: plays a real fight with the real characters, without a picture.
import * as THREE from 'three';
import { createActor } from '../game/actor.js';
import { createFight, stepFight } from '../rules/fight.js';
import { king } from './king.js';
import { viking } from './viking.js';

const plain = new THREE.MeshBasicMaterial();
const materials = { body: plain, cloth: plain, skin: plain, clothSide: plain };
const actors = [king, viking].map((look) => createActor(materials, look)); // building them is slow, so every test uses the same two
// Plays a fight with keys(frame) for the first fighter. see(frame, place, fight) gets the world place of a joint.
export function play(frames, keys, see, every = 1, change) {
  const fight = createFight(['king', 'viking']);
  actors.forEach((actor) => actor.forget());
  change?.(fight);
  for (let frame = 0; frame < frames; frame++) {
    stepFight(fight, [keys(frame), {}]);
    if (frame % every) continue;
    fight.fighters.forEach((f, i) => actors[i].draw(f, f, every / 60, 1, null, actors[1 - i]));
    actors.forEach(({ root }) => root.updateMatrixWorld(true));
    see(frame, (who, name) => new THREE.Vector3().setFromMatrixPosition(actors[who].joints.find((j) => j.name === name).matrixWorld), fight, actors);
  }
}
