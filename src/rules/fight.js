// The fight rules. No drawing, page, clock or keyboard in here, so the same rules can run without
// graphics when AI fighters are trained. Call stepFight 60 times for every second of fighting.
import { ENERGY_MOVES, MOVES, STYLES, finisherOf, moveOf } from './moves.js';
import { tuning } from './tuning.js';

const STEP = 1 / 60;
const NO_INPUT = { left: false, right: false, inside: false, outside: false, jump: false, crouch: false, punch: false, kick: false, special: false, block: false, dodge: false, boost: false };
const PRESSES = [...Object.keys(STYLES.plain), 'special', 'dodge', 'boost'];
const FREE = ['idle', 'walk', 'crouch', 'crawl', 'block']; // while doing these you can start anything

// The floor is flat: x and z say where on it a fighter stands, y is the height above it.
// The picture is seen from the side of the line between the two fighters. fight.turn is how far (in radians) that line has
// turned since the start, and fight.swapped is true while the first fighter is on the right. "right" always means right in the picture, and "inside" means away from the viewer.
// aimX, aimZ: the direction a fighter looks and hits (length 1). facing: 1 when that is to the right in the picture, or -1.

// action is one of: idle, walk, crouch, crawl, roll, jumpStart, air, landing, attack, hurt,
// block (holding a block), guard (just blocked a hit), down (knocked out), boost (powering up),
// scene (doing the strikes of an energy move) and caught (being hit by them). frame counts how long it has lasted.
const newFighter = (x, facing, style) => ({
  style,                             // which set of punches and kicks he uses, see STYLES in moves.js
  x, y: 0, z: 0, vx: 0, vy: 0, vz: 0, facing, aimX: facing, aimZ: 0, action: 'idle', frame: 0,
  jumpWay: 0, jumpSide: 0,           // the direction of the next jump
  rollWay: 0, rollSide: 0, rollRest: 0, // the direction of the roll, and the frames to wait before the next one
  move: null, landed: false,         // the attack being done, and whether it has already touched the enemy
  combo: false,                      // whether it got past the block, so the next move of a combo may follow
  low: false,                        // blocking low (crouched) instead of high
  strike: 0,                         // during a scene: how many of its strikes have landed
  health: tuning.health,
  boost: 0, boosted: false,          // frames left of the booster, and whether it was already used in this round
  hurt: null,                        // the name of the move that hit this fighter
  energy: 0,
  held: { punch: false, kick: false, special: false, dodge: false, boost: false }, want: null, // buttons held, and the last press still waiting to be used
});

// styles: the fighting style of each fighter.
export function createFight(styles = ['plain', 'plain']) {
  // events: what happened in the last frame, for drawing and sound.
  // over: null while fighting, then { winner }: 0 or 1, or null if both fell at the same moment.
  // (match.js also ends a fight when time runs out.)
  return { frame: 0, turn: 0, swapped: false, events: [], over: null, fighters: [newFighter(-tuning.startApart / 2, 1, styles[0]), newFighter(tuning.startApart / 2, -1, styles[1])] };
}

const clamp = (value, most) => Math.min(Math.max(value, -most), most);

// Changes the speed towards the wanted one, by no more than `most`.
function steer(fighter, wantedX, wantedZ, most) {
  const dx = wantedX - fighter.vx, dz = wantedZ - fighter.vz, far = Math.hypot(dx, dz);
  if (far <= most) { fighter.vx = wantedX; fighter.vz = wantedZ; return; }
  fighter.vx += (dx / far) * most;
  fighter.vz += (dz / far) * most;
}

// Looks at the enemy. facing changes only when the two have really swapped sides, see turnView.
function face(fighter, enemy, facing) {
  fighter.facing = facing;
  const dx = enemy.x - fighter.x, dz = enemy.z - fighter.z, far = Math.hypot(dx, dz);
  if (far > 1e-6) { fighter.aimX = dx / far; fighter.aimZ = dz / far; }
}

function start(fighter, action) {
  if (fighter.action === action) return;
  fighter.action = action;
  fighter.frame = 0;
}

