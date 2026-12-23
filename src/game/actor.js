// Draws one fighter: picks the body shape that fits what the rules say the fighter is doing.
import * as THREE from 'three';
import { FALL, FALLS } from '../characters/falls.js';
import { CRAWL } from '../characters/low.js';
import { weaponHurts } from '../characters/weapon-moves.js';
import { WEIGHT, createWeight } from '../characters/weight.js';
import { createStandin } from '../preview/standin.js';
import { isSideJump } from '../rules/fight.js';
import { MOVES, plainMove } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';

const BLEND = 0.09;     // seconds to melt from one body shape into the next
const QUICK = 0.035;    // the same, for attacks and hits, which must look sharp
const LOW = 0.13;       // for going down into a crawl and coming up
const SLOW = 0.2;       // and for the starting and winning poses
// How the body reacts to each move. Light hits to the head take turns between two reactions.
export const HURT = {
  jab: 'hurtHead', cross: 'hurtHead2', frontKick: 'hurtBody', lowKick: 'hurtLeg',
  hook: 'hurtHeadStrong', weapon: 'hurtBodyStrong', backHook: 'hurtHeadStrong2', roundhouse: 'hurtHeadStrong2',
  uppercut: 'hurtUp', frontUppercut: 'hurtUp', sideKick: 'hurtBodyStrong', reverseRoundhouse: 'hurtBodyStrong', weaponFull: 'hurtSpin',
};
const OTHER = { hurtHead: 'hurtHead2', hurtHead2: 'hurtHead' };
const REPEAT = 2;       // the last seconds of the winning pose that repeat
export const fallOf = (fighter) => FALL[plainMove(fighter.hurt)] ?? 'fall'; // how a knocked-out fighter falls
const FLOOR = { x: 10.6, z: 5.4 }; // metres from the middle to where the free floor ends, sideways and in depth
const TO_CAMERA = 0.6;  // how far the winner turns towards you
const SHAPES = ['idle', 'walk', 'crouch', 'jump', 'sideJump', 'crawl', 'roll', 'rollBack', 'blockHigh', 'blockLow', 'boost', ...Object.keys(FALLS), 'start', 'win', ...new Set(Object.values(HURT))];
const ATTACKS = Object.values(MOVES).flatMap((m) => [m.animation, m.scene?.animation ?? m.animation]);
const soft = (part) => part * part * (3 - 2 * part); // one shape melts into the next gently, without a jerk at either end
const TURN = 0.14;      // seconds to turn around
const SHOULDERS = 0.44; // in the guard the shoulders are turned this much (radians), so the hips turn to that side more easily
const AROUND = 16;      // how quickly the whole body turns when he crawls or rolls to the side
const LOOK = 1.15;      // while crawling he turns his head back to the enemy, up to this far (radians)
const HIPS = 14;        // how quickly the hips turn when he starts to walk sideways
// A side jump, from take-off (0) to landing (1), in radians: the body leans into it and then catches itself,
// the near leg reaches out to where he lands, and the other one pushes off and follows.
const LEAN = [[0, 0.2], [0.3, 0.3], [0.7, 0.02], [1, -0.16]], LEAD = [[0, 0.12], [0.4, 0.5], [0.8, 0.44], [1, 0.3]], TRAIL = [[0, 0.5], [0.25, 0.62], [0.65, 0.2], [1, 0.12]];
const along = (keys, t) => { const i = Math.max(keys.findIndex(([at]) => at >= t), 1), [a, from] = keys[i - 1], [b, to] = keys[i]; return THREE.MathUtils.lerp(from, to, THREE.MathUtils.smoothstep(t, a, b)); };
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(1, 0, 0);
// The direction of a roll, from straight at the enemy (0). Positive = to his left.
const rollTurn = ({ rollWay, rollSide, facing }) => Math.atan2(-rollSide * facing, rollWay * facing);
const nearest = (angle) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2)); // the same direction, between -half a turn and half a turn

