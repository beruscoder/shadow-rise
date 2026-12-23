import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createFight, stepFight } from './fight.js';
import { createMatch, stepMatch } from './match.js';
import { MOVES, STYLES, finisherOf } from './moves.js';
import { tuning } from './tuning.js';
import { createPractice } from '../game/practice.js';

const press = (...keys) => ({ left: false, right: false, inside: false, outside: false, jump: false, crouch: false, ...Object.fromEntries(keys.map((k) => [k, true])) });
const run = (fight, frames, one = press(), two = press(), look = () => {}) => {
  for (let i = 0; i < frames; i++) { stepFight(fight, [one, two]); look(fight); }
  return fight;
};
const alone = () => { const fight = createFight(); fight.fighters[1].x = 2.7; return fight; }; // the enemy is out of the way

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
  run(fight, 1, press('jump'));
  run(fight, 70, press(), press(), () => { top = Math.max(top, fight.fighters[0].y); });
  assert.ok(top > 1 && top < 1.5, `jump height ${top}`);
  assert.equal(fight.fighters[0].y, 0);
  assert.equal(fight.fighters[0].action, 'idle');
});

test('you cannot walk or crouch in the air', () => {
  const fight = run(run(createFight(), 6, press('jump')), 5, press('left', 'crouch'));
  assert.equal(fight.fighters[0].action, 'air');
  assert.equal(fight.fighters[0].x, -tuning.startApart / 2);
});

test('crouching stops a walk', () => {
  const fight = run(run(alone(), 20, press('right')), 15, press('crouch'));
  assert.equal(fight.fighters[0].action, 'crouch');
  assert.equal(fight.fighters[0].vx, 0);
});

test('nobody leaves the arena or walks through the enemy', () => {
  const fight = createFight();
  run(fight, 400, press('right'), press('left'), ({ fighters: [a, b] }) => assert.ok(b.x - a.x > tuning.bodyWidth - 0.09));
  run(fight, 1200, press('right'), press());
  const [a, b] = fight.fighters;
  assert.equal(b.x, tuning.arenaHalf); // pushed all the way to the edge
  assert.ok(b.x - a.x > tuning.bodyWidth - 0.09);
  run(fight, 900, press('left'), press('left'));
  assert.equal(a.x, -tuning.arenaHalf);
});

test('the fighters can never get too far apart to fit in the picture', () => {
  const near = ({ fighters: [a, b] }) => assert.ok(Math.abs(a.x - b.x) <= tuning.mostApart + 1e-9);
  const fight = run(createFight(), 300, press('left'), press(), near);
  assert.equal(fight.fighters[1].x, tuning.startApart / 2); // the one who stands still is not dragged along
  run(fight, 300, press('left', 'jump'), press('right', 'jump'), near);
  assert.ok(Math.abs(fight.fighters[0].x - fight.fighters[1].x) > tuning.mostApart - 0.1);
});

test('can jump over the enemy, and both then turn around', () => {
  const fight = createFight();
  while (fight.fighters[1].x - fight.fighters[0].x > 1) stepFight(fight, [press('right'), press()]);
  run(fight, 6, press('jump', 'right'));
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
    if (i % 12 === 0) inputs = inputs.map(() => ({ left: random() < 0.4, right: random() < 0.4, inside: random() < 0.35, outside: random() < 0.3, jump: random() < 0.2, crouch: random() < 0.2, punch: random() < 0.3, kick: random() < 0.3, special: random() < 0.2, block: random() < 0.2 }));
    for (const f of fight.fighters) f.health = tuning.health; // keep the fight going
    last = fight.fighters.map((f) => ({ ...f }));
    stepFight(fight, inputs);
    const [a, b] = fight.fighters;
    for (const f of [a, b]) assert.ok(Number.isFinite(f.x + f.z + fight.turn) && Math.abs(f.x) <= tuning.arenaHalf && Math.abs(f.z) <= tuning.arenaDeep && f.y >= 0);
    fight.fighters.forEach((f, k) => assert.ok(Math.hypot(f.x - last[k].x, f.z - last[k].z) < 0.2, 'no sudden jumps in place'));
    together = Math.hypot(a.x - b.x, a.z - b.z) < tuning.bodyWidth - 0.1 && a.y === 0 && b.y === 0 ? together + 1 : 0;
    assert.ok(together < 15, 'stuck together');
  }
});

