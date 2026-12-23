import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createFight, stepFight } from './fight.js';
import { MOVES } from './moves.js';
import { tuning } from './tuning.js';
import { createPractice } from '../game/practice.js';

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
    if (i % 12 === 0) inputs = inputs.map(() => ({ left: random() < 0.4, right: random() < 0.4, up: random() < 0.2, down: random() < 0.2, punch: random() < 0.3, kick: random() < 0.3, special: random() < 0.2, block: random() < 0.2 }));
    for (const f of fight.fighters) f.health = tuning.health; // keep the fight going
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

// ---- combos and energy
const tap = (keys, every = 6) => Object.fromEntries(keys.map((k, i) => [i * every, k]));
// Presses the next button of a combo only once the last move has hit, like a player watching the fight.
function combo(distance, keys) {
  const fight = apart(distance), hits = [];
  let next = 0;
  for (let i = 0; i < 260; i++) {
    const now = next === hits.length && next < keys.length ? keys[next++].split(' ') : [];
    stepFight(fight, [press(...now), press()]);
    hits.push(...fight.events);
    // The enemy must never recover between two hits of a combo.
    if (hits.length && hits.length < keys.length) assert.equal(fight.fighters[1].action, 'hurt', `${keys} from ${distance} m: escaped after ${hits.length}`);
  }
  return hits.map((h) => h.move);
}

test('every combo connects, near and far', () => {
  for (const [far, keys, moves] of [
    [1.1, ['punch', 'punch', 'punch'], ['jab', 'cross', 'hook']],
    [1.1, ['punch', 'punch', 'kick'], ['jab', 'cross', 'sideKick']],
    [1.3, ['kick', 'punch'], ['frontKick', 'backHook']],
    [1.3, ['kick', 'kick', 'kick'], ['frontKick', 'roundhouse', 'reverseRoundhouse']],
    [0.9, ['down punch', 'punch'], ['uppercut', 'frontUppercut']],
    [0.9, ['down punch', 'down punch'], ['uppercut', 'frontUppercut']],
  ]) for (let distance = 0.6; distance <= far + 0.01; distance += 0.1) assert.deepEqual(combo(distance, keys), moves, `${keys} from ${distance.toFixed(1)} m`);
});

test('a miss stops the combo', () => {
  for (const [keys, first] of [[['punch', 'punch'], 'jab'], [['kick', 'kick'], 'frontKick'], [['kick', 'punch'], 'frontKick'], [['down punch', 'punch'], 'uppercut']]) {
    const fight = apart(2.4);
    for (let i = 0; i < MOVES[first].total - 1; i++) {
      stepFight(fight, [press(...(tap(keys)[i]?.split(' ') ?? [])), press()]);
      assert.equal(fight.fighters[0].move, first);
    }
  }
});

test('no hit can be repeated forever: the enemy always gets a chance to act', () => {
  const fastest = Math.min(...Object.values(MOVES).map((m) => m.start));
  for (const [name, m] of Object.entries(MOVES)) assert.ok(m.stun < m.total - m.start + fastest, name);
  const follows = (name, seen = []) => { assert.ok(!seen.includes(name), 'a combo loops'); for (const n of Object.values(MOVES[name].next ?? {})) follows(n, [...seen, name]); };
  for (const name in MOVES) follows(name);
});

test('hits fill the bar: all the damage for the attacker, half for the one who is hit', () => {
  const fight = apart(0.8);
  attack(fight, tap(['punch', 'punch', 'punch'], 12));
  assert.deepEqual(fight.fighters.map((f) => f.energy), [30, 15]);
  const miss = apart(2.4);
  attack(miss, { 0: 'punch' });
  assert.deepEqual(miss.fighters.map((f) => f.energy), [0, 0]);
});

test('the bar stops at full', () => {
  const fight = apart(0.8);
  fight.fighters[0].energy = fight.fighters[1].energy = 99;
  attack(fight, { 0: 'punch' });
  assert.deepEqual(fight.fighters.map((f) => f.energy), [100, 100]);
});

test('the energy button does the strongest move you can pay for', () => {
  for (const [energy, move, left] of [[0, null, 0], [49, null, 49], [50, 'questionKick', 0], [99, 'questionKick', 49], [100, 'spinningHook', 0]]) {
    const fight = apart(1);
    fight.fighters[0].energy = energy;
    const hits = attack(fight, { 0: 'special' });
    assert.deepEqual(hits.map((h) => h.move), move ? [move] : [], `with ${energy}`);
    assert.equal(fight.fighters[0].energy, left); // energy moves do not pay themselves back
  }
});

test('with too little energy the energy button leaves you free to walk and jump', () => {
  const fight = run(alone(), 20, press('right', 'special'));
  assert.equal(fight.fighters[0].action, 'walk');
  run(fight, 3, press('up', 'special'));
  assert.equal(fight.fighters[0].action, 'jumpStart');
});

test('missing an energy move still uses the energy', () => {
  const fight = apart(3);
  fight.fighters[0].energy = 100;
  assert.equal(attack(fight, { 0: 'special' }).length, 0);
  assert.equal(fight.fighters[0].energy, 0);
});

// ---- health, blocking and the knockout
const HIGH = ['punch', 'kick', 'special'];
const healths = (fight) => fight.fighters.map((f) => f.health);

test('a hit takes away its damage, and a miss takes nothing', () => {
  const fight = apart(0.8);
  attack(fight, { 0: 'kick' });
  assert.deepEqual(healths(fight), [tuning.health, tuning.health - MOVES.frontKick.damage]);
  const miss = apart(2.4);
  attack(miss, { 0: 'kick' });
  assert.deepEqual(healths(miss), [tuning.health, tuning.health]);
});

