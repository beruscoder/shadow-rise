// The fight rules. No drawing, page, clock or keyboard in here, so the same rules can run without
// graphics when AI fighters are trained. Call stepFight 60 times for every second of fighting.
import { tuning } from './tuning.js';

const STEP = 1 / 60;
const NO_INPUT = { left: false, right: false, up: false, down: false };

// action is one of: idle, walk, crouch, jumpStart, air, landing. frame counts how long it has lasted.
const newFighter = (x, facing) => ({ x, y: 0, vx: 0, vy: 0, facing, action: 'idle', frame: 0, jumpWay: 0 });

export function createFight() {
  return { frame: 0, fighters: [newFighter(-tuning.startApart / 2, 1), newFighter(tuning.startApart / 2, -1)] };
}

const towards = (value, target, most) => value + Math.min(Math.max(target - value, -most), most);

function start(fighter, action) {
  if (fighter.action === action) return;
  fighter.action = action;
  fighter.frame = 0;
}

// Speed for going one way (-1, 0 or 1), which depends on whether that is towards the enemy.
const speedFor = (fighter, way, forward, back) => way * (way === fighter.facing ? forward : back);

function control(fighter, input) {
  const way = Number(input.right) - Number(input.left);
  if (fighter.action === 'landing' && fighter.frame >= tuning.landing) start(fighter, 'idle');

  if (fighter.action === 'jumpStart') {
    if (way) fighter.jumpWay = way; // you can still pick the direction while the knees bend
    if (fighter.frame >= tuning.jumpStart) {
      start(fighter, 'air');
      fighter.vy = tuning.jumpPower;
      fighter.vx = speedFor(fighter, fighter.jumpWay, tuning.jumpForward, tuning.jumpBack);
    }
  } else if (['idle', 'walk', 'crouch'].includes(fighter.action)) {
    if (input.up) { fighter.jumpWay = way; start(fighter, 'jumpStart'); }
    else if (input.down) start(fighter, 'crouch');
    else start(fighter, way ? 'walk' : 'idle');
  }
  if (fighter.action !== 'air') {
    const wanted = fighter.action === 'walk' ? speedFor(fighter, way, tuning.walkForward, tuning.walkBack) : 0;
    fighter.vx = towards(fighter.vx, wanted, tuning.walkGrip * STEP);
  }
}

function move(fighter) {
  fighter.x += fighter.vx * STEP;
  if (fighter.action !== 'air') return;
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

// Moves the whole fight on by one frame. inputs: one { left, right, up, down } for each fighter.
export function stepFight(fight, inputs) {
  const [a, b] = fight.fighters;
  fight.frame++;
  fight.fighters.forEach((fighter, i) => {
    const enemy = i === 0 ? b : a;
    fighter.frame++;
    if (['idle', 'walk', 'crouch'].includes(fighter.action) && enemy.x !== fighter.x) fighter.facing = Math.sign(enemy.x - fighter.x);
    control(fighter, inputs[i] ?? NO_INPUT);
  });
  for (const fighter of fight.fighters) { move(fighter); keepInside(fighter); }
  separate(a, b);
  return fight;
}