// The speed [x, z] for going right (way: -1, 0 or 1) and outside (side: -1, 0 or 1).
// Left and right go straight to or from the enemy; inside and outside go around him, at the same distance.
function speedFor(fighter, enemy, turn, way, side, forward, back, around) {
  let x = fighter.aimX * fighter.facing, z = fighter.aimZ * fighter.facing;
  if (x * Math.cos(turn) - z * Math.sin(turn) < 0) { x = Math.cos(turn); z = -Math.sin(turn); } // just jumped over him
  const both = way && side ? Math.SQRT1_2 : 1; // walking diagonally is not faster
  const along = way * (way === fighter.facing ? forward : back) * both;
  // Very close, go around him a little slower, so the picture can keep up.
  const across = side * Math.min(around, Math.hypot(enemy.x - fighter.x, enemy.z - fighter.z) * tuning.turnMost) * both;
  const quick = fighter.boost ? tuning.boostSpeed : 1;
  return [(x * along - z * across) * quick, (z * along + x * across) * quick];
}

// A side jump goes around the enemy; a jump that also goes left or right is a normal, high one.
export const isSideJump = (fighter) => fighter.jumpSide !== 0 && fighter.jumpWay === 0;

function startAttack(fighter, name) {
  Object.assign(fighter, { action: 'attack', frame: 0, move: name, landed: false, combo: false, want: null });
  fighter.energy -= MOVES[name].cost ?? 0;
}

// The strongest energy move this fighter can pay for, or undefined.
export function energyMove(fighter) {
  const name = ENERGY_MOVES.find((move) => MOVES[move].cost <= fighter.energy);
  return name && moveOf(fighter.style, name);
}

// Which attack a remembered press starts for a fighter who is free to move, or undefined for none.
const attackFor = (fighter, { button, crouching }) => (['dodge', 'boost'].includes(button) ? undefined : button === 'special' ? energyMove(fighter) : STYLES[fighter.style][button][crouching ? 'crouching' : 'standing']);

const gainEnergy = (fighter, amount) => { fighter.energy = Math.min(fighter.energy + amount, tuning.energyFull); };

// Remembers a fresh button press for a moment, so pressing slightly early still works.
function listen(fighter, input) {
  const waits = fighter.want?.button === 'dodge' && input.dodge; // while dodge is held, it waits for you to pick a direction
  if (fighter.want && !waits && ++fighter.want.age > tuning.rememberPress) fighter.want = null;
  for (const button of PRESSES) {
    if (input[button] && !fighter.held[button]) fighter.want = { button, crouching: Boolean(input.crouch), age: 0 };
    fighter.held[button] = Boolean(input[button]);
  }
}

// A roll goes where you were pressing when it began. One towards the enemy stops in front of him instead of pushing him away.
function rollSpeed(fighter, enemy, turn) {
  const { rollWay, rollSide } = fighter, close = Math.hypot(enemy.x - fighter.x, enemy.z - fighter.z) <= tuning.bodyWidth + tuning.rollSpeed * STEP;
  return speedFor(fighter, enemy, turn, close && rollWay === fighter.facing ? 0 : rollWay, rollSide, tuning.rollSpeed, tuning.rollSpeed, tuning.rollSpeed);
}

