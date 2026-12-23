import test from 'node:test';
import assert from 'node:assert/strict';
import { createEar } from './hear.js';
import { RATE, RECIPES, windLoop } from './sound-recipes.js';
import { createBrain } from '../rules/brain.js';
import { createMatch, stepMatch } from '../rules/match.js';

const LOOKS = [{ weapon: 'sabre', ending: 'elephant' }, { weapon: 'heavy', ending: 'ice' }];
// Plays a match and collects everything that is heard: [{ name, frame, ... }]. each(match, sounds) is called after every frame.
function listen(one, two, { frames = 60000, setUp = () => {}, each = () => {} } = {}) {
  const match = createMatch(['king', 'viking']), ear = createEar(), all = [];
  setUp(match);
  for (let i = 0; i < frames; i++) {
    stepMatch(match, [one(match.fight, 0), two(match.fight, 1)]);
    const sounds = ear.hear(match, LOOKS);
    all.push(...sounds.map((sound) => ({ ...sound, frame: i })));
    each(match, sounds);
    if (match.phase === 'over' && match.frame > 120) break;
  }
  return all;
}
const nobody = () => ({}), brain = (seed, level = 'hard') => createBrain({ level, seed }).read;
const count = (all, name) => all.filter((sound) => sound.name === name).length;

test('every recipe makes a clean sound: no broken numbers, not too loud, and it ends in silence', () => {
  for (const [name, recipes] of Object.entries(RECIPES)) {
    recipes.forEach((recipe) => {
      const list = recipe();
      assert.ok(list.every((v) => Math.abs(v) <= 0.91), name); // a broken number (NaN) fails this too
      assert.ok(list.some((v) => Math.abs(v) > 0.8), `${name} is too quiet`);
      assert.ok(Math.abs(list.at(-1)) < 0.01, `${name} ends with a click`);
      assert.ok(list.length < RATE * 3, `${name} is too long`);
    });
  }
});

test('the wind goes around without a jump', () => {
  const wind = windLoop(2);
  let most = 0;
  for (let i = 1; i < wind.length; i++) most = Math.max(most, Math.abs(wind[i] - wind[i - 1]));
  assert.ok(Math.abs(wind[0] - wind.at(-1)) <= most);
});

test('a whole match: every hit is heard, and every sound that is asked for exists', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 6; seed++) {
    listen(brain(seed), brain(seed + 50), { each: (match, sounds) => {
      const names = sounds.map(({ name }) => name);
      names.forEach((name) => { assert.ok(RECIPES[name], name); seen.add(name); });
      for (const event of match.fight.events) assert.ok(names.some((name) => /^(hit|blocked|slash|heavy|stomp)/.test(name)), event.move);
    } });
  }
  for (const name of ['round', 'fight', 'step', 'punchAir', 'kickAir', 'hitLight', 'hitMiddle', 'hitHeavy', 'blocked', 'draw', 'weaponAir', 'slash', 'heavy', 'knockout']) assert.ok(seen.has(name), name);
});

test('things that happen once are heard once, also while the enemy stands frozen', () => {
  const all = listen((fight) => ({ special: fight.frame === 100 }), nobody, { frames: 400, setUp: ({ fight }) => {
    fight.fighters[0].energy = 100; fight.fighters[0].x = -0.6; fight.fighters[1].x = 0.6;
  } });
  for (const name of ['round', 'fight', 'draw', 'chargeFull', 'weaponAir']) assert.equal(count(all, name), 1, name);
  assert.equal(count(all, 'slash'), 6); // the first strike and the five of the scene
});

test('the giant ending calls once, before it strikes, and then comes the knockout', () => {
  const all = listen((fight) => ({ punch: fight.frame === 100 }), nobody, { frames: 500, setUp: ({ fight }) => {
    fight.fighters[1].health = 5; fight.fighters[0].x = -0.45; fight.fighters[1].x = 0.45;
  } });
  const when = (name) => all.find((sound) => sound.name === name)?.frame;
  assert.equal(count(all, 'elephant'), 1);
  assert.equal(count(all, 'knockout'), 1);
  assert.ok(when('hitLight') < when('elephant') && when('elephant') < when('stomp') && when('stomp') < when('knockout'));
});

test('walking makes footsteps, standing still does not', () => {
  const steps = (press) => count(listen(press, nobody, { frames: 330 }), 'step');
  assert.equal(steps(nobody), 0);
  const heard = steps(() => ({ inside: true })); // four seconds of circling
  assert.ok(heard >= 8 && heard <= 14, `${heard}`);
});
