// A whole fight, made of rounds. Like fight.js, this has no drawing, page, clock or keyboard in it.
// Call stepMatch 60 times for every second.
import { createFight, isFinishing, isWaiting, stepFight } from './fight.js';
import { tuning } from './tuning.js';

const NOBODY = [undefined, undefined]; // no buttons pressed by either fighter

// The fighter who must win by knockout. If time runs out, the other one gets the round.
const CHALLENGER = 0;

// phase is one of: ready ("Round 1", nobody can move), fight, ended (the round is over), over (the whole fight is over).
// frame counts how long the phase has lasted. winner is 0 or 1 once the whole fight is over.
// styles: the fighting style of each fighter, see STYLES in moves.js.
export function createMatch(styles) {
  return { styles, round: 1, wins: [0, 0], phase: 'ready', frame: 0, timeLeft: tuning.roundSeconds * 60, winner: null, fight: createFight(styles) };
}

const enter = (match, phase) => { match.phase = phase; match.frame = 0; };

// Both have enough wins but are level, so one more round decides it.
export const isLastRound = ({ wins }) => wins[0] === wins[1] && wins[0] >= tuning.roundsToWin;

function finishRound(match) {
  const { winner } = match.fight.over;
  if (winner === null) { match.wins[0]++; match.wins[1]++; } else match.wins[winner]++; // both fell: a point each
  const [a, b] = match.wins;
  if (Math.max(a, b) >= tuning.roundsToWin && a !== b) {
    match.winner = a > b ? 0 : 1;
    enter(match, 'over');
  } else enter(match, 'ended');
}

function nextRound(match) {
  const energy = match.fight.fighters.map((fighter) => fighter.energy); // energy is kept, everything else starts again
  match.fight = createFight(match.styles);
  match.fight.fighters.forEach((fighter, i) => { fighter.energy = energy[i]; });
  match.round++;
  match.timeLeft = tuning.roundSeconds * 60;
  enter(match, 'ready');
}

// Moves everything on by one frame. inputs are the same as for stepFight.
export function stepMatch(match, inputs) {
  match.frame++;
  if (match.phase === 'ready' && match.frame > tuning.readyTime) enter(match, 'fight');
  if (match.phase === 'ended' && match.frame > tuning.roundEndTime) nextRound(match);
  const fighting = match.phase === 'fight';
  stepFight(match.fight, fighting ? inputs : NOBODY);
  if (!fighting) return match;
  if (!isWaiting(match.fight) && !isFinishing(match.fight)) match.timeLeft--;
  if (match.timeLeft <= 0 && !match.fight.over) match.fight.over = { winner: 1 - CHALLENGER, timeUp: true };
  if (match.fight.over) finishRound(match);
  return match;
}