test('the same inputs always give exactly the same fight', () => {
  const play = () => { const f = createFight(); for (let i = 0; i < 900; i++) stepFight(f, [press(['right', 'jump', 'left', 'inside', 'outside', 'crouch'][Math.floor(i / 37) % 6]), press(['left', 'crouch', 'jump', 'outside'][Math.floor(i / 23) % 4])]); return f; };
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
  for (const [keys, move] of [['punch', 'jab'], ['kick', 'frontKick'], ['crouch punch', 'uppercut'], ['crouch kick', 'lowKick']]) {
    const hits = attack(apart(0.7), { 0: keys });
    assert.deepEqual(hits.map((h) => h.move), [move]);
    assert.equal(hits[0].at, MOVES[move].start);
  }
});

test('attacks miss from too far away', () => {
  for (const keys of ['punch', 'kick', 'crouch punch', 'crouch kick']) assert.equal(attack(apart(1.9), { 0: keys }).length, 0);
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
  const ducked = () => run(apart(0.8), 15, press(), press('crouch'));
  assert.equal(attack(ducked(), { 0: 'punch' }, { two: press('crouch') }).length, 0);
  assert.equal(attack(ducked(), { 0: 'crouch kick' }, { two: press('crouch') }).length, 1);
});

test('jumping goes over a low kick', () => {
  assert.equal(attack(apart(1), { 0: 'crouch kick' }, { frames: 40, two: (i) => (i < 3 ? press('jump') : press()) }).length, 0);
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
    [0.9, ['crouch punch', 'punch'], ['uppercut', 'frontUppercut']],
    [0.9, ['crouch punch', 'crouch punch'], ['uppercut', 'frontUppercut']],
  ]) for (let distance = 0.6; distance <= far + 0.01; distance += 0.1) assert.deepEqual(combo(distance, keys), moves, `${keys} from ${distance.toFixed(1)} m`);
});

test('a miss stops the combo', () => {
  for (const [keys, first] of [[['punch', 'punch'], 'jab'], [['kick', 'kick'], 'frontKick'], [['kick', 'punch'], 'frontKick'], [['crouch punch', 'punch'], 'uppercut']]) {
    const fight = apart(2.4);
    for (let i = 0; i < MOVES[first].total - 1; i++) {
      stepFight(fight, [press(...(tap(keys)[i]?.split(' ') ?? [])), press()]);
      assert.equal(fight.fighters[0].move, first);
    }
  }
});

test('no hit can be repeated forever: the enemy always gets a chance to act', () => {
  const fastest = Math.min(...Object.values(MOVES).map((m) => m.start));
  for (const [name, m] of Object.entries(MOVES)) {
    assert.ok(m.stun < m.total - m.start + fastest, name);
    if (m.scene) assert.ok(m.stun < m.scene.total - m.scene.hits.at(-1).at + fastest, `${name} scene`);
  }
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
  for (const [energy, move, left] of [[0, null, 0], [49, null, 49], [50, 'weapon', 0], [99, 'weapon', 49], [100, 'weaponFull', 0]]) {
    const fight = apart(1);
    fight.fighters[0].energy = energy;
    const hits = attack(fight, { 0: 'special' }, { frames: 300 });
    assert.deepEqual(hits.map((h) => h.move), move ? Array(1 + MOVES[move].scene.hits.length).fill(move) : [], `with ${energy}`);
    assert.equal(fight.fighters[0].energy, left); // energy moves do not pay themselves back
  }
});

test('with too little energy the energy button leaves you free to walk and jump', () => {
  const fight = run(alone(), 20, press('right', 'special'));
  assert.equal(fight.fighters[0].action, 'walk');
  run(fight, 3, press('jump', 'special'));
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
  for (const keys of [...HIGH, 'crouch punch']) {
    const [hits, fight] = against(keys, 'block');
    assert.deepEqual(hits.map((h) => h.blocked), [true], keys);
    const { damage } = MOVES[hits[0].move];
    assert.equal(fight.fighters[1].health, tuning.health - damage * tuning.blockedDamage);
  }
  assert.deepEqual(against('crouch kick', 'block')[0].map((h) => h.blocked), [false]);
  assert.deepEqual(against('crouch kick', 'block', 'crouch')[0].map((h) => h.blocked), [true]);
  assert.deepEqual(against('kick', 'block', 'crouch')[0].map((h) => h.blocked), [false]);
  assert.equal(against('punch', 'block', 'crouch')[0].length, 0); // goes over a low block
});