test('a high block stops everything except low kicks, and a low block stops low kicks', () => {
  const against = (keys, ...hold) => {
    const fight = apart(0.8);
    fight.fighters[0].energy = 50;
    run(fight, 10, press(), press(...hold));
    return [attack(fight, { 0: keys }, { two: press(...hold) }), fight];
  };
  for (const keys of [...HIGH, 'down punch']) {
    const [hits, fight] = against(keys, 'block');
    assert.deepEqual(hits.map((h) => h.blocked), [true], keys);
    const { damage } = MOVES[hits[0].move];
    assert.equal(fight.fighters[1].health, tuning.health - damage * tuning.blockedDamage);
  }
  assert.deepEqual(against('down kick', 'block')[0].map((h) => h.blocked), [false]);
  assert.deepEqual(against('down kick', 'block', 'down')[0].map((h) => h.blocked), [true]);
  assert.deepEqual(against('kick', 'block', 'down')[0].map((h) => h.blocked), [false]);
  assert.equal(against('punch', 'block', 'down')[0].length, 0); // goes over a low block
});

test('a block stops the combo, and the blocker recovers first', () => {
  const fight = apart(0.8);
  const hits = attack(fight, { 0: 'punch', 8: 'punch', 14: 'punch' }, { frames: 24, two: press('block') });
  assert.deepEqual(hits.map((h) => h.move), ['jab']);
  for (const [name, m] of Object.entries(MOVES)) assert.ok(tuning.blockStun <= m.total - m.start, name);
});

test('blocking keeps you in place, and letting go frees you', () => {
  const fight = run(alone(), 30, press('block', 'right', 'up'));
  assert.equal(fight.fighters[0].action, 'block');
  assert.equal(fight.fighters[0].x, -tuning.startApart / 2);
  assert.equal(run(fight, 10, press('right')).fighters[0].action, 'walk');
});

test('energy moves give health back only when they land, and never above full', () => {
  const power = (health, energy, two = press(), distance = 1) => {
    const fight = apart(distance);
    Object.assign(fight.fighters[0], { health, energy });
    run(fight, 2, press(), two);
    const hits = attack(fight, { 0: 'special' }, { two });
    return [fight.fighters[0].health, hits[0]?.healed];
  };
  assert.deepEqual(power(100, 50), [115, 15]);
  assert.deepEqual(power(100, 100), [130, 30]);
  assert.deepEqual(power(tuning.health - 4, 100), [tuning.health, 4]);
  assert.deepEqual(power(100, 100, press('block')), [100, 0]);
  assert.deepEqual(power(100, 100, press(), 3), [100, undefined]);
  const plain = apart(0.8);
  plain.fighters[0].health = 100;
  attack(plain, { 0: 'kick' });
  assert.equal(plain.fighters[0].health, 100);
});

test('at zero health the fighter falls, stays down, and nobody can act', () => {
  const fight = apart(0.8);
  fight.fighters[1].health = 5;
  attack(fight, { 0: 'punch' }, { frames: 60 });
  const [winner, loser] = fight.fighters;
  assert.deepEqual([fight.over, loser.health, loser.action], [{ winner: 0 }, 0, 'down']);
  const spot = winner.x;
  assert.equal(attack(fight, { 0: 'punch', 40: 'kick', 100: 'right' }, { two: press('punch', 'right') }).length, 0);
  assert.deepEqual([winner.action, winner.x, loser.action, loser.health], ['idle', spot, 'down', 0]);
});

test('a fighter knocked out in the air lands and stays down', () => {
  const fight = apart(0.9);
  Object.assign(fight.fighters[1], { action: 'air', y: 0.4, vy: 1, health: 1 });
  attack(fight, { 0: 'kick' });
  assert.deepEqual([fight.fighters[1].action, fight.fighters[1].y, fight.over.winner], ['down', 0, 0]);
});

test('both can be knocked out at once, and healing does not save only one of them', () => {
  const fight = apart(0.8);
  for (const f of fight.fighters) f.health = 5;
  run(fight, 9, press('punch'), press('punch'));
  assert.deepEqual([fight.over, healths(fight)], [{ winner: null }, [0, 0]]);
  const power = apart(1);
  for (const f of power.fighters) Object.assign(f, { health: 20, energy: 100 });
  run(power, MOVES.spinningHook.start + 1, press('special'), press('special'));
  assert.deepEqual([power.over, healths(power)], [{ winner: null }, [0, 0]]);
});

test('the practice fighter can stand, block and attack', () => {
  const play = (changes, one) => {
    const fight = createFight(), practice = createPractice(), seen = new Set();
    for (let i = 0; i < changes; i++) practice.change();
    for (let i = 0; i < 1500; i++) {
      stepFight(fight, [one, practice.read(fight)]);
      for (const e of fight.events) if (e.by === 1) seen.add(e.move + (e.blocked ? ' blocked' : ''));
    }
    return { fight, seen: [...seen].sort() };
  };
  assert.deepEqual(play(0, press()).seen, []);
  assert.equal(play(1, press()).fight.fighters[1].action, 'block');
  const { fight, seen } = play(2, press());
  assert.ok(['jab', 'frontKick', 'lowKick'].every((m) => seen.includes(m)), seen.join());
  assert.ok(fight.fighters[0].health < tuning.health);
  assert.ok(play(2, press('block')).seen.includes('jab blocked'));
});