function control(fighter, enemy, input, turn) {
  listen(fighter, input);

  const way = Number(input.right) - Number(input.left), side = Number(input.outside) - Number(input.inside);
  if (fighter.action === 'landing' && fighter.frame >= tuning.landing) start(fighter, 'idle');
  if (fighter.rollRest > 0) fighter.rollRest--;
  if (fighter.action === 'roll' && fighter.frame >= tuning.rollTime) { fighter.rollRest = tuning.rollRest; start(fighter, 'idle'); }
  if (fighter.action === 'hurt' && fighter.y === 0 && fighter.frame >= MOVES[fighter.hurt].stun) start(fighter, 'idle');
  if (fighter.action === 'boost' && fighter.frame === tuning.boostStart) { fighter.boost = tuning.boostTime; fighter.boosted = true; }
  if (fighter.action === 'boost' && fighter.frame >= tuning.boostPose) start(fighter, 'idle');
  if (fighter.action === 'guard' && fighter.frame >= tuning.blockStun) start(fighter, 'idle');
  if (fighter.action === 'scene' && fighter.frame >= MOVES[fighter.move].scene.total) start(fighter, 'idle');
  if (fighter.action === 'attack') {
    const move = MOVES[fighter.move];
    const follow = fighter.combo && fighter.want && move.next?.[fighter.want.button];
    if (follow && fighter.frame >= move.start + move.active + tuning.chainWait) { face(fighter, enemy, fighter.facing); startAttack(fighter, follow); } // each move of a combo aims again
    else if (fighter.frame >= move.total) start(fighter, 'idle');
  }

  const attack = FREE.includes(fighter.action) && fighter.want && attackFor(fighter, fighter.want);
  if (attack) {
    startAttack(fighter, attack);
  } else if (FREE.includes(fighter.action) && fighter.want?.button === 'boost' && !fighter.boosted) {
    fighter.want = null;
    start(fighter, 'boost');
  } else if (FREE.includes(fighter.action) && fighter.want?.button === 'dodge' && (way || side) && !fighter.rollRest) {
    Object.assign(fighter, { rollWay: way, rollSide: side, want: null });
    start(fighter, 'roll');
  } else if (fighter.action === 'jumpStart') {
    if (way || side) { fighter.jumpWay = way; fighter.jumpSide = side; } // you can still pick the direction while the knees bend
    if (fighter.frame >= tuning.jumpStart) {
      start(fighter, 'air');
      fighter.vy = isSideJump(fighter) ? tuning.jumpSidePower : tuning.jumpPower;
      [fighter.vx, fighter.vz] = speedFor(fighter, enemy, turn, fighter.jumpWay, fighter.jumpSide, tuning.jumpForward, tuning.jumpBack, tuning.jumpSide);
    }
  } else if (FREE.includes(fighter.action)) {
    if (input.block) { fighter.low = Boolean(input.crouch); start(fighter, 'block'); }
    else if (input.jump) { fighter.jumpWay = way; fighter.jumpSide = side; start(fighter, 'jumpStart'); }
    else if (input.crouch) start(fighter, way || side ? 'crawl' : 'crouch');
    else start(fighter, way || side ? 'walk' : 'idle');
  }
  if (fighter.action === 'air' && isSideJump(fighter)) { // keeps looking at him and stays at the same distance
    face(fighter, enemy, fighter.facing);
    [fighter.vx, fighter.vz] = speedFor(fighter, enemy, turn, 0, fighter.jumpSide, 0, 0, tuning.jumpSide);
  }
  if (fighter.action === 'roll') face(fighter, enemy, fighter.facing); // so a roll to the side also goes around him
  if (fighter.action !== 'air' && fighter.y === 0) {
    let wanted = [0, 0];
    const near = way === fighter.facing && Math.hypot(enemy.x - fighter.x, enemy.z - fighter.z) < tuning.crawlNear;
    if (fighter.action === 'crawl') wanted = speedFor(fighter, enemy, turn, near ? 0 : way, side, tuning.crawlForward, tuning.crawlBack, tuning.crawlSide);
    const rolling = fighter.action === 'roll' && fighter.frame < tuning.rollMove;
    if (rolling) wanted = rollSpeed(fighter, enemy, turn);
    if (fighter.action === 'walk') wanted = speedFor(fighter, enemy, turn, way, side, tuning.walkForward, tuning.walkBack, tuning.walkSide);
    if (fighter.action === 'attack' && fighter.frame < MOVES[fighter.move].start && !inIntro(fighter)) {
      let { step, scene } = MOVES[fighter.move];
      // A weapon needs room: he stops at the right distance, and steps back if he is too close.
      if (scene) step = clamp(((enemy.x - fighter.x) * fighter.aimX + (enemy.z - fighter.z) * fighter.aimZ - tuning.sceneApart) * 10, step);
      wanted = [fighter.aimX * step, fighter.aimZ * step];
    }
    steer(fighter, ...wanted, (rolling ? tuning.rollGrip : ['hurt', 'guard'].includes(fighter.action) ? tuning.hurtGrip : tuning.walkGrip) * STEP);
  }
}

function move(fighter) {
  fighter.x += fighter.vx * STEP;
  fighter.z += fighter.vz * STEP;
  if (fighter.action !== 'air' && fighter.y === 0) return;
  fighter.vy -= tuning.gravity * STEP;
  fighter.y += fighter.vy * STEP;
  if (fighter.y <= 0) {
    Object.assign(fighter, { y: 0, vy: 0, vx: 0, vz: 0 });
    if (fighter.action !== 'down') start(fighter, 'landing');
  }
}

const isLow = (fighter) => ['crouch', 'crawl', 'roll'].includes(fighter.action) || (['block', 'guard'].includes(fighter.action) && fighter.low);

const keepInside = (fighter) => { fighter.x = clamp(fighter.x, tuning.arenaHalf); fighter.z = clamp(fighter.z, tuning.arenaDeep); };

// How far apart they are on the floor, and the direction from b to a (length 1).
function between(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z, far = Math.hypot(dx, dz);
  return far < 1e-6 ? { far, x: -a.aimX, z: -a.aimZ } : { far, x: dx / far, z: dz / far };
}

