import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createFight, stepFight } from './fight.js';
import { MOVES } from './moves.js';
import { tuning } from './tuning.js';

const press = (...keys) => ({ left: false, right: false, up: false, down: false, ...Object.fromEntries(keys.map((k) => [k, true])) });
const run = (fight, frames, one = press(), two = press(), look = () => {}) => {
  for (let i = 0; i < frames; i++) { stepFight(fight, [one, two]); look(fight); }
  return fight;
};
const alone = () => { const fight = createFight(); fight.fighters[1].x = tuning.arenaHalf; return fight; };

test('walks both ways, slower going back, and stops', () => {
  const ahead = run(alone(), 30, press('right')).fighters[0].x + tuning.startApart / 2;
  const back = -(run(alone(), 30, press('left')).fighters[0].x + tuning.startApart / 2);
  assert.ok(ahead > back && back > 0.5);
  const fight = run(run(alone(), 30, press('right')), 10);
  assert.equal(fight.fighters[0].vx, 0);
  assert.equal(fight.fighters[0].action, 'idle');
});

test('left and right together means stand still', () => {
  assert.equal(run(alone(), 20, press('left', 'right')).fighters[0].x, -tuning.startApart / 2);
});

test('jumps, comes back down and can move again', () => {
  const fight = createFight(); let top = 0;
  run(fight, 1, press('up'));
  run(fight, 70, press(), press(), () => { top = Math.max(top, fight.fighters[0].y); });
  assert.ok(top > 1 && top < 1.5, `jump height ${top}`);
  assert.equal(fight.fighters[0].y, 0);
  assert.equal(fight.fighters[0].action, 'idle');
});

test('you cannot walk or crouch in the air', () => {
  const fight = run(run(createFight(), 6, press('up')), 5, press('left', 'down'));
  assert.equal(fight.fighters[0].action, 'air');
  assert.equal(fight.fighters[0].x, -tuning.startApart / 2);
});

test('crouching stops a walk', () => {
  const fight = run(run(alone(), 20, press('right')), 15, press('right', 'down'));
  assert.equal(fight.fighters[0].action, 'crouch');
  assert.equal(fight.fighters[0].vx, 0);
});

test('nobody leaves the arena or walks through the enemy', () => {
  const fight = createFight();
  run(fight, 400, press('right'), press('left'), ({ fighters: [a, b] }) => assert.ok(b.x - a.x > tuning.bodyWidth - 0.09));
  run(fight, 400, press('right'), press());
  const [a, b] = fight.fighters;
  assert.equal(b.x, tuning.arenaHalf); // pushed all the way to the edge
  assert.ok(b.x - a.x > tuning.bodyWidth - 0.09);
  run(fight, 600, press('left'));
  assert.equal(a.x, -tuning.arenaHalf);
});

test('can jump over the enemy, and both then turn around', () => {
  const fight = createFight();
  while (fight.fighters[1].x - fight.fighters[0].x > 1) stepFight(fight, [press('right'), press()]);
  run(fight, 6, press('up', 'right'));
  run(fight, 80);
  const [a, b] = fight.fighters;
  assert.ok(a.x > b.x, 'landed on the other side');
  assert.deepEqual([a.facing, b.facing], [-1, 1]);
  assert.ok(a.x - b.x >= tuning.bodyWidth - 1e-9);
});

test('fighters never stay stuck together, even in a corner', () => {
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fight = createFight(); let together = 0, last = [0, 0];
  let inputs = [press(), press()];
  for (let i = 0; i < 60000; i++) {
    if (i % 12 === 0) inputs = inputs.map(() => ({ left: random() < 0.4, right: random() < 0.4, up: random() < 0.2, down: random() < 0.2, punch: random() < 0.3, kick: random() < 0.3 }));
    last = fight.fighters.map((f) => f.x);
    stepFight(fight, inputs);
    const [a, b] = fight.fighters;
    for (const f of [a, b]) assert.ok(Number.isFinite(f.x) && Math.abs(f.x) <= tuning.arenaHalf && f.y >= 0);
    fight.fighters.forEach((f, k) => assert.ok(Math.abs(f.x - last[k]) < 0.2, 'no sudden jumps in place'));
    together = Math.abs(a.x - b.x) < tuning.bodyWidth - 0.1 && a.y === 0 && b.y === 0 ? together + 1 : 0;
    assert.ok(together < 15, 'stuck together');
  }
});

test('the same inputs always give exactly the same fight', () => {
  const play = () => { const f = createFight(); for (let i = 0; i < 900; i++) stepFight(f, [press(['right', 'up', 'left', 'down'][Math.floor(i / 37) % 4]), press(['left', 'down', 'up'][Math.floor(i / 23) % 3])]); return f; };
  assert.deepEqual(play(), play());
});

