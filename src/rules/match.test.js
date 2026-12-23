import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, isLastRound, stepMatch } from './match.js';
import { tuning } from './tuning.js';

const run = (match, frames, inputs = [{}, {}]) => { for (let i = 0; i < frames; i++) stepMatch(match, inputs); return match; };
const until = (match, phase, inputs) => { for (let i = 0; match.phase !== phase; i++) { assert.ok(i < 30000, `never reached ${phase}`); stepMatch(match, inputs ?? [{}, {}]); } return match; };
// Plays one round that ends in a knockout. losers: which fighters fall.
function knockout(match, ...losers) {
  until(match, 'fight');
  match.fight.fighters.forEach((f, i) => { f.x = i ? 0.4 : -0.4; if (losers.includes(i)) f.health = 1; });
  const hits = [0, 1].map((i) => ({ punch: losers.includes(1 - i) }));
  for (let i = 0; i < 30 && match.phase === 'fight'; i++) stepMatch(match, hits);
  assert.notEqual(match.phase, 'fight');
  return match;
}

test('nobody can move until the round starts, and the timer waits too', () => {
  const match = createMatch(), start = match.fight.fighters[0].x;
  run(match, tuning.readyTime, [{ right: true, punch: true }, { left: true }]);
  assert.deepEqual([match.phase, match.fight.fighters[0].x, match.timeLeft], ['ready', start, tuning.roundSeconds * 60]);
  run(match, 10, [{ right: true }, {}]);
  assert.equal(match.phase, 'fight');
  assert.ok(match.fight.fighters[0].x > start);
});

test('two round wins win the fight', () => {
  const match = knockout(createMatch(), 1);
  assert.deepEqual([match.phase, match.wins, match.winner], ['ended', [1, 0], null]);
  knockout(match, 0);
  assert.deepEqual([match.phase, match.wins, match.round], ['ended', [1, 1], 2]);
  knockout(match, 1);
  assert.deepEqual([match.phase, match.wins, match.winner], ['over', [2, 1], 0]);
  run(match, 2000, [{ punch: true }, { punch: true }]);
  assert.deepEqual([match.phase, match.wins, match.round], ['over', [2, 1], 3]); // stays finished
});

test('a new round gives full health and the starting places, and keeps the energy', () => {
  const match = knockout(createMatch(), 1);
  match.fight.fighters[0].energy = 70;
  match.fight.fighters[1].energy = 35;
  until(match, 'ready');
  const { fighters } = match.fight;
  assert.deepEqual(fighters.map((f) => [f.health, f.energy, f.x, f.action]), [[tuning.health, 70, -tuning.startApart / 2, 'idle'], [tuning.health, 35, tuning.startApart / 2, 'idle']]);
  assert.deepEqual([match.round, match.timeLeft], [2, tuning.roundSeconds * 60]);
});

test('when time runs out the player loses the round, even with more health', () => {
  assert.equal(tuning.roundSeconds, 300);
  const match = until(createMatch(), 'fight');
  match.fight.fighters[1].health = 3;
  run(match, tuning.roundSeconds * 60 - 2);
  assert.equal(match.phase, 'fight');
  run(match, 1);
  assert.deepEqual([match.phase, match.wins, match.fight.over], ['ended', [0, 1], { winner: 1, timeUp: true }]);
});

test('a hit that lands after time ran out does nothing', () => {
  const match = until(createMatch(), 'fight');
  match.fight.fighters.forEach((f, i) => { f.x = i ? 0.4 : -0.4; f.health = 1; });
  match.timeLeft = 4;
  run(match, 60, [{ punch: true }, {}]);
  assert.deepEqual([match.wins, match.fight.fighters[1].health, match.fight.fighters[1].action], [[0, 1], 1, 'idle']);
});

test('a knockout in the very last frame still counts', () => {
  const match = until(createMatch(), 'fight');
  match.fight.fighters.forEach((f, i) => { f.x = i ? 0.4 : -0.4; f.health = 1; });
  while (match.phase === 'fight') { match.timeLeft = match.fight.fighters[0].frame === 7 && match.fight.fighters[0].action === 'attack' ? 1 : 100; stepMatch(match, [{ punch: true }, {}]); }
  assert.deepEqual([match.wins, match.fight.over], [[1, 0], { winner: 0 }]);
});

test('if both fall, both get a point; level at two each needs a last round, which is replayed if both fall again', () => {
  const match = knockout(createMatch(), 0, 1);
  assert.deepEqual([match.phase, match.wins], ['ended', [1, 1]]);
  knockout(match, 0, 1);
  assert.deepEqual([match.phase, match.wins, isLastRound(match)], ['ended', [2, 2], true]);
  knockout(match, 0, 1);
  assert.deepEqual([match.phase, isLastRound(match)], ['ended', true]);
  knockout(match, 0);
  assert.deepEqual([match.phase, match.winner], ['over', 1]);
});

test('the same inputs always give exactly the same fight', () => {
  const play = () => { const m = createMatch(); for (let i = 0; i < 6000; i++) stepMatch(m, [{ right: i % 50 < 30, punch: i % 9 === 0, kick: i % 31 === 0 }, { left: i % 40 < 30, kick: i % 37 === 0, block: i % 90 < 20 }]); return m; };
  const match = play();
  assert.ok(match.wins[0] + match.wins[1] > 0, 'somebody won a round');
  assert.deepEqual(match, play());
});