// Two bodies cannot share the same space: slide them apart, a little each frame.
function separate(a, b) {
  const lower = a.y <= b.y ? a : b;
  const clear = isLow(lower) ? tuning.crouchOverHeight : tuning.jumpOverHeight;
  const way = between(a, b), overlap = tuning.bodyWidth - way.far;
  if (overlap <= 0 || Math.abs(a.y - b.y) >= clear) return;
  const push = Math.min(overlap, tuning.pushSpeed * STEP) / 2;
  for (const [one, other, side] of [[a, b, 1], [b, a, -1]]) {
    const x = one.x + side * way.x * push, z = one.z + side * way.z * push;
    one.x = x; one.z = z;
    keepInside(one);
    // If the wall stopped one of them, the other gives way.
    other.x += one.x - x; other.z += one.z - z;
  }
  keepInside(a);
}

// Stops whoever is moving away when the two are already as far apart as allowed.
function keepTogether(a, b) {
  const way = between(a, b), over = way.far - tuning.mostApart;
  if (over <= 0) return;
  const leaving = [a.vx * way.x + a.vz * way.z > 0, b.vx * way.x + b.vz * way.z < 0], each = leaving[0] === leaving[1] ? over / 2 : over;
  if (leaving[0] || !leaving[1]) { a.x -= way.x * each; a.z -= way.z * each; }
  if (leaving[1] || !leaving[0]) { b.x += way.x * each; b.z += way.z * each; }
}

// Slowly turns the picture until the fighters are side by side in it.
// Whoever is on the left stays there while they walk around each other. They swap only when one gets behind the other, by jumping over.
const BEHIND = 2.2; // radians
function turnView(fight) {
  const [a, b] = fight.fighters, dx = b.x - a.x, dz = b.z - a.z;
  if (Math.hypot(dx, dz) < tuning.bodyWidth * 0.8) return; // one is above the other
  const around = (angle) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
  const gapTo = () => around(Math.atan2(-dz, dx) - fight.turn - (fight.swapped ? Math.PI : 0));
  if (Math.abs(gapTo()) > BEHIND) fight.swapped = !fight.swapped;
  fight.turn += clamp(gapTo() * tuning.turnEase, tuning.turnMost) * STEP;
}

// How tall the part that can be hit is, from the feet up.
function tall(fighter) {
  if (fighter.action === 'crawl' && fighter.frame >= tuning.crawlDown) return tuning.crawlTall;
  if (fighter.action === 'roll') return fighter.frame >= tuning.rollSafeFrom && fighter.frame < tuning.rollMove ? tuning.rollTall : tuning.standTall; // he starts and ends upright
  return isLow(fighter) ? tuning.crouchTall : tuning.standTall;
}

// In the first part of a roll nothing can hit him.
export const isSafe = (fighter) => fighter.action === 'roll' && fighter.frame >= tuning.rollSafeFrom && fighter.frame < tuning.rollSafeUntil;

// The part of a fighter that can be hit: a post around the middle. half is how wide it is to each side.
export function bodyBox(fighter) {
  return { half: tuning.bodyHalf, low: fighter.y, high: fighter.y + tall(fighter) };
}

// The part of an attack that hits, or null when it cannot hit right now.
// It goes straight ahead (aimX, aimZ) from the fighter as far as reach, and as far as wide to each side.
export function attackBox(fighter) {
  if (fighter.action !== 'attack') return null;
  const { start, active, reach, low, high, wide = tuning.attackWide } = MOVES[fighter.move];
  if (fighter.frame < start || fighter.frame >= start + active) return null;
  return { reach, wide, low: fighter.y + low, high: fighter.y + high };
}

// While one fighter draws a weapon, everything else stands still. (The match timer waits too.)
export const inIntro = (fighter) => fighter.action === 'attack' && fighter.frame < (MOVES[fighter.move].intro ?? 0);
export const isWaiting = (fight) => fight.fighters.some(inIntro);

// A high block stops everything except leg attacks. A low block stops only leg attacks. Neither stops a hit from behind.
function blocks(enemy, attacker) {
  const inFront = enemy.aimX * attacker.aimX + enemy.aimZ * attacker.aimZ < 0;
  return ['block', 'guard'].includes(enemy.action) && inFront && enemy.low === (MOVES[attacker.move].part === 'leg');
}