test('rules stay separate from drawing', () => {
  const folder = new URL('.', import.meta.url);
  for (const file of readdirSync(folder).filter((f) => !f.endsWith('.test.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file, folder), 'utf8'), /from 'three|document\.|window\.|performance\.|Date\.|Math\.random/, file);
  }
});

// ---- hitting
const apart = (distance) => { const f = createFight(); f.fighters[0].x = -distance / 2; f.fighters[1].x = distance / 2; return f; };
// Presses buttons at chosen frames, like { 0: 'punch', 12: 'punch' }, and collects the hits.
function attack(fight, plan, { frames = 150, two = press() } = {}) {
  const hits = [];
  for (let i = 0; i < frames; i++) {
    stepFight(fight, [press(...(plan[i]?.split(' ') ?? [])), typeof two === 'function' ? two(i) : two]);
    hits.push(...fight.events.map((e) => ({ ...e, at: i })));
  }
  return hits;
}

test('each button does its move and hits once', () => {
  for (const [keys, move] of [['punch', 'jab'], ['kick', 'frontKick'], ['down punch', 'uppercut'], ['down kick', 'lowKick']]) {
    const hits = attack(apart(0.7), { 0: keys });
    assert.deepEqual(hits.map((h) => h.move), [move]);
    assert.equal(hits[0].at, MOVES[move].start);
  }
});

test('attacks miss from too far away', () => {
  for (const keys of ['punch', 'kick', 'down punch', 'down kick']) assert.equal(attack(apart(1.9), { 0: keys }).length, 0);
});

test('holding a button attacks only once', () => {
  const plan = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [i, 'punch']));
  assert.equal(attack(apart(0.8), plan).length, 1);
});

test('pressing again makes a chain that the enemy cannot escape', () => {
  for (const distance of [0.6, 0.8, 1.0, 1.1]) for (const backing of [false, true]) {
    const tapping = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i * 6, 'punch']));
    const hits = attack(apart(distance), tapping, { frames: 75, two: (i) => (backing && i > 8 ? press('right') : press()) });
    assert.deepEqual(hits.slice(0, 3).map((h) => h.move), ['jab', 'cross', 'hook'], `from ${distance} m`);
  }
  for (const distance of [0.6, 0.9, 1.2]) {
    assert.deepEqual(attack(apart(distance), { 0: 'kick', 14: 'kick' }).map((h) => h.move), ['frontKick', 'roundhouse'], `kicks from ${distance} m`);
  }
});

test('a hit fighter is pushed back, cannot act, then recovers', () => {
  const fight = apart(0.8), before = fight.fighters[1].x;
  attack(fight, { 0: 'punch' }, { frames: MOVES.jab.start + 5, two: press('left', 'punch') });
  assert.equal(fight.fighters[1].action, 'hurt');
  assert.ok(fight.fighters[1].x > before);
  run(fight, 60);
  assert.equal(fight.fighters[1].action, 'idle');
});

test('crouching goes under high punches but not under low kicks', () => {
  const ducked = () => run(apart(0.8), 15, press(), press('down'));
  assert.equal(attack(ducked(), { 0: 'punch' }, { two: press('down') }).length, 0);
  assert.equal(attack(ducked(), { 0: 'down kick' }, { two: press('down') }).length, 1);
});

test('jumping goes over a low kick', () => {
  assert.equal(attack(apart(1), { 0: 'down kick' }, { frames: 40, two: (i) => (i < 3 ? press('up') : press()) }).length, 0);
});

test('a fighter hit in the air falls and lands safely', () => {
  const other = apart(0.9);
  Object.assign(other.fighters[1], { action: 'air', y: 0.4, vy: 1 });
  assert.equal(attack(other, { 0: 'kick' }, { frames: 100 }).length, 1);
  assert.equal(other.fighters[1].y, 0);
  assert.equal(other.fighters[1].action, 'idle');
});

test('two fighters can hit each other at the same moment', () => {
  const fight = apart(0.8);
  run(fight, 9, press('punch'), press('punch'));
  assert.equal(fight.events.length, 2);
  assert.deepEqual(fight.fighters.map((f) => f.action), ['hurt', 'hurt']);
});

test('works the same facing left', () => {
  const fight = apart(0.8);
  const hits = attack(fight, {}, { two: (i) => (i === 0 ? press('punch') : press()) });
  assert.deepEqual(hits.map((h) => [h.by, h.move, h.way]), [[1, 'jab', -1]]);
  assert.ok(fight.fighters[0].x < -0.4);
});

test('at the edge the attacker slides back instead', () => {
  const fight = createFight();
  fight.fighters[1].x = tuning.arenaHalf; fight.fighters[0].x = tuning.arenaHalf - 0.7;
  attack(fight, { 0: 'punch' });
  assert.ok(fight.fighters[1].x - fight.fighters[0].x > 0.72);
});
