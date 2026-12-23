// The fight rules. No drawing, page, clock or keyboard in here, so the same rules can run without
// graphics when AI fighters are trained. Call stepFight 60 times for every second of fighting.
import { BUTTONS, ENERGY_MOVES, MOVES } from './moves.js';
import { tuning } from './tuning.js';

const STEP = 1 / 60;
const NO_INPUT = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false };
const PRESSES = [...Object.keys(BUTTONS), 'special'];
const FREE = ['idle', 'walk', 'crouch']; // while doing these you can start anything

// action is one of: idle, walk, crouch, jumpStart, air, landing, attack, hurt. frame counts how long it has lasted.
const newFighter = (x, facing) => ({
  x, y: 0, vx: 0, vy: 0, facing, action: 'idle', frame: 0, jumpWay: 0,
  move: null, landed: false,         // the attack being done, and whether it has already hit
  hurt: null,                        // the name of the move that hit this fighter
  energy: 0,
  held: { punch: false, kick: false, special: false }, want: null, // buttons held, and the last press still waiting to be used
});

export function createFight() {
  // events: what happened in the last frame, for drawing and sound.
  return { frame: 0, events: [], fighters: [newFighter(-tuning.startApart / 2, 1), newFighter(tuning.startApart / 2, -1)] };
}

const towards = (value, target, most) => value + Math.min(Math.max(target - value, -most), most);

function start(fighter, action) {
  if (fighter.action === action) return;
  fighter.action = action;
  fighter.frame = 0;
}

// Speed for going one way (-1, 0 or 1), which depends on whether that is towards the enemy.
const speedFor = (fighter, way, forward, back) => way * (way === fighter.facing ? forward : back);

function startAttack(fighter, name) {
  Object.assign(fighter, { action: 'attack', frame: 0, move: name, landed: false, want: null });
  fighter.energy -= MOVES[name].cost ?? 0;
}

// The strongest energy move this fighter can pay for, or undefined.
export const energyMove = (fighter) => ENERGY_MOVES.find((name) => MOVES[name].cost <= fighter.energy);

// Which attack a remembered press starts for a fighter who is free to move, or undefined for none.
const attackFor = (fighter, { button, crouching }) => (button === 'special' ? energyMove(fighter) : BUTTONS[button][crouching ? 'crouching' : 'standing']);

const gainEnergy = (fighter, amount) => { fighter.energy = Math.min(fighter.energy + amount, tuning.energyFull); };

// Remembers a fresh button press for a moment, so pressing slightly early still works.
function listen(fighter, input) {
  if (fighter.want && ++fighter.want.age > tuning.rememberPress) fighter.want = null;
  for (const button of PRESSES) {
    if (input[button] && !fighter.held[button]) fighter.want = { button, crouching: Boolean(input.down), age: 0 };
    fighter.held[button] = Boolean(input[button]);
  }
}

function control(fighter, input) {
  listen(fighter, input);

  const way = Number(input.right) - Number(input.left);
  if (fighter.action === 'landing' && fighter.frame >= tuning.landing) start(fighter, 'idle');
  if (fighter.action === 'hurt' && fighter.y === 0 && fighter.frame >= MOVES[fighter.hurt].stun) start(fighter, 'idle');
  if (fighter.action === 'attack') {
    const move = MOVES[fighter.move];
    const follow = fighter.landed && fighter.want && move.next?.[fighter.want.button];
    if (follow && fighter.frame >= move.start + move.active + tuning.chainWait) startAttack(fighter, follow);
    else if (fighter.frame >= move.total) start(fighter, 'idle');
  }

  const attack = FREE.includes(fighter.action) && fighter.want && attackFor(fighter, fighter.want);
  if (attack) {
    startAttack(fighter, attack);
  } else if (fighter.action === 'jumpStart') {
    if (way) fighter.jumpWay = way; // you can still pick the direction while the knees bend
    if (fighter.frame >= tuning.jumpStart) {
      start(fighter, 'air');
      fighter.vy = tuning.jumpPower;
      fighter.vx = speedFor(fighter, fighter.jumpWay, tuning.jumpForward, tuning.jumpBack);
    }
  } else if (FREE.includes(fighter.action)) {
    if (input.up) { fighter.jumpWay = way; start(fighter, 'jumpStart'); }
    else if (input.down) start(fighter, 'crouch');
    else start(fighter, way ? 'walk' : 'idle');
  }
  if (fighter.action !== 'air' && fighter.y === 0) {
    let wanted = 0;
    if (fighter.action === 'walk') wanted = speedFor(fighter, way, tuning.walkForward, tuning.walkBack);
    if (fighter.action === 'attack' && fighter.frame < MOVES[fighter.move].start) wanted = fighter.facing * MOVES[fighter.move].step;
    fighter.vx = towards(fighter.vx, wanted, (fighter.action === 'hurt' ? tuning.hurtGrip : tuning.walkGrip) * STEP);
  }
}

