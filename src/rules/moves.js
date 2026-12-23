// Every attack, as plain data. Times are frames (60 = 1 second). Distances are metres.
//   start    frames before the attack can hit
//   active   frames during which it can hit
//   total    frames until you can move again (this is the length of the animation)
//   reach    how far in front of the fighter it hits
//   wide     how far to each side it hits, for moves that swing round (others use attackWide in tuning.js)
//   low/high the part of the body's height it covers (0 = floor, 1.75 = top of the head)
//   damage   health it takes away; it also fills the energy bar
//   stun     frames the enemy cannot move after being hit
//   push     how hard the enemy is knocked back (metres per second)
//   step     how fast the attacker slides forward before the hit
//   part     where the enemy feels it: head, body or leg
//   next     which move follows if this one HITS and you press the button (this is what makes a combo)
//   cost     energy it uses up (only for energy moves; these do not refill the attacker's bar)
//   heal     health the attacker gets back if it hits and is not blocked
//   intro    frames at the start during which everything else stands still (they are part of start and total)
//   like     for a fighter with an own style: the plain move it takes the place of
//   finish   the move whose scene plays instead if this attack is going to knock the enemy out
//   scene    what follows if it lands and is not blocked: total frames, and the frame (at) and damage of each strike
export const MOVES = {
  jab: { animation: 'Jab', start: 8, active: 4, total: 25, reach: 0.95, low: 1.38, high: 1.55, damage: 5, stun: 19, push: 1.4, step: 0, part: 'head', next: { punch: 'cross' } },
  cross: { animation: 'Cross', start: 11, active: 5, total: 35, reach: 1.02, low: 1.36, high: 1.52, damage: 10, stun: 30, push: 1.6, step: 1.0, part: 'head', next: { punch: 'hook', kick: 'sideKick' } },
  hook: { animation: 'Hook, front hand', start: 14, active: 4, total: 42, reach: 0.74, wide: 0.2, low: 1.4, high: 1.6, damage: 15, stun: 30, push: 3.6, step: 1.7, part: 'head' },
  uppercut: { animation: 'Uppercut, back hand', start: 13, active: 6, total: 46, reach: 0.7, low: 1.05, high: 1.7, damage: 15, stun: 32, push: 2.6, step: 0.8, part: 'head', next: { punch: 'frontUppercut' } },
  frontKick: { animation: 'Front kick', start: 15, active: 5, total: 48, reach: 1.13, low: 0.95, high: 1.35, damage: 10, stun: 32, push: 2.0, step: 0, part: 'body', next: { kick: 'roundhouse', punch: 'backHook' } },
  roundhouse: { animation: 'Roundhouse', start: 20, active: 5, total: 60, reach: 1.13, wide: 0.3, low: 1.28, high: 1.55, damage: 20, stun: 34, push: 4.2, step: 0.8, part: 'head', next: { kick: 'reverseRoundhouse' } },
  lowKick: { animation: 'Low kick', start: 19, active: 6, total: 57, reach: 1.17, wide: 0.2, low: 0.35, high: 0.6, damage: 10, stun: 26, push: 1.6, step: 0, part: 'leg' },

  // These only come out as part of a combo.
  sideKick: { animation: 'Side kick', start: 19, active: 8, total: 57, reach: 1.18, low: 0.95, high: 1.3, damage: 20, stun: 36, push: 5.2, step: 0, part: 'body' },
  backHook: { animation: 'Hook, back hand', start: 14, active: 4, total: 44, reach: 0.75, wide: 0.2, low: 1.4, high: 1.6, damage: 15, stun: 30, push: 3.8, step: 2.4, part: 'head' },
  reverseRoundhouse: { animation: 'Reverse roundhouse', start: 22, active: 6, total: 56, reach: 0.65, low: 0.95, high: 1.25, damage: 20, stun: 34, push: 4.8, step: 3.2, part: 'body' },
  frontUppercut: { animation: 'Uppercut, front hand', start: 12, active: 6, total: 42, reach: 0.59, low: 1.1, high: 1.65, damage: 15, stun: 32, push: 3.4, step: 1.6, part: 'head' },

  // These need energy, and use the fighter's own weapon. The fight stands still while he draws it (intro). The first strike can be
  // dodged or blocked. If it lands, the scene plays: the enemy cannot escape until the last strike throws him away.
  weapon: {
    animation: 'weapon', intro: 34, start: 54, active: 6, total: 104, reach: 1.45, wide: 0.2, low: 1, high: 1.55, damage: 15, stun: 42, push: 5.5, step: 3.2, part: 'body', cost: 50, heal: 20,
    scene: { animation: 'weaponScene', total: 88, hits: [{ at: 22, damage: 10 }, { at: 48, damage: 20 }] },
  },
  weaponFull: {
    animation: 'weaponFull', intro: 60, start: 80, active: 6, total: 134, reach: 1.45, wide: 0.2, low: 1, high: 1.55, damage: 15, stun: 46, push: 6.5, step: 3.2, part: 'body', cost: 100, heal: 40,
    scene: { animation: 'weaponFullScene', total: 172, hits: [{ at: 20, damage: 10 }, { at: 40, damage: 10 }, { at: 62, damage: 15 }, { at: 88, damage: 15 }, { at: 128, damage: 30 }] },
  },
};

