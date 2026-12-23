// Draws one fighter: picks the body shape that fits what the rules say the fighter is doing.
import * as THREE from 'three';
import { createStandin } from '../preview/standin.js';
import { MOVES } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';

const BLEND = 0.09;     // seconds to melt from one body shape into the next
const QUICK = 0.035;    // the same, for attacks and hits, which must look sharp
const HURT = { head: 'hurtHead', body: 'hurtBody', leg: 'hurtLeg' };
const SHAPES = ['idle', 'walk', 'crouch', 'jump', 'blockHigh', 'blockLow', 'fall', ...Object.values(HURT), ...Object.values(MOVES).map((m) => m.animation)];
const TURN = 0.14;      // seconds to turn around
const STRIDE = 1.64;    // metres covered by one full walk cycle, so the feet do not slide

// look: which character this is, such as king or viking from src/characters.
export function createActor(materials, look) {
  const { root, moves, joints, tips, update: moveCloth } = createStandin(materials, look);
  const mixer = new THREE.AnimationMixer(root);
  const actions = Object.fromEntries(SHAPES.map((name) => {
    const action = mixer.clipAction(moves.find((m) => m.name === name).clip).play();
    action.setEffectiveWeight(name === 'idle' ? 1 : 0);
    action.paused = true; // the game sets the time itself
    return [name, action];
  }));
  const length = (name) => actions[name].getClip().duration;
  const weights = Object.fromEntries(SHAPES.map((name) => [name, name === 'idle' ? 1 : 0]));
  let lastX = null, stride = 0, clock = 0, crouch = 0, angle = null;

  // x and y are the smooth position between two frames of the rules; mix is how far between them (0 to 1).
  function draw(fighter, x, y, delta, mix) {
    const moved = lastX === null ? 0 : x - lastX;
    lastX = x;
    root.position.set(x, y, 0);
    const wanted = fighter.facing === 1 ? 0 : Math.PI;
    angle = angle === null ? wanted : THREE.MathUtils.clamp(wanted, angle - (Math.PI * delta) / TURN, angle + (Math.PI * delta) / TURN);
    root.rotation.y = angle;

    const grounded = ['idle', 'walk'].includes(fighter.action);
    const speed = delta > 0 ? Math.abs(moved) / delta : 0;
    let shape = { air: 'jump', crouch: 'crouch', jumpStart: 'crouch', landing: 'crouch' }[fighter.action] ?? 'idle';
    if (grounded && speed > 0.25) shape = 'walk'; // also when being pushed
    if (fighter.action === 'attack') {
      shape = MOVES[fighter.move].animation;
      actions[shape].time = Math.min((fighter.frame - 1 + mix) / 60, length(shape));
    }
    if (fighter.action === 'hurt') {
      const { part, stun } = MOVES[fighter.hurt];
      shape = HURT[part];
      actions[shape].time = Math.min((fighter.frame + mix) / stun, 1) * length(shape);
    }
    const blocking = ['block', 'guard'].includes(fighter.action);
    if (blocking) {
      shape = fighter.low ? 'blockLow' : 'blockHigh';
      actions[shape].time = fighter.action === 'guard' ? Math.min((fighter.frame + mix) / tuning.blockStun, 1) * length(shape) : 0;
    }
    if (fighter.action === 'down') {
      shape = 'fall';
      actions.fall.time = Math.min((fighter.frame + mix) / 60, length('fall'));
    }
    const blend = blocking || ['attack', 'hurt', 'down'].includes(fighter.action) ? QUICK : BLEND;

    clock += delta;
    actions.idle.time = clock % length('idle');
    if (shape === 'walk') stride += (moved * fighter.facing) / STRIDE;
    actions.walk.time = THREE.MathUtils.euclideanModulo(stride, 1) * length('walk');
    // How deep to bend: all the way for a crouch, part of the way before and after a jump.
    const depth = { crouch: 1, jumpStart: 0.55, landing: 0.6 * (1 - fighter.frame / (tuning.landing + 1)) }[fighter.action] ?? (blocking && fighter.low ? 1 : 0);
    crouch += THREE.MathUtils.clamp(depth - crouch, -delta / 0.12, delta / 0.08);
    actions.crouch.time = crouch * length('crouch');
    if (fighter.action === 'air') {
      const flight = (2 * tuning.jumpPower) / tuning.gravity; // seconds in the air
      actions.jump.time = THREE.MathUtils.clamp(0.5 - (fighter.vy / tuning.gravity) / flight, 0, 1) * length('jump');
    }

    let total = 0;
    for (const name in weights) {
      weights[name] = THREE.MathUtils.clamp(weights[name] + (name === shape ? delta : -delta) / blend, 0, 1);
      total += weights[name];
    }
    for (const name in weights) actions[name].setEffectiveWeight(weights[name] / (total || 1));
    mixer.update(0);
    moveCloth(delta);
  }
  return { root, joints, tips, draw, forget: () => { lastX = angle = null; } };
}