function findHit(attacker, enemy) {
  const hit = attacker.landed || enemy.action === 'down' || isSafe(enemy) ? null : attackBox(attacker);
  if (!hit) return null;
  const body = bodyBox(enemy), dx = enemy.x - attacker.x, dz = enemy.z - attacker.z, { aimX, aimZ } = attacker;
  const ahead = dx * aimX + dz * aimZ, beside = dz * aimX - dx * aimZ; // where the enemy is, seen from the attacker
  if (ahead < -body.half || ahead - body.half > hit.reach || Math.abs(beside) > body.half + hit.wide || hit.low > body.high || hit.high < body.low) return null;
  const far = Math.min(hit.reach, ahead);
  return {
    type: 'hit', blocked: blocks(enemy, attacker), healed: 0, move: attacker.move, way: attacker.facing,
    x: attacker.x + aimX * far - aimZ * beside, y: (Math.max(hit.low, body.low) + Math.min(hit.high, body.high)) / 2, z: attacker.z + aimZ * far + aimX * beside,
  };
}

// How much damage a strike of this fighter does. Whole numbers only.
const strength = (fighter, damage) => Math.round(damage * (fighter.boost ? tuning.boostDamage : 1));

// alone: false when both hit each other at the same moment. Then neither gets to play a scene.
function takeHit(attacker, enemy, hit, alone) {
  const { cost } = MOVES[hit.move];
  const damage = strength(attacker, MOVES[hit.move].damage * (hit.blocked ? tuning.blockedDamage : 1));
  const push = MOVES[hit.move].push * (hit.blocked ? tuning.blockedPush : 1);
  attacker.landed = true;
  attacker.combo = !hit.blocked;
  enemy.health = Math.max(enemy.health - damage, 0);
  if (!cost) gainEnergy(attacker, damage * tuning.energyPerDamage);
  gainEnergy(enemy, damage * tuning.energyWhenHurt);
  if (MOVES[hit.move].scene && !hit.blocked && alone) {
    const { finish, scene } = MOVES[attacker.move];
    if (finish && scene.hits.reduce((sum, strike) => sum + strength(attacker, strike.damage), 0) >= enemy.health) attacker.move = finish;
    startScene(attacker, enemy, hit.move);
    return;
  }
  throwBack(attacker, enemy, hit.move, push, hit.blocked);
}

function startScene(attacker, enemy, hurt) {
  Object.assign(attacker, { action: 'scene', frame: 0, strike: 0, want: null, vx: 0, vz: 0 });
  Object.assign(enemy, { action: 'caught', frame: 0, strike: 0, hurt, move: null, want: null, vx: 0, vy: 0, vz: 0, aimX: -attacker.aimX, aimZ: -attacker.aimZ });
}

// Someone has no health left. If the winner has an animal that has not struck yet, it comes first. Returns true if it does.
function callAnimal(winner, loser) {
  const move = finisherOf(winner.style);
  if (!move || (winner.action === 'scene' && MOVES[winner.move].scene.hits.at(-1).spirit)) return false;
  winner.move = move;
  startScene(winner, loser, move);
  return true;
}
// While a beaten fighter waits for the last strike of a scene. (The match timer waits too.)
export const isFinishing = (fight) => !fight.over && fight.fighters.some((fighter) => fighter.action === 'caught' && fighter.health <= 0);

function throwBack(attacker, enemy, move, push, blocked) {
  const inAir = enemy.y > 0;
  Object.assign(enemy, { action: blocked ? 'guard' : 'hurt', frame: 0, hurt: move, move: null, want: null, vx: attacker.aimX * push, vz: attacker.aimZ * push, vy: inAir ? tuning.airHitUp : 0 });
  // With the enemy's back at the edge, the attacker slides back instead.
  if (inAir) return;
  if (enemy.x * Math.sign(attacker.aimX) >= tuning.arenaHalf - 0.01) attacker.vx = -attacker.aimX * push;
  if (enemy.z * Math.sign(attacker.aimZ) >= tuning.arenaDeep - 0.01) attacker.vz = -attacker.aimZ * push;
}

function slideTo(fighter, x, z) {
  const dx = x - fighter.x, dz = z - fighter.z, far = Math.hypot(dx, dz), part = far ? Math.min(0.2, (tuning.pushSpeed * STEP) / far) : 0;
  fighter.x += dx * part; fighter.z += dz * part;
  keepInside(fighter);
}