// Which move a button starts, standing or crouching.
const BUTTONS = {
  punch: { standing: 'jab', crouching: 'uppercut' },
  kick: { standing: 'frontKick', crouching: 'lowKick' },
};

// ---- fighting styles
// A style has its own version of every punch and kick. Damage, timing and everything else not written here stay the same as in the plain
// move, so no style is stronger. Only where it hits is different, because it has to fit what you see (src/characters/fight-moves.js).
// Every fighter with a style ends a knockout with something giant (src/characters/endings.js and spirits.js), whatever the last hit was.
// After a normal hit: he calls it, and it strikes twice (spirit). The enemy has no health left, so it needs no damage.
// ahead: its own film begins this many frames further on.
const CALL = { animation: 'animalScene', total: 184, ahead: 62, hits: [{ at: 78, damage: 0, spirit: true }, { at: 138, damage: 0, spirit: true }] };
// In a full energy attack that is going to win: the giant thing does the last two strikes. The damage together is the same as without it.
const CALL_IN_ENERGY = { animation: 'weaponFinishScene', total: 246, hits: [{ at: 20, damage: 10 }, { at: 40, damage: 10 }, { at: 62, damage: 15 }, { at: 140, damage: 15, spirit: true }, { at: 200, damage: 30, spirit: true }] };
const OWN = {
  king: {}, samurai: {}, archer: {}, mirror: {}, spartan: {}, // these use the plain punches and kicks
  viking: {
    jab: { animation: 'Hammer fist', reach: 0.97 },
    cross: { animation: 'Overhand', reach: 1.03 },
    hook: { animation: 'Headbutt' },
    sideKick: { animation: 'Stomping kick', reach: 1.2 },
    frontKick: { animation: 'Boot', reach: 1.02, step: 0.4 },
    backHook: { animation: 'Haymaker', reach: 0.87, step: 2 },
    roundhouse: { animation: 'Axe kick', reach: 1.02, step: 1.1 },
    reverseRoundhouse: { animation: 'Two-handed smash', reach: 1.07, step: 2.1 },
    uppercut: { animation: 'Bear scoop', reach: 0.8, step: 0.6 },
    frontUppercut: { animation: 'Backhand swing', reach: 0.83, wide: 0.2, step: 1 },
    lowKick: { animation: 'Shin stomp' },
  },
  jaguar: {
    jab: { animation: 'Claw swipe', reach: 0.96 },
    cross: { animation: 'Raking claw', reach: 1.03 },
    hook: { animation: 'Double claw', reach: 0.94, step: 1.1 },
    sideKick: { animation: 'Leaping kick', reach: 1.19 },
    frontKick: { animation: 'Whip kick', reach: 1.07, wide: 0.2, step: 0.3 },
    backHook: { animation: 'Leaping claw', reach: 0.98, step: 1.7 },
    roundhouse: { animation: 'Whirling heel', reach: 1.04, step: 1 },
    reverseRoundhouse: { animation: 'Falling claws', reach: 1.11, step: 2 },
    uppercut: { animation: 'Rising claw, back hand', reach: 0.79, step: 0.6 },
    frontUppercut: { animation: 'Rising claw, front hand', reach: 0.77, step: 1.1 },
    lowKick: { animation: 'Low spinning kick', reach: 1.18 },
  },
};
// STYLES[style][button] tells which move that button starts. The moves of a style are called viking-jab, jaguar-hook and so on.
export const STYLES = { plain: BUTTONS };
const rename = (list, name) => Object.fromEntries(Object.entries(list).map(([key, move]) => [key, name(move)]));
for (const [style, own] of Object.entries(OWN)) {
  own.weaponFull = { finish: `${style}-weaponFinish` };
  const name = (move) => (own[move] ? `${style}-${move}` : move);
  for (const [move, changes] of Object.entries(own)) {
    MOVES[name(move)] = { ...MOVES[move], ...changes, like: move };
    if (MOVES[move].next) MOVES[name(move)].next = rename(MOVES[move].next, name);
  }
  STYLES[style] = Object.fromEntries(Object.entries(BUTTONS).map(([button, list]) => [button, rename(list, name)]));
}

for (const style of Object.keys(OWN)) {
  MOVES[`${style}-weaponFinish`] = { ...MOVES.weaponFull, scene: CALL_IN_ENERGY, like: 'weaponFull' };
  MOVES[`${style}-finish`] = { ...MOVES.weaponFull, scene: CALL, heal: 0, like: 'weaponFull' };
}
// The move with which a style ends a knockout, or null.
export const finisherOf = (style) => (OWN[style] ? `${style}-finish` : null);

// The version of a move that a style uses.
export const moveOf = (style, move) => (MOVES[`${style}-${move}`] ? `${style}-${move}` : move);

// The plain move that a move looks like when it lands, for choosing how the enemy reacts.
export const plainMove = (name) => MOVES[name]?.like ?? name;

// The energy button does the first of these that you have enough energy for.
export const ENERGY_MOVES = ['weaponFull', 'weapon'];
