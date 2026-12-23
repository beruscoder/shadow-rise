import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrain } from './brain.js';
import { createFight, stepFight } from './fight.js';
import { MOVES } from './moves.js';
import { brains, levels } from './tuning.js';

const NOBODY = { read: () => ({}) };
const brain = (level, seed) => createBrain({ level, seed });
// Lets two sets of buttons fight each other. watch(fight) is called after every frame.
function play(one, two, { frames = 18000, style = 'viking', watch = () => {} } = {}) {
  const fight = createFight(['king', style]);
  for (let i = 0; i < frames && !fight.over; i++) { stepFight(fight, [one.read(fight, 0), two.read(fight, 1)]); watch(fight); }
  return fight;
}
const winsOf = (one, two, fights = 16) => Array.from({ length: fights }, (_, i) => play(brain(one, i * 7 + 1), brain(two, i * 13 + 5)).over?.winner).filter((winner) => winner === 1).length;

test('the same seed always gives exactly the same fight', () => {
  const [a, b, c] = [5, 5, 6].map((seed) => JSON.stringify(play(brain('normal', 1), brain('normal', seed))));
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('it walks up to someone who stands still and wins, on every level', () => {
  for (const level of Object.keys(levels)) assert.equal(play(NOBODY, brain(level, 3)).over?.winner, 1, level);
});

test('hard beats normal, and normal beats easy', () => {
  assert.ok(winsOf('normal', 'hard') >= 12);
  assert.ok(winsOf('easy', 'normal') >= 12);
});

test('it uses many different attacks, blocks, and uses energy and the booster', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    play(brain('normal', seed + 50), brain('normal', seed), { watch: ({ fighters: [, him] }) => seen.add(him.action === 'attack' ? MOVES[him.move].like : him.action) });
  }
  for (const thing of ['jab', 'frontKick', 'uppercut', 'lowKick', 'cross', 'block', 'guard', 'boost']) assert.ok(seen.has(thing), thing);
  assert.ok(seen.has('weapon') || seen.has('weaponFull') || seen.has('weaponFinish'));
});

test('it cannot know what you do before its reaction time has passed', () => {
  for (const [level, { reaction }] of Object.entries(levels)) {
    for (let seed = 1; seed <= 20; seed++) {
      // Two fights that are the same until the player kicks in one of them.
      const kickAt = 40, runs = [false, true].map((kicks) => {
        const him = brain(level, seed), fight = createFight(['king', 'viking']), pressed = [];
        Object.assign(fight.fighters[0], { x: -0.6 }); Object.assign(fight.fighters[1], { x: 0.6 });
        for (let i = 0; i < kickAt + reaction; i++) {
          if (fight.events.length || fight.fighters[0].action === 'hurt') break; // from the first hit on, the fights may differ
          const buttons = him.read(fight, 1);
          pressed.push(JSON.stringify(buttons));
          stepFight(fight, [{ kick: kicks && i >= kickAt }, buttons]);
        }
        return pressed;
      });
      const same = Math.min(runs[0].length, runs[1].length);
      assert.deepEqual(runs[0].slice(0, same), runs[1].slice(0, same), `${level} ${seed}`);
    }
  }
});

test('every number of every level and fighter is there', () => {
  const names = (list) => Object.keys(list).sort();
  for (const level of Object.values(levels)) assert.deepEqual(names(level), names(levels.normal));
  for (const one of Object.values(brains)) assert.deepEqual(names(one), names(brains.viking));
});

test('every opponent wins against someone who stands still, and hard is harder than easy', () => {
  for (const style of Object.keys(brains)) {
    const wins = { easy: 0, hard: 0 };
    for (const level of ['easy', 'hard']) {
      assert.equal(play(NOBODY, createBrain({ level, style, seed: 3 }), { style }).over?.winner, 1, `${style} ${level}`);
      for (let i = 0; i < 10; i++) wins[level] += play(brain('normal', i * 7 + 1), createBrain({ level, style, seed: i * 13 + 5 }), { style }).over?.winner === 1;
    }
    assert.ok(wins.hard >= wins.easy + 4, `${style}: ${JSON.stringify(wins)}`);
  }
});

test('the six opponents fight in different ways', () => {
  const of = {};
  for (const style of Object.keys(brains)) {
    const sum = { frames: 0, far: 0, block: 0, attacks: 0, low: 0, kicks: 0, rolls: 0 };
    for (let i = 0; i < 16; i++) {
      play(brain('normal', i * 7 + 1), createBrain({ style, seed: i * 13 + 5 }), { style, watch: ({ fighters: [you, him] }) => {
        sum.frames++; sum.far += Math.hypot(you.x - him.x, you.z - him.z); sum.block += him.action === 'block';
        if (him.frame !== 0) return;
        sum.rolls += him.action === 'roll';
        if (him.action !== 'attack') return;
        const move = MOVES[him.move].like ?? him.move;
        sum.attacks++; sum.low += ['lowKick', 'uppercut'].includes(move); sum.kicks += /kick|roundhouse/i.test(move);
      } });
    }
    of[style] = { far: sum.far / sum.frames, block: sum.block / sum.frames, busy: sum.attacks / sum.frames, low: sum.low / sum.attacks, kicks: sum.kicks / sum.attacks, rolls: sum.rolls / sum.frames };
  }
  const most = (what) => Object.keys(of).reduce((a, b) => (of[b][what] > of[a][what] ? b : a));
  const least = (what) => Object.keys(of).reduce((a, b) => (of[b][what] < of[a][what] ? b : a));
  assert.equal(most('far'), 'archer');
  assert.equal(most('kicks'), 'archer');
  assert.equal(most('rolls'), 'mirror');
  assert.equal(most('block'), 'spartan');
  assert.equal(most('busy'), 'jaguar');
  assert.equal(most('low'), 'jaguar');
  assert.equal(least('busy'), 'samurai');
});

