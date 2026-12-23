import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createFight, stepFight } from './fight.js';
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
    if (i % 12 === 0) inputs = inputs.map(() => ({ left: random() < 0.4, right: random() < 0.4, up: random() < 0.2, down: random() < 0.2 }));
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