// look: which character this is, such as king or viking from src/characters.
export function createActor(materials, look) {
  const { root, moves, joints, tips, weapon, update: moveCloth } = createStandin(materials, look);
  const CRAWLED = CRAWL.stride * look.size; // the same, for crawling
  const STRIDE = look.motion.walk.stride * look.size; // metres covered by one full walk cycle, so the feet do not slide
  const mixer = new THREE.AnimationMixer(root);
  const shapes = [...SHAPES, ...new Set(ATTACKS.filter((name) => moves.some((m) => m.name === name)))]; // only the attacks of his own style
  const actions = Object.fromEntries(shapes.map((name) => {
    const action = mixer.clipAction(moves.find((m) => m.name === name).clip).play();
    action.setEffectiveWeight(name === 'idle' ? 1 : 0);
    action.paused = true; // the game sets the time itself
    return [name, action];
  }));
  const length = (name) => actions[name].getClip().duration;
  const weights = Object.fromEntries(shapes.map((name) => [name, name === 'idle' ? 1 : 0]));
  const [hips, spine, thighF, thighB, head] = ['hips', 'spine', 'thighF', 'thighB', 'head'].map((name) => joints.find((j) => j.name === name));
  const still = joints.map((joint) => joint.quaternion.clone()), stillHips = hips.position.clone(); // the pure animation, before joints are turned further
  const weight = createWeight(root, joints), speedNow = new THREE.Vector3(), eyes = new THREE.Vector3(), foeEyes = new THREE.Vector3();
  let doing = null, beat = 0, landed = false;
  const turnMore = (joint, axis, by) => joint.quaternion.premultiply(twist.setFromAxisAngle(axis, by));
  let leap = 0, leapWay = 0, leapPart = 0; // a side jump: how much of it shows, to which side of the body, and how far along it is
  const twist = new THREE.Quaternion(), tilt = new THREE.Quaternion(), upright = new THREE.Vector3();
  let lowTurn = 0, crawled = 0; // crawling and rolling: how far the whole body is turned away from the enemy, and the part of a stride
  let last = null, hipTurn = 0, stride = 0, clock = 0, crouch = 0, angle = null, reaction = null, hurtFrame = Infinity;

  // x, y and z are the smooth position between two frames of the rules; mix is how far between them (0 to 1).
  // show: { name: 'start' or 'win', time } to pose instead of standing still. foe: the actor of the enemy.
  function draw(fighter, { x, y, z }, delta, mix, show, foe) {
    const movedX = last ? x - last.x : 0, movedZ = last ? z - last.z : 0, moved = Math.hypot(movedX, movedZ);
    last = { x, z };
    root.position.set(x, y, z);
    const posing = fighter.action === 'idle' ? show : null;
    const wanted = Math.atan2(-fighter.aimZ, fighter.aimX) - (posing?.name === 'win' ? fighter.facing * TO_CAMERA : 0);
    angle = angle === null ? wanted : angle + THREE.MathUtils.clamp(nearest(wanted - angle), (-Math.PI * delta) / TURN, (Math.PI * delta) / TURN);
    const rolling = fighter.action === 'roll', crawling = fighter.action === 'crawl';

    const grounded = ['idle', 'walk'].includes(fighter.action);
    const speed = delta > 0 ? moved / delta : 0;
    let shape = { air: 'jump', crouch: 'crouch', jumpStart: 'crouch', landing: 'crouch' }[fighter.action] ?? 'idle';
    if (grounded && speed > 0.25) shape = 'walk'; // also when being pushed
    if (posing) {
      shape = posing.name;
      const end = length(shape), over = posing.time - end;
      actions[shape].time = over < 0 ? posing.time : shape === 'win' ? end - REPEAT + (over % REPEAT) : end;
    }
    if (fighter.action === 'attack') {
      shape = MOVES[fighter.move].animation;
      actions[shape].time = Math.min((fighter.frame - 1 + mix) / 60, length(shape));
    }
    if (fighter.action === 'boost') {
      shape = 'boost';
      actions[shape].time = Math.min(Math.max(fighter.frame - 1 + mix, 0) / 60, length(shape));
    }
    if (fighter.action === 'scene') {
      shape = MOVES[fighter.move].scene.animation;
      actions[shape].time = Math.min(Math.max(fighter.frame - 1 + mix, 0) / 60, length(shape));
    }
    if (fighter.action === 'caught') { // hit again and again: he staggers, and never gets back into his guard
      shape = foe.hurts[plainMove(fighter.hurt)][fighter.strike];
      const long = foe.spirit?.holds ? Math.min(fighter.frame + mix, 9) : fighter.frame + mix; // he sways a little when the next strike takes a while
      actions[shape].time = (Math.min(long / 36, 0.6) - 0.05 * Math.sin(Math.max(long - 22, 0) * 0.13)) * length(shape);
    }
    if (fighter.action === 'hurt') {
      const { stun } = MOVES[fighter.hurt], hurt = HURT[plainMove(fighter.hurt)];
      // A new hit during an old reaction melts into the other one, instead of jumping back to the start of the same one.
      if (fighter.frame < hurtFrame) reaction = reaction === hurt && hurtFrame < Infinity ? OTHER[reaction] ?? reaction : hurt;
      shape = reaction;
      actions[shape].time = Math.min((fighter.frame + mix) / stun, 1) * length(shape);
    }
    hurtFrame = fighter.action === 'hurt' ? fighter.frame : Infinity;
    const blocking = ['block', 'guard'].includes(fighter.action);
    if (blocking) {
      shape = fighter.low ? 'blockLow' : 'blockHigh';
      actions[shape].time = fighter.action === 'guard' ? Math.min((fighter.frame + mix) / tuning.blockStun, 1) * length(shape) : 0;
    }
    if (fighter.action === 'down') {
      shape = fallOf(fighter);
      actions[shape].time = Math.min((fighter.frame + mix) / 60, length(shape));
      // Near the edge, pull him in while he falls, so he never lands beyond the floor.
      const part = Math.min(actions[shape].time / 0.5, 1), beyond = (at, most) => THREE.MathUtils.clamp(at, -most, most) - at;
      root.position.x += beyond(x - fighter.aimX * FALLS[shape].far, FLOOR.x) * part;
      root.position.z += beyond(z - fighter.aimZ * FALLS[shape].far, FLOOR.z) * part;
    }
    if (rolling) {
      shape = 'roll';
      if (Math.abs(rollTurn(fighter)) > Math.PI * 0.55) shape = 'rollBack'; // away from the enemy he goes over his back, so he keeps facing him
      actions[shape].time = Math.min((fighter.frame + mix) / 60, length(shape));
    }
    if (crawling) shape = 'crawl';
    const blend = weights.crawl > 0 && ['idle', 'walk', 'crouch', 'crawl'].includes(shape) || crawling ? LOW : rolling || blocking || ['attack', 'boost', 'scene', 'caught', 'hurt', 'down'].includes(fighter.action) ? QUICK : posing ? SLOW : BLEND;

    clock += delta * (1 + WEIGHT.breath * Math.max(1 - (fighter.health / tuning.health) * 2.2, 0)); // tired = quicker breath
    actions.idle.time = clock % length('idle');
    // Walking sideways: the hips and legs turn the way he goes, while the chest and fists stay on the enemy.
    // For more than a quarter turn he walks backwards instead, like a boxer.
    if (shape === 'walk' && moved > 1e-5) {
      const way = nearest(Math.atan2(-movedZ, movedX) - angle - SHOULDERS), back = Math.abs(way) > Math.PI / 2 + 0.1 * (Math.cos(way - hipTurn + SHOULDERS) < 0 ? -1 : 1);
      const goal = nearest(way + (back ? Math.PI : 0)) + SHOULDERS;
      hipTurn += (goal - hipTurn) * (1 - Math.exp(-delta * HIPS));
      stride += (moved * Math.cos(way + SHOULDERS - hipTurn)) / STRIDE;
    } else if (shape !== 'walk') hipTurn *= Math.exp(-delta * HIPS);
    // Crawling or rolling sideways turns the whole body that way. Backwards he keeps facing the enemy.
    let lowGoal = 0;
    if (rolling && fighter.frame < tuning.rollMove - 3) lowGoal = nearest(rollTurn(fighter) + (shape === 'rollBack' ? Math.PI : 0));
    if (crawling) {
      lowGoal = lowTurn;
      if (moved > 1e-5) {
        const way = nearest(Math.atan2(-movedZ, movedX) - angle), back = Math.abs(way) > Math.PI * 0.6;
        lowGoal = nearest(way + (back ? Math.PI : 0));
        crawled += (moved * Math.cos(way - lowTurn)) / CRAWLED;
      }
    }
    lowTurn += (lowGoal - lowTurn) * (1 - Math.exp(-delta * AROUND * (rolling ? 2 : 1)));
    root.rotation.y = angle + lowTurn;
    actions.crawl.time = THREE.MathUtils.euclideanModulo(crawled, 1) * length('crawl');
    actions.walk.time = THREE.MathUtils.euclideanModulo(stride, 1) * length('walk');
    // How deep to bend: all the way for a crouch, part of the way before and after a jump.
    const depth = { crouch: 1, crawl: 1, jumpStart: 0.55, landing: 0.6 * (1 - fighter.frame / (tuning.landing + 1)) }[fighter.action] ?? (blocking && fighter.low ? 1 : 0);
    crouch += THREE.MathUtils.clamp(depth - crouch, -delta / 0.12, delta / 0.08);
    actions.crouch.time = crouch * length('crouch');
    if (fighter.action === 'air') {
      const sideways = isSideJump(fighter), flight = (2 * (sideways ? tuning.jumpSidePower : tuning.jumpPower)) / tuning.gravity; // seconds in the air
      const part = THREE.MathUtils.clamp(0.5 - (fighter.vy / tuning.gravity) / flight, 0, 1);
      actions.jump.time = part * length('jump'); actions.sideJump.time = part * length('sideJump');
      if (sideways) {
        shape = 'sideJump';
        leapPart = part;
        if (moved > 1e-5) leapWay = Math.sign(movedX * Math.sin(angle) + movedZ * Math.cos(angle)); // 1 = to his right
      }
    }
    leap = THREE.MathUtils.clamp(leap + (shape === 'sideJump' ? delta / 0.05 : -delta / 0.13), 0, 1); // after landing it melts away

    let total = 0;
    for (const name in weights) {
      weights[name] = THREE.MathUtils.clamp(weights[name] + (name === shape ? delta : -delta) / blend, 0, 1);
      total += soft(weights[name]);
    }
    const share = (name) => soft(weights[name]) / (total || 1);
    for (const name in weights) actions[name].setEffectiveWeight(share(name));
    joints.forEach((joint, i) => joint.quaternion.copy(still[i])); hips.position.copy(stillHips);
    mixer.update(0);
    joints.forEach((joint, i) => still[i].copy(joint.quaternion)); stillHips.copy(hips.position);
    const turned = hipTurn * share('walk');
    turnMore(hips, UP, turned);
    turnMore(spine, UP, -turned);
    if (weights.crawl) { // his eyes stay on the enemy. The head sits on a bent back, so find which way is up for it
      upright.copy(UP).applyQuaternion(tilt.multiplyQuaternions(hips.quaternion, spine.quaternion).invert());
      turnMore(head, upright, -THREE.MathUtils.clamp(lowTurn, -LOOK, LOOK) * share('crawl'));
    }
    if (leap) {
      const [lead, trail] = leapWay > 0 ? [thighF, thighB] : [thighB, thighF], by = leapWay * leap;
      turnMore(hips, AHEAD, by * along(LEAN, leapPart));
      turnMore(lead, AHEAD, -by * along(LEAD, leapPart));
      turnMore(trail, AHEAD, by * along(TRAIL, leapPart));
    }
    addWeight(fighter, delta, shape, foe, movedX, movedZ);
    moveCloth(delta);
    if (['attack', 'scene'].includes(fighter.action)) weapon.update(actions[shape].getClip().weapon ?? null, actions[shape].time);
    else weapon.update(null, 0);
  }
  // The weight of the body: see src/characters/weight.js.
  function addWeight(fighter, delta, shape, foe, movedX, movedZ) {
    const { action, frame } = fighter, move = MOVES[fighter.move], begins = action !== doing || frame < beat;
    if (begins && ['hurt', 'guard', 'caught'].includes(action)) {
      const { damage } = MOVES[fighter.hurt];
      weight.jolt(plainMove(fighter.hurt), action === 'guard' ? 0.45 : THREE.MathUtils.clamp(0.6 + damage / 25, 0.7, 1.5));
    }
    if (begins && action === 'landing') weight.drop(0.9);
    // He feels his own blow when it lands: the enemy has just begun to react.
    if (action !== 'attack' || begins) landed = false;
    if (action === 'attack' && !landed && frame >= move.start && foe?.struck?.()) { landed = true; weight.jolt(plainMove(fighter.move), -0.3); }
    doing = action; beat = frame;

    // During a blow the pose is exact until it has landed. With a weapon in the hands it always is.
    const armed = Boolean(actions[shape].getClip().weapon);
    const loose = armed || (action === 'caught' && foe?.spirit?.holds) || ['scene', 'down', 'roll', 'crawl', 'boost'].includes(action) ? 0 : action === 'attack' ? (frame < move.start + move.active ? 0 : 0.8) : ['start', 'win'].includes(shape) ? 0.3 : 1;
    const feetStay = ['idle', 'blockHigh', 'blockLow', 'crouch', 'hurtHead', 'hurtHead2', 'hurtBody'].includes(shape) && !['air', 'jumpStart'].includes(action);
    let look = 0;
    if (foe && ['idle', 'walk'].includes(shape)) {
      head.getWorldPosition(eyes); foe.head.getWorldPosition(foeEyes);
      look = Math.atan2(foeEyes.y - eyes.y, Math.max(Math.hypot(foeEyes.x - eyes.x, foeEyes.z - eyes.z), 0.5)) * 0.7;
    }
    if (Math.hypot(movedX, movedZ) > 0.6) weight.forget(); // he was put somewhere else
    if (delta > 0) speedNow.set(movedX / delta, 0, movedZ / delta).clampLength(0, 6);
    if (['caught', 'air'].includes(action)) speedNow.set(0, 0, 0);
    weight.update(delta, { loose, stand: feetStay, low: ['crouch', 'blockLow'].includes(shape), speed: speedNow, health: fighter.health / tuning.health, look });
  }
  return { root, head, struck: () => ['hurt', 'guard'].includes(doing) && beat < 4, joints, tips: [...tips, ...weapon.tips], hurts: weaponHurts(look.weapon.style), power: look.power, boost: look.boost, draw, forget: () => { last = angle = null; hipTurn = leap = lowTurn = 0; weight.forget(); } };
}