// One frame of the strikes of an energy move. Returns the hit of this frame, or null.
function playScene(attacker, enemy, over) {
  const { scene, push, heal: heals } = MOVES[attacker.move];
  // Slide the enemy to his place in front of the attacker, and down to the floor. If that is beyond a wall, the attacker gives way.
  const x = attacker.x + attacker.aimX * tuning.sceneApart, z = attacker.z + attacker.aimZ * tuning.sceneApart, place = { x, z };
  keepInside(place);
  slideTo(enemy, place.x, place.z);
  slideTo(attacker, attacker.x + place.x - x, attacker.z + place.z - z);
  Object.assign(enemy, { y: Math.max(enemy.y - 0.06, 0), vx: 0, vy: 0, vz: 0 });
  const strike = scene.hits[attacker.strike];
  if (!strike || attacker.frame < strike.at) return null;
  attacker.strike++;
  const last = attacker.strike === scene.hits.length;
  if (over) { if (last) start(enemy, 'idle'); return null; } // time ran out in the middle of it
  const damage = strength(attacker, strike.damage);
  enemy.health = Math.max(enemy.health - damage, 0);
  gainEnergy(enemy, damage * tuning.energyWhenHurt);
  Object.assign(enemy, { frame: 0, strike: attacker.strike });
  const hit = { type: 'hit', blocked: false, healed: 0, move: attacker.move, strike: attacker.strike, last, damage, way: attacker.facing, x: enemy.x - attacker.aimX * 0.15, y: 1.25, z: enemy.z - attacker.aimZ * 0.15 };
  if (last) {
    enemy.y = 0;
    throwBack(attacker, enemy, attacker.move, push, false);
    heal(attacker, hit, heals);
  }
  return hit;
}

// Energy moves give health back at the last strike, but never above full, and never to someone who was just knocked out.
function heal(attacker, hit, amount) {
  if (attacker.health <= 0) return;
  hit.healed = Math.min(amount, tuning.health - attacker.health);
  attacker.health += hit.healed;
}

// Moves the whole fight on by one frame.
// inputs: one { left, right, inside, outside, jump, crouch, punch, kick, special, block, dodge, boost } for each fighter; true means the button is held.
export function stepFight(fight, inputs) {
  const [a, b] = fight.fighters;
  fight.frame++;
  const drawing = fight.fighters.map(inIntro), waiting = drawing[0] || drawing[1];
  fight.fighters.forEach((fighter, i) => {
    if (waiting && !drawing[i]) return;
    const enemy = i === 0 ? b : a;
    fighter.frame++;
    if (fighter.boost && !fight.over && !['boost', 'scene', 'caught'].includes(fighter.action)) fighter.boost--;
    if (FREE.includes(fighter.action)) face(fighter, enemy, (i === 0) === fight.swapped ? -1 : 1); // an attack that has begun goes straight on, so you can step out of its way
    // After a knockout nobody can act, so the winner just finishes the move and stands.
    if (fighter.action === 'caught') return;
    if (fighter.action !== 'down') control(fighter, enemy, fight.over ? NO_INPUT : { ...NO_INPUT, ...inputs[i] }, fight.turn); // a missing button counts as not pressed
    else steer(fighter, 0, 0, tuning.hurtGrip * STEP);
  });
  if (waiting) { fight.events = []; return fight; }
  for (const fighter of fight.fighters) { move(fighter); keepInside(fighter); }
  const player = fight.fighters.findIndex((fighter) => fighter.action === 'scene' && fighter.strike < MOVES[fighter.move].scene.hits.length);
  const struck = player < 0 ? null : playScene(fight.fighters[player], fight.fighters[1 - player], fight.over);
  keepTogether(a, b);
  if (!fight.over) { separate(a, b); turnView(fight); }
  // Find both hits before applying them, so two fighters can hit each other at the same moment.
  const hits = fight.over ? [null, null] : [findHit(a, b), findHit(b, a)];
  const alone = !hits[0] || !hits[1];
  if (hits[0]) takeHit(a, b, hits[0], alone);
  if (hits[1]) takeHit(b, a, hits[1], alone);
  if (struck) hits[player] = struck;
  const fallen = fight.fighters.filter((fighter) => fighter.health <= 0 && fighter.action !== 'caught'); // in a scene he falls at the last strike
  const [loser] = fallen, winner = loser === a ? b : a;
  if (fallen.length && !fight.over && !(winner.health > 0 && callAnimal(winner, loser))) {
    for (const fighter of fallen) start(fighter, 'down');
    fight.over = { winner: fallen.length === 2 ? null : fight.fighters.findIndex((fighter) => fighter.health > 0) };
  }
  fight.events = hits.flatMap((hit, by) => (hit ? [{ ...hit, by }] : []));
  return fight;
}
