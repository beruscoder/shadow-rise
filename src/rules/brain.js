// The brain of a computer opponent. It looks at the fight and answers with buttons, like a player, so it has to follow the same rules.
// It notices what you do a little late (reaction), and it makes mistakes. All its numbers are in tuning.js: levels and brains.
// Like the other rules: no drawing, page, clock or keyboard, and all its luck comes from a seed, so a fight can be replayed exactly.
import { energyMove } from './fight.js';
import { MOVES, STYLES } from './moves.js';
import { brains, levels, tuning } from './tuning.js';

const FREE = ['idle', 'walk', 'crouch', 'crawl', 'block'];
const PRESS = { punch: ['punch'], kick: ['kick'], lowPunch: ['crouch', 'punch'], lowKick: ['crouch', 'kick'] };
const ROOM = 0.05;  // how much closer than the longest reach it wants to be before it hits, in metres
const EDGE = 0.8;   // this close to the edge of the arena it goes around you instead of back

// A list of numbers between 0 and 1 that looks random, but is always the same for the same seed.
export function createLuck(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// level: easy, normal or hard. style: whose way of fighting it uses (one without its own in tuning.js borrows the Viking's).
export function createBrain({ level = 'normal', style = 'viking', seed = 1 } = {}) {
  const skill = levels[level], self = brains[style] ?? brains.viking, luck = createLuck(seed);
  const chance = (part) => luck() < part;
  // Picks a name from { name: share }.
  const pick = (shares) => {
    let left = luck() * Object.values(shares).reduce((sum, share) => sum + share, 0);
    return Object.keys(shares).find((name) => (left -= shares[name]) < 0) ?? Object.keys(shares)[0];
  };
  const restTime = () => Math.round(skill.rest * self.pace * (0.5 + luck()));

  let round = null, seen, number, answered, followed, rest, plan, last, seenBlock;
  function forget(fight) {
    round = fight; seen = []; number = 0; answered = 0; followed = null; last = null; seenBlock = 0;
    rest = restTime();
    plan = { left: 0, buttons: [] };
  }

  // What it does for the next frames: hold these buttons.
  const hold = (left, ...buttons) => { plan = { left, buttons: buttons.filter(Boolean) }; };

  // The enemy as he was `reaction` frames ago. This is all the brain knows about what he is doing.
  function look(enemy) {
    const before = seen.at(-1);
    if (enemy.action === 'attack' && (before?.action !== 'attack' || before.move !== enemy.move || enemy.frame < before.frame)) number++;
    seen.push({ action: enemy.action, move: enemy.move, frame: enemy.frame, low: enemy.low, landed: enemy.landed, combo: enemy.combo, number });
    return seen.length > skill.reaction ? seen.splice(0, seen.length - skill.reaction)[0] : seen[0];
  }

  function read(fight, me = 1) {
    if (round !== fight) forget(fight);
    const mine = fight.fighters[me], enemy = fight.fighters[1 - me];
    const input = {}, press = (buttons) => { for (const button of buttons) input[button] = true; return input; };
    const old = look(enemy);
    const far = Math.hypot(enemy.x - mine.x, enemy.z - mine.z);
    const forward = mine.facing > 0 ? 'right' : 'left', back = mine.facing > 0 ? 'left' : 'right';
    const cornered = Math.abs(mine.x) > tuning.arenaHalf - EDGE || Math.abs(mine.z) > tuning.arenaDeep - EDGE;
    const aside = () => (chance(0.5) ? 'inside' : 'outside');

    // ---- a hit landed: go on with the combo?
    if (mine.action === 'attack') {
      const { next } = MOVES[mine.move];
      if (mine.combo && next && followed !== mine.move) {
        followed = mine.move;
        if (chance(skill.combo)) press([Object.keys(next)[Math.floor(luck() * Object.keys(next).length)]]);
      }
      return input;
    }
    followed = null;
    seenBlock = Math.max(0, Math.min(seenBlock + (['block', 'guard'].includes(old.action) && !old.low ? 1 : -1), 90));
    if (!FREE.includes(mine.action)) { // hurt, landing, rolling...
      if (mine.action === 'hurt' && plan.left <= 0 && chance(skill.guess * self.guard * 0.2)) hold(20, 'block'); // covers up for when he can move again
      return press(plan.buttons.filter((button) => button === 'block'));
    }
    if (enemy.action === 'caught' || enemy.action === 'down') return input;

    const reachOf = (name) => { const { reach, step, start } = MOVES[name]; return reach + tuning.bodyHalf + (step * start) / 60 * 0.8 - ROOM; };
    const moveFor = (attack) => STYLES[mine.style][PRESS[attack].at(-1)][PRESS[attack].length > 1 ? 'crouching' : 'standing'];
    const reaches = (attack) => far <= reachOf(moveFor(attack));
    const hit = (attack) => { last = attack; rest = restTime(); plan.left = 0; return press(PRESS[attack]); };
    const power = energyMove(mine);

    // ---- an attack is coming: defend, once for each attack
    if (old.action === 'attack' && old.number !== answered) {
      const { start, active, total, reach, step, part } = MOVES[old.move];
      const coming = start + active - old.frame - skill.reaction;       // frames until it cannot hit any more
      const danger = far < reach + tuning.bodyHalf + (step * start) / 60 + 0.35;
      if (coming > 0 && danger) {
        answered = old.number;
        if (chance(skill.defend * self.defend)) {
          const way = pick(self.defence), time = coming + 3;
          if (way === 'roll' && !mine.rollRest) { hold(2, 'dodge', cornered || chance(0.6) ? aside() : back); return press(plan.buttons); }
          if (way === 'back' && !cornered && far > reach) hold(time, back);
          else hold(time, 'block', (part === 'leg') !== chance(skill.wrong) && 'crouch');
        }
      } else if (coming <= 0) {
        // ---- he missed, or it was blocked: hit him while he cannot move
        const open = total - old.frame - skill.reaction;                // frames he is still open
        const landed = old.landed && old.combo;
        const choices = ['kick', 'lowPunch', 'punch'].filter((attack) => reaches(attack) && MOVES[moveFor(attack)].start < open);
        if (landed || open < 8) answered = old.number;
        else if (choices.length) {
          answered = old.number;
          if (chance(skill.punish * self.punish)) {
            if (power && MOVES[power].start - MOVES[power].intro < open && chance(skill.special)) { rest = restTime(); return press(['special']); }
            return hit(choices[0]);
          }
        } else if (far < 2) return press([forward]);                    // just out of reach: step in
      }
    }
    if (plan.left > 0) { plan.left--; if (rest > 0) rest--; return press(plan.buttons); }

    // ---- nothing urgent
    if (rest > 0) rest--;
    if (old.action === 'air' && far < 1.6) { hold(12, chance(skill.defend) && 'block'); return press(plan.buttons); }
    if (!mine.boosted && mine.health < tuning.health * self.boostBelow && far > 1.3 && old.action !== 'attack' && chance(0.08)) return press(['boost']);
    if (rest <= 0) {
      if (power && far < 2 && far > 0.9) {
        const save = !power.includes('Full') && chance(self.saves);
        if (!save && chance(skill.special * 0.5)) { rest = restTime(); return press(['special']); }
      }
      const shares = Object.fromEntries(Object.entries(self.attacks).filter(([attack]) => reaches(attack)));
      if (Object.keys(shares).length) {
        if (last in shares) shares[last] *= 0.45;                       // not the same again and again
        if (shares.lowKick) shares.lowKick *= 1 + (seenBlock / 30) * skill.defend * 1.5; // you keep blocking high: kick low
        return hit(pick(shares));
      }
      hold(6, forward);
      return press(plan.buttons);
    }
    // Between two attacks: walk about, or stand near you with a block up.
    if (far < 1.7 && chance(skill.guess * self.guard)) { hold(14 + Math.round(luck() * 18), 'block', chance(0.2) && 'crouch'); return press(plan.buttons); }
    const { forward: closer, around, back: away, wait, roll = 0 } = self.walk, { lively } = skill;
    const shares = { forward: far > self.keep ? closer * Math.min(far, 3) : 0, around, back: cornered ? 0 : away * (far < self.keep - 0.05 ? 3 : 1), wait, roll };
    for (const name of ['around', 'back', 'roll']) { shares.wait += shares[name] * (1 - lively); shares[name] *= lively; } // less lively: stands still instead
    const step = pick(shares);
    if (step === 'roll') { // away from you if he likes to be far, or else around you
      if (!mine.rollRest) hold(2, 'dodge', far < self.keep - 0.5 && !cornered ? back : aside());
      return press(plan.buttons);
    }
    hold(10 + Math.round(luck() * 16), { forward, back, around: aside(), wait: null }[step]);
    return press(plan.buttons);
  }
  return { read };
}