function move(fighter) {
  fighter.x += fighter.vx * STEP;
  if (fighter.action !== 'air' && fighter.y === 0) return;
  fighter.vy -= tuning.gravity * STEP;
  fighter.y += fighter.vy * STEP;
  if (fighter.y <= 0) {
    Object.assign(fighter, { y: 0, vy: 0, vx: 0 });
    start(fighter, 'landing');
  }
}

const keepInside = (fighter) => { fighter.x = Math.min(Math.max(fighter.x, -tuning.arenaHalf), tuning.arenaHalf); };

// Two bodies cannot share the same space: slide them apart, a little each frame.
function separate(a, b) {
  const lower = a.y <= b.y ? a : b;
  const clear = lower.action === 'crouch' ? tuning.crouchOverHeight : tuning.jumpOverHeight;
  const overlap = tuning.bodyWidth - Math.abs(a.x - b.x);
  if (overlap <= 0 || Math.abs(a.y - b.y) >= clear) return;
  const side = Math.sign(a.x - b.x) || -a.facing; // which way a must go
  const push = Math.min(overlap, tuning.pushSpeed * STEP);
  a.x += side * push / 2;
  b.x -= side * push / 2;
  keepInside(a); keepInside(b);
  // If the wall stopped one of them, the other gives way.
  const left = Math.min(push, tuning.bodyWidth - Math.abs(a.x - b.x));
  if (Math.abs(a.x) >= tuning.arenaHalf) b.x -= side * Math.max(0, left);
  else if (Math.abs(b.x) >= tuning.arenaHalf) a.x += side * Math.max(0, left);
}

// The part of a fighter that can be hit.
export function bodyBox(fighter) {
  const tall = fighter.action === 'crouch' ? tuning.crouchTall : tuning.standTall;
  return { left: fighter.x - tuning.bodyHalf, right: fighter.x + tuning.bodyHalf, low: fighter.y, high: fighter.y + tall };
}

// The part of an attack that hits, or null when it cannot hit right now.
export function attackBox(fighter) {
  if (fighter.action !== 'attack') return null;
  const { start, active, reach, low, high } = MOVES[fighter.move];
  if (fighter.frame < start || fighter.frame >= start + active) return null;
  const end = fighter.x + fighter.facing * reach;
  return { left: Math.min(fighter.x, end), right: Math.max(fighter.x, end), low: fighter.y + low, high: fighter.y + high };
}

function findHit(attacker, enemy) {
  const hit = attacker.landed ? null : attackBox(attacker);
  const body = bodyBox(enemy);
  if (!hit || hit.left > body.right || hit.right < body.left || hit.low > body.high || hit.high < body.low) return null;
  const x = attacker.facing === 1 ? Math.min(hit.right, enemy.x) : Math.max(hit.left, enemy.x);
  return { type: 'hit', move: attacker.move, way: attacker.facing, x, y: (Math.max(hit.low, body.low) + Math.min(hit.high, body.high)) / 2 };
}

function takeHit(attacker, enemy, hit) {
  const { push, damage, cost } = MOVES[hit.move];
  attacker.landed = true;
  if (!cost) gainEnergy(attacker, damage * tuning.energyPerDamage);
  gainEnergy(enemy, damage * tuning.energyWhenHurt);
  const inAir = enemy.y > 0;
  Object.assign(enemy, { action: 'hurt', frame: 0, hurt: hit.move, move: null, want: null, vx: hit.way * push, vy: inAir ? tuning.airHitUp : 0 });
  // With the enemy's back at the edge, the attacker slides back instead.
  if (!inAir && enemy.x * hit.way >= tuning.arenaHalf - 0.01) attacker.vx = -hit.way * push;
}

// Moves the whole fight on by one frame.
// inputs: one { left, right, up, down, punch, kick, special } for each fighter; true means the button is held.
export function stepFight(fight, inputs) {
  const [a, b] = fight.fighters;
  fight.frame++;
  fight.fighters.forEach((fighter, i) => {
    const enemy = i === 0 ? b : a;
    fighter.frame++;
    if (FREE.includes(fighter.action) && enemy.x !== fighter.x) fighter.facing = Math.sign(enemy.x - fighter.x);
    control(fighter, inputs[i] ?? NO_INPUT);
  });
  for (const fighter of fight.fighters) { move(fighter); keepInside(fighter); }
  separate(a, b);
  // Find both hits before applying them, so two fighters can hit each other at the same moment.
  const hits = [findHit(a, b), findHit(b, a)];
  if (hits[0]) takeHit(a, b, hits[0]);
  if (hits[1]) takeHit(b, a, hits[1]);
  fight.events = hits.flatMap((hit, by) => (hit ? [{ ...hit, by }] : []));
  return fight;
}
