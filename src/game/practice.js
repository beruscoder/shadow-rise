// Presses the buttons for the opponent. The O key goes through the list: three levels of the real brain (src/rules/brain.js),
// then three simple ones for practice. It uses the same inputs as a player, so it has to follow the same rules.
import { createBrain } from '../rules/brain.js';

export const PRACTICE = ['stands still', 'blocks', 'attacks'];

const EVERY = 80;     // frames between two attacks (higher = easier)
const NEAR = 0.95;    // how close it walks before attacking, in metres
// Done in this order, again and again. Each one is a combo: the next buttons are only pressed if the hit before them landed.
const J = ['punch'], K = ['kick'], LOW_J = ['crouch', 'punch'], LOW_K = ['crouch', 'kick'];
const ATTACKS = [[J, J, J], [K, K, K], [LOW_K], [J, J, K], [['special']], [LOW_J, J], [K, J], [['boost']]];

export function createPractice() {
  let mode = 0, wait = EVERY, next = 0, rest = [], done = null; // rest: what is left of the combo; done: the move that was already answered
  return {
    get mode() { return PRACTICE[mode]; },
    change() { mode = (mode + 1) % PRACTICE.length; wait = EVERY; next = 0; rest = []; },
    // The inputs for this frame. me is 0 or 1: which fighter it controls.
    read(fight, me = 1) {
      const input = { left: false, right: false, inside: false, outside: false, jump: false, crouch: false, punch: false, kick: false, special: false, block: false, boost: false };
      if (PRACTICE[mode] === 'blocks') input.block = true; // always standing, so a low kick gets through
      if (PRACTICE[mode] !== 'attacks') return input;
      const mine = fight.fighters[me];
      if (rest.length && mine.action === 'attack') {
        if (mine.combo && mine.move !== done) {
          done = mine.move;
          for (const button of rest.shift()) input[button] = true;
        }
        return input;
      }
      const dx = fight.fighters[1 - me].x - fight.fighters[me].x, dz = fight.fighters[1 - me].z - fight.fighters[me].z;
      // How far the other one is to the right and to the outside, as seen in the picture.
      const right = dx * Math.cos(fight.turn) - dz * Math.sin(fight.turn), outside = dx * Math.sin(fight.turn) + dz * Math.cos(fight.turn);
      wait--;
      if (Math.hypot(dx, dz) > NEAR) {
        if (Math.abs(right) > 0.2) input[right > 0 ? 'right' : 'left'] = true;
        if (Math.abs(outside) > 0.4) input[outside > 0 ? 'outside' : 'inside'] = true;
      }
      else if (wait <= 0) {
        const [first, ...others] = ATTACKS[next];
        for (const button of first) input[button] = true;
        rest = others; done = null;
        next = (next + 1) % ATTACKS.length;
        wait = EVERY;
      }
      return input;
    },
  };
}

const LEVELS = ['easy', 'normal', 'hard'];
const FIRST = 'normal';                  // the level the game starts with, until you choose another
const KEY = 'shadow-rise-level';         // where the browser remembers your choice

// The opponent in the game. style tells whose way of fighting it uses.
export function createOpponent(style) {
  const practice = createPractice();     // starts with 'stands still'
  const store = globalThis.localStorage;
  let level = LEVELS.indexOf(store?.getItem(KEY) ?? FIRST), brain = null;
  if (level < 0) level = LEVELS.indexOf(FIRST);
  const think = () => { brain = level < LEVELS.length ? createBrain({ level: LEVELS[level], style, seed: Math.floor(Math.random() * 2 ** 32) }) : null; };
  think();
  return {
    get mode() { return brain ? `fights: ${LEVELS[level]}` : practice.mode; },
    change() {
      level = (level + 1) % (LEVELS.length + PRACTICE.length);
      if (level > LEVELS.length || level === 0) practice.change(); // at 0 it goes back to 'stands still', ready for the next time
      if (level < LEVELS.length) store?.setItem(KEY, LEVELS[level]);
      think();
    },
    use(next) { style = next; think(); }, // another fighter
    read: (fight, me = 1) => (brain ?? practice).read(fight, me),
  };
}