test('a block stops the combo, and the blocker recovers first', () => {
  const fight = apart(0.8);
  const hits = attack(fight, { 0: 'punch', 8: 'punch', 14: 'punch' }, { frames: 24, two: press('block') });
  assert.deepEqual(hits.map((h) => h.move), ['jab']);
  for (const [name, m] of Object.entries(MOVES)) assert.ok(tuning.blockStun <= m.total - m.start, name);
});

test('blocking keeps you in place, and letting go frees you', () => {
  const fight = run(alone(), 30, press('block', 'right', 'jump'));
  assert.equal(fight.fighters[0].action, 'block');
  assert.equal(fight.fighters[0].x, -tuning.startApart / 2);
  assert.equal(run(fight, 10, press('right')).fighters[0].action, 'walk');
});

test('energy moves give health back only when they land, and never above full', () => {
  const power = (health, energy, two = press(), distance = 1) => {
    const fight = apart(distance);
    Object.assign(fight.fighters[0], { health, energy });
    run(fight, 2, press(), two);
    const hits = attack(fight, { 0: 'special' }, { two, frames: 300 });
    return [fight.fighters[0].health, hits.at(-1)?.healed];
  };
  assert.deepEqual(power(100, 50), [120, 20]);
  assert.deepEqual(power(100, 100), [140, 40]);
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
  for (const f of power.fighters) Object.assign(f, { health: 15, energy: 100 });
  run(power, MOVES.weaponFull.start + 1, press('special'), press('special'));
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

// ---- walking in every direction
const gap = ({ fighters: [a, b] }) => Math.hypot(a.x - b.x, a.z - b.z);

test('walks inside and outside, and diagonally no faster', () => {
  assert.ok(run(alone(), 30, press('inside')).fighters[0].z < -0.7);
  assert.ok(run(alone(), 30, press('outside')).fighters[0].z > 0.7);
  const f = run(alone(), 20, press('right', 'inside')).fighters[0];
  assert.ok(Math.hypot(f.vx, f.vz) <= tuning.walkForward + 1e-9 && f.vx > 0 && f.vz < 0);
});

test('you can walk all the way around the enemy, who keeps looking at you', () => {
  for (const distance of [0.6, 1.2, 2.5]) {
  const fight = apart(distance); let round = 0, last = 0;
  run(fight, distance > 2 ? 900 : 480, press('inside'), press(), ({ fighters: [a, b] }) => {
    const angle = Math.atan2(a.z - b.z, a.x - b.x) - Math.PI;
    round += Math.atan2(Math.sin(angle - last), Math.cos(angle - last)); last = angle;
    assert.ok(a.aimX * b.aimX + a.aimZ * b.aimZ < -0.99, 'they look at each other');
    assert.equal(a.facing, 1); // you stay on the left of the picture
  });
  assert.ok(Math.abs(round) > Math.PI * 2, `went round ${round}`);
  assert.ok(Math.abs(gap(fight) - distance) < 0.45, `drifted from ${distance} to ${gap(fight)} m`);
  }
});

test('the picture turns until the fighters are side by side again', () => {
  const fight = createFight();
  fight.fighters[1].x = 0.5; fight.fighters[1].z = -1.5;
  run(fight, 240);
  const [a, b] = fight.fighters, deep = (b.x - a.x) * Math.sin(fight.turn) + (b.z - a.z) * Math.cos(fight.turn);
  assert.ok(Math.abs(deep) < 0.02);
});

test('stepping aside in time makes a straight attack miss, and standing still does not', () => {
  const dodge = (keys, wait, way) => {
    const fight = apart(1);
    fight.fighters[0].energy = 100;
    return attack(fight, { 0: keys }, { two: (i) => (way && i >= wait ? press(way) : press()) }).length;
  };
  for (const way of ['inside', 'outside']) {
    assert.equal(dodge('kick', 0, way), 0);
    assert.equal(dodge('special', MOVES.weaponFull.intro, way), 0, 'a slow energy move can be dodged after you see it start');
    assert.equal(dodge('special', MOVES.weaponFull.start - 3, way) > 0, true, 'too late');
    assert.equal(dodge('punch', 0, way), 1, 'a quick jab is too fast to step away from');
  }
  assert.equal(dodge('kick'), 1);
});

test('every move and combo works the same in every direction', () => {
  for (const keys of [['punch', 'punch', 'punch'], ['punch', 'punch', 'kick'], ['kick', 'punch'], ['kick', 'kick', 'kick'], ['crouch punch', 'punch'], ['crouch kick'], ['special']]) for (const block of [false, true]) {
    const results = [0, 0.7, 1.6, 2.9, 4.4, 5.8].map((angle) => {
      const fight = createFight(), [a, b] = fight.fighters, x = Math.cos(angle) * 0.45, z = Math.sin(angle) * 0.45;
      Object.assign(a, { x: -x, z: -z, energy: 100 }); Object.assign(b, { x, z });
      return attack(fight, tap(keys, 12), { two: block ? press('block') : press() }).map((h) => `${h.move} ${h.blocked} ${h.at}`);
    });
    assert.ok(results[0].length);
    for (const other of results) assert.deepEqual(other, results[0]);
  }
});

test('a hit pushes the enemy straight away from you, also when he stands deeper', () => {
  const fight = createFight(), [a, b] = fight.fighters;
  Object.assign(a, { x: 0, z: 0.4 }); Object.assign(b, { x: 0, z: -0.4 });
  attack(fight, { 0: 'punch' });
  assert.ok(b.z < -0.45 && Math.abs(b.x) < 1e-6);
});

test('nobody leaves the arena on the inside or outside, and the attacker slides back there', () => {
  for (const way of ['inside', 'outside']) {
    const fight = createFight(); let furthest = 0;
    run(fight, 900, press(way), press(way), ({ fighters }) => { for (const f of fighters) { furthest = Math.max(furthest, Math.abs(f.z)); } });
    assert.equal(furthest, tuning.arenaDeep, way);
  }
  const fight = createFight(), [a, b] = fight.fighters;
  Object.assign(a, { x: 0, z: tuning.arenaDeep - 0.7 }); Object.assign(b, { x: 0, z: tuning.arenaDeep });
  attack(fight, { 0: 'punch' });
  assert.ok(gap(fight) > 0.72);
});

test('the practice fighter also finds you when you stand deeper in the arena', () => {
  const fight = createFight(), practice = createPractice(), hits = [];
  practice.change(); practice.change();
  Object.assign(fight.fighters[0], { x: 3, z: -3.5 });
  for (let i = 0; i < 900; i++) { stepFight(fight, [press(), practice.read(fight)]); hits.push(...fight.events); }
  assert.ok(hits.length >= 3);
});

test('a side jump curves around the enemy: you land beside him, still close and looking at him', () => {
  for (const [way, sign] of [['inside', -1], ['outside', 1]]) for (const distance of [0.7, 1, 1.8]) {
    const fight = apart(distance);
    run(fight, 6, press(way, 'jump'));
    let frames = 6;
    while (fight.fighters[0].action !== 'idle') { stepFight(fight, [press(), press()]); assert.ok(++frames < 60); }
    const [a, b] = fight.fighters, angle = Math.abs(Math.atan2(a.z - b.z, b.x - a.x));
    assert.ok(Math.abs(gap(fight) - distance) < 0.2, `from ${distance} to ${gap(fight)}`);
    assert.ok(Math.sign(a.z) === sign && angle > 0.7, `turned ${angle}`);
    assert.ok(a.aimX * (b.x - a.x) + a.aimZ * (b.z - a.z) > gap(fight) * 0.99);
  }
});

test('a side jump gets you out of the way of a kick, and you can hit back before he recovers', () => {
  const fight = apart(1), hits = [];
  for (let i = 0; i < 90; i++) {
    stepFight(fight, [i < 3 ? press('inside', 'jump') : i === 38 ? press('punch') : press(), i === 0 ? press('kick') : press()]);
    hits.push(...fight.events);
  }
  assert.deepEqual(hits.map((h) => [h.by, h.move, h.blocked]), [[0, 'jab', false]]);
});

// ---- crawling and rolling
const turned = ({ fighters: [a, b] }) => Math.abs(Math.atan2(a.z - b.z, b.x - a.x)); // how far fighter 0 went around the other one

test('holding crouch and walking crawls in every direction, slower than a walk, and stops when you let go', () => {
  for (const [way, axis, sign] of [['right', 'x', 1], ['left', 'x', -1], ['inside', 'z', -1], ['outside', 'z', 1]]) {
    const from = alone().fighters[0][axis], crawled = run(alone(), 40, press('crouch', way)), walked = run(alone(), 40, press(way));
    assert.equal(crawled.fighters[0].action, 'crawl');
    const far = (crawled.fighters[0][axis] - from) * sign;
    assert.ok(far > 0.4 && far < (walked.fighters[0][axis] - from) * sign * 0.7, `${way}: ${far}`);
    run(crawled, 12, press('crouch'));
    assert.deepEqual([crawled.fighters[0].action, crawled.fighters[0].vx, crawled.fighters[0].vz], ['crouch', 0, 0]);
    assert.equal(run(crawled, 2).fighters[0].action, 'idle');
  }
});

test('a crawl stops a little before the enemy, close enough to hit him', () => {
  const fight = run(apart(1.6), 120, press('crouch', 'right'));
  assert.ok(Math.abs(gap(fight) - tuning.crawlNear) < 0.06, `${gap(fight)}`);
  assert.equal(attack(fight, { 0: 'crouch punch' }).length, 1);
});

test('a crawl goes under everything except low kicks', () => {
  const low = () => run(apart(1.3), 14, press(), press('crouch', 'left')); // he crawls towards the attacker
  for (const [keys, hits] of [['punch', 0], ['kick', 0], ['special', 0], ['crouch kick', 1]]) {
    const fight = low(); fight.fighters[0].energy = 100;
    assert.equal(attack(fight, { 0: keys }, { two: press('crouch', 'left') }).length, hits, keys);
  }
  assert.ok(attack(run(apart(0.9), 14, press(), press('crouch')), { 0: 'kick' }, { two: press('crouch') }).length, 'only crouching is not low enough for a front kick');
});

test('from a crawl you can kick low, punch up and block low', () => {
  const crawl = () => run(alone(), 20, press('crouch', 'right'));
  assert.equal(run(crawl(), 1, press('crouch', 'right', 'kick')).fighters[0].move, 'lowKick');
  assert.equal(run(crawl(), 1, press('crouch', 'right', 'punch')).fighters[0].move, 'uppercut');
  const { action, low } = run(crawl(), 1, press('crouch', 'right', 'block')).fighters[0];
  assert.deepEqual([action, low], ['block', true]);
});

test('a roll goes the way you press, and ends standing still', () => {
  for (const [way, axis, sign] of [['right', 'x', 1], ['left', 'x', -1], ['inside', 'z', -1], ['outside', 'z', 1]]) {
    const fight = alone(), from = fight.fighters[0][axis];
    run(fight, 1, press(way, 'dodge')); run(fight, tuning.rollTime);
    const [f] = fight.fighters;
    assert.deepEqual([f.action, f.vx, f.vz], ['idle', 0, 0]);
    assert.ok((f[axis] - from) * sign > 1.1, `${way}: ${f[axis] - from}`);
  }
});

test('dodge waits for a direction while it is held, and one press rolls only once', () => {
  const fight = run(alone(), 40, press('dodge'));
  assert.equal(fight.fighters[0].action, 'idle');
  assert.equal(run(fight, 1, press('dodge', 'left')).fighters[0].action, 'roll');
  let rolls = 0;
  run(fight, 200, press('dodge', 'left'), press(), ({ fighters: [f] }) => { if (f.action === 'roll' && f.frame === 0) rolls++; });
  assert.equal(rolls, 0);
  assert.equal(run(run(run(alone(), 3, press('dodge')), 30), 5, press('left')).fighters[0].action, 'walk', 'an old press is forgotten');
});

test('you have to wait a moment between two rolls', () => {
  const fight = alone(), starts = [];
  for (let i = 0; i < 240; i++) { stepFight(fight, [press('left', ...(i % 2 ? [] : ['dodge'])), press()]); if (fight.fighters[0].action === 'roll' && fight.fighters[0].frame === 0) starts.push(i); }
  assert.ok(starts.length >= 3);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= tuning.rollTime + tuning.rollRest, starts.join());
});

test('a roll in time dodges any attack in every direction, and one too late does not', () => {
  // The other fighter attacks at once. The roll begins just before the attack can hit.
  const dodge = (keys, move, early, way) => {
    const fight = apart(0.8); fight.fighters[0].energy = 100;
    return attack(fight, { 0: keys }, { two: (i) => (i === MOVES[move].start - early ? press(way, 'dodge') : press()) }).length;
  };
  for (const [keys, move] of [['punch', 'jab'], ['kick', 'frontKick'], ['crouch kick', 'lowKick'], ['special', 'weaponFull']]) {
    for (const way of ['left', 'right', 'inside', 'outside']) assert.equal(dodge(keys, move, 6, way), 0, `${move} ${way}`);
    assert.ok(dodge(keys, move, 0, 'inside') >= 1, `${move}, too late`);
  }
});

test('the end of a roll can be punished', () => {
  for (const way of ['inside', 'outside']) {
    const punish = (wait) => { const fight = apart(1); run(fight, 1, press(), press(way, 'dodge')); run(fight, wait); return attack(fight, { 0: 'punch' }).length; };
    assert.equal(punish(tuning.rollMove - 3), 1, 'a jab as he comes up lands');
    assert.equal(punish(4), 0, 'a jab while he rolls does not');
  }
});

test('a roll to the side goes around the enemy, and one towards him stops in front of him', () => {
  for (const way of ['inside', 'outside']) {
    const fight = apart(1.2); run(fight, 1, press(way, 'dodge')); run(fight, tuning.rollTime);
    assert.ok(turned(fight) > 0.6, `turned ${turned(fight)}`);
    assert.ok(Math.abs(gap(fight) - 1.2) < 0.2, `now ${gap(fight)} m away`);
  }
  const fight = apart(1), where = fight.fighters[1].x;
  run(fight, 1, press('right', 'dodge')); run(fight, tuning.rollTime);
  assert.ok(gap(fight) >= tuning.bodyWidth - 0.05);
  assert.ok(Math.abs(fight.fighters[1].x - where) < 0.05, 'he is not pushed away');
});

test('nobody rolls out of the arena, and you cannot attack, jump or block during a roll', () => {
  const fight = alone(); fight.fighters[0].x = -tuning.arenaHalf + 0.3; fight.fighters[1].x = -tuning.arenaHalf + 3;
  run(fight, 1, press('left', 'dodge'));
  run(fight, 15, press('jump', 'block', 'crouch'));
  assert.equal(fight.fighters[0].action, 'roll');
  run(fight, 30);
  assert.equal(fight.fighters[0].x, -tuning.arenaHalf);
});

// ---- energy moves with a weapon
const power = (distance, energy = 100) => { const fight = apart(distance); fight.fighters[0].energy = energy; return fight; };

test('everything stands still while a weapon is drawn, and the enemy can dodge after that', () => {
  const fight = power(1.6), { intro } = MOVES.weaponFull;
  run(fight, 1, press('special'), press('left'));
  const before = { ...fight.fighters[1] };
  run(fight, intro - 1, press(), press('left', 'punch'));
  assert.deepEqual([fight.fighters[1].x, fight.fighters[1].frame, fight.fighters[1].action], [before.x, before.frame, before.action]);
  run(fight, 5, press(), press('right'));
  assert.ok(fight.fighters[1].x > before.x - 0.05 && fight.fighters[1].frame > 0);
});

test('two fighters drawing their weapons at the same time do not block each other', () => {
  const fight = power(1.2); fight.fighters[1].energy = 100;
  run(fight, 400, press('special'), press('special'));
  assert.deepEqual(fight.fighters.map((f) => f.action), ['idle', 'idle']);
  assert.equal(healths(fight)[0], healths(fight)[1]);
});

test('the scene does all its damage, the enemy cannot escape it, and both are free afterwards', () => {
  for (const [energy, name] of [[50, 'weapon'], [100, 'weaponFull']]) for (const distance of [0.6, 1, 1.5]) for (const wall of [0, 7.9]) {
    const fight = power(distance, energy), move = MOVES[name]; let caught = 0;
    for (const f of fight.fighters) f.x += wall;
    const hits = attack(fight, { 0: 'special' }, { frames: 330, two: (i) => { if (fight.fighters[1].action === 'caught') caught++; return i > 250 ? press() : i % 9 && i > move.start ? press('block', 'left') : press(); } });
    const all = move.damage + move.scene.hits.reduce((sum, h) => sum + h.damage, 0);
    assert.equal(fight.fighters[1].health, tuning.health - all, `${name} from ${distance}`);
    assert.equal(hits.filter((h) => h.last).length, 1);
    assert.ok(caught > move.scene.hits.at(-1).at - 3, `caught for ${caught}`);
    assert.deepEqual(fight.fighters.map((f) => f.action), ['idle', 'idle']);
    for (const f of fight.fighters) assert.ok(Math.abs(f.x) <= tuning.arenaHalf);
  }
});

test('a knockout in a scene comes at the last strike', () => {
  const fight = power(1); fight.fighters[1].health = 20;
  const { start, scene } = MOVES.weaponFull;
  run(fight, start + 60, press('special'));
  assert.deepEqual([fight.over, fight.fighters[1].health, fight.fighters[1].action], [null, 0, 'caught']);
  run(fight, scene.hits.at(-1).at);
  assert.deepEqual([fight.over, fight.fighters[1].action, fight.fighters[1].hurt], [{ winner: 0 }, 'down', 'weaponFull']);
});

test('a blocked energy move does not start the scene, and can be punished', () => {
  const fight = power(1), hits = attack(fight, { 0: 'special' }, { frames: MOVES.weaponFull.start + 20, two: press('block') });
  assert.deepEqual(hits.map((h) => h.blocked), [true]);
  assert.equal(attack(fight, {}, { frames: 40, two: (i) => (i < 12 ? press('left') : i === 12 ? press('kick') : press()) }).length, 1); // he walks in and kicks
});

// ---- booster
const boosted = () => { const fight = apart(1); run(run(fight, 1, press('boost')), tuning.boostPose); return fight; };

test('the booster lasts 5 seconds, once per round', () => {
  const fight = boosted(), [me] = fight.fighters; let frames = 0;
  assert.ok(me.boost > 0 && me.action === 'idle');
  while (me.boost && frames < 999) { run(fight, 1); frames++; }
  assert.ok(Math.abs(frames - 300) < 5, `${frames} frames`);
  run(run(fight, 1, press('boost')), 40);
  assert.equal(me.boost, 0);
  assert.equal(createFight().fighters[0].boosted, false);
});

test('boosted hits are harder and boosted walking is faster', () => {
  const fight = boosted();
  const [hit] = attack(fight, { 0: 'kick' });
  assert.equal(hit.blocked, false);
  assert.equal(fight.fighters[1].health, tuning.health - Math.round(MOVES.frontKick.damage * tuning.boostDamage));
  const speed = (f) => { run(f, 20, press('left')); return Math.abs(f.fighters[0].vx); };
  assert.ok(Math.abs(speed(boosted()) / speed(apart(1)) - tuning.boostSpeed) < 0.01);
});

test('a hit while powering up stops the booster, but it can be tried again', () => {
  const fight = apart(0.8);
  run(run(fight, 1, press('boost'), press('punch')), 60);
  assert.deepEqual([fight.fighters[0].boost, fight.fighters[0].boosted], [0, false]);
  run(run(fight, 1, press('boost')), 40);
  assert.ok(fight.fighters[0].boost > 0);
});

test('the booster clock stops during a scene, whose strikes are harder too', () => {
  const fight = boosted(); fight.fighters[0].energy = 100;
  run(fight, MOVES.weaponFull.start + 2, press('special'));
  assert.equal(fight.fighters[0].action, 'scene');
  const left = fight.fighters[0].boost;
  run(fight, 100);
  assert.equal(fight.fighters[0].boost, left);
  run(fight, 80);
  const { damage, scene } = MOVES.weaponFull;
  assert.equal(fight.fighters[1].health, tuning.health - [damage, ...scene.hits.map((h) => h.damage)].reduce((sum, d) => sum + Math.round(d * tuning.boostDamage), 0));
});

// ---- fighting styles
test('every style is equally strong: only where a move hits may be different', () => {
  for (const [name, move] of Object.entries(MOVES)) {
    if (!move.like || name === finisherOf(name.split('-')[0])) continue; // the end of a knockout has no damage of its own
    for (const key of ['start', 'active', 'total', 'low', 'high', 'damage', 'stun', 'push', 'part']) assert.equal(move[key], MOVES[move.like][key], `${name} ${key}`);
    assert.ok(Math.abs(move.reach - MOVES[move.like].reach) < 0.5, name);
    const all = ({ scene }) => scene && scene.hits.reduce((sum, hit) => sum + hit.damage, 0);
    assert.equal(all(move), all(MOVES[move.like]), `${name} scene`);
  }
  for (const [style, buttons] of Object.entries(STYLES)) for (const list of Object.values(buttons)) for (const name of Object.values(list)) assert.ok(MOVES[name], `${style} ${name}`);
  for (const move of Object.values(MOVES)) for (const name of Object.values(move.next ?? {})) assert.ok(MOVES[name], name);
});

test('the combos of every style connect from the same distances', () => {
  const play = (style, keys, distance) => {
    const fight = createFight([style, 'plain']), [me, enemy] = fight.fighters; let next = 0, hits = 0, answered = null;
    me.x = -distance / 2; enemy.x = distance / 2;
    for (let i = 0; i < 240; i++) {
      const now = next < keys.length && (next === 0 || (me.combo && me.move !== answered));
      if (now && next) answered = me.move;
      run(fight, 1, now ? press(...keys[next++]) : press());
      hits += fight.events.length;
    }
    return hits;
  };
  for (const keys of [[['punch'], ['punch'], ['punch']], [['punch'], ['punch'], ['kick']], [['kick'], ['punch']], [['kick'], ['kick'], ['kick']], [['crouch', 'punch'], ['punch']], [['crouch', 'kick']]]) {
    for (const distance of [0.6, 0.8, 0.95]) for (const style of Object.keys(STYLES)) assert.equal(play(style, keys, distance), keys.length, `${style} ${keys.join(' ')} from ${distance}`);
  }
});

test('every knockout by a fighter with a style ends with something giant, and nothing else does', () => {
  const play = (style, keys, health, { energy = 0, boost = 0, block = '' } = {}) => {
    const fight = createFight([style, 'plain']), [me, enemy] = fight.fighters;
    Object.assign(me, { energy, boost, x: -0.4 }); Object.assign(enemy, { x: 0.4, health });
    if (block) run(fight, 5, press(), press(...block.split(' ')));
    let animal = false, early = false;
    run(fight, 2, press(...keys.split(' ')), press(...(block ? block.split(' ') : [])));
    run(fight, 500, press(), press(...(block ? block.split(' ') : [])), () => {
      const now = me.action === 'scene' && MOVES[me.move].scene.hits.some((hit) => hit.spirit);
      animal ||= now;
      if (now && fight.over && me.strike < MOVES[me.move].scene.hits.length) early = true;
    });
    assert.equal(early, false, 'the round ends with the last strike of the animal');
    assert.equal(me.action, 'idle');
    assert.equal(enemy.action === 'down', Boolean(fight.over));
    if (fight.over) assert.deepEqual(fight.over, { winner: 0 });
    return `${animal ? 'animal' : 'none'} ${fight.over ? 'K.O.' : enemy.health}`;
  };
  const { damage, scene } = MOVES.weaponFull, all = scene.hits.reduce((sum, hit) => sum + hit.damage, damage);
  for (const style of Object.keys(STYLES)) {
    const won = `${style === 'plain' ? 'none' : 'animal'} K.O.`;
    for (const keys of ['punch', 'kick', 'crouch punch', 'crouch kick']) assert.equal(play(style, keys, 1), won, `${style} ${keys}`);
    assert.equal(play(style, 'kick', 1, { block: 'block' }), won, `${style} through a block`);
    assert.equal(play(style, 'special', 20, { energy: 50 }), won, `${style} half bar`);
    assert.equal(play(style, 'special', all, { energy: 100 }), won, `${style} full bar`);
    assert.equal(play(style, 'special', all + 20, { energy: 100, boost: 300 }), won, `${style} full bar with booster`);
    assert.equal(play(style, 'special', all + 1, { energy: 100 }), 'none 1');
    assert.equal(play(style, 'special', tuning.health, { energy: 100 }), `none ${tuning.health - all}`);
    assert.equal(play(style, 'punch', tuning.health), `none ${tuning.health - MOVES.jab.damage}`);
  }
});

test('if both fall at the same moment, no animal comes', () => {
  const fight = createFight(['king', 'jaguar']), [a, b] = fight.fighters;
  Object.assign(a, { x: -0.4, health: 1 }); Object.assign(b, { x: 0.4, health: 1 });
  run(fight, 60, press('punch'), press('punch'));
  assert.deepEqual([fight.over, a.action, b.action], [{ winner: null }, 'down', 'down']);
});

test('the clock cannot run out while the animal is coming', () => {
  const match = createMatch(['king', 'jaguar']);
  while (match.phase !== 'fight') stepMatch(match, []);
  const [a, b] = match.fight.fighters;
  a.x = -0.4; b.x = 0.4; b.health = 1;
  stepMatch(match, [press('punch')]);
  while (a.action !== 'scene') stepMatch(match, []);
  match.timeLeft = 5;
  while (match.phase === 'fight') stepMatch(match, []);
  assert.deepEqual([match.fight.over, match.wins], [{ winner: 0 }, [1, 0]]);
});
