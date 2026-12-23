// Every attack, as plain data. Times are frames (60 = 1 second). Distances are metres.
//   start    frames before the attack can hit
//   active   frames during which it can hit
//   total    frames until you can move again (this is the length of the animation)
//   reach    how far in front of the fighter it hits
//   low/high the part of the body's height it covers (0 = floor, 1.75 = top of the head)
//   damage   health it takes away; it also fills the energy bar
//   stun     frames the enemy cannot move after being hit
//   push     how hard the enemy is knocked back (metres per second)
//   step     how fast the attacker slides forward before the hit
//   part     where the enemy feels it: head, body or leg
//   next     which move follows if this one HITS and you press the button (this is what makes a combo)
//   cost     energy it uses up (only for energy moves; these do not refill the attacker's bar)
//   heal     health the attacker gets back if it hits and is not blocked
export const MOVES = {
  jab: { animation: 'Jab', start: 8, active: 4, total: 25, reach: 0.95, low: 1.38, high: 1.55, damage: 5, stun: 19, push: 1.4, step: 0, part: 'head', next: { punch: 'cross' } },
  cross: { animation: 'Cross', start: 11, active: 5, total: 35, reach: 1.02, low: 1.36, high: 1.52, damage: 10, stun: 30, push: 1.6, step: 1.0, part: 'head', next: { punch: 'hook', kick: 'sideKick' } },
  hook: { animation: 'Hook, front hand', start: 14, active: 4, total: 42, reach: 0.74, low: 1.4, high: 1.6, damage: 15, stun: 30, push: 3.6, step: 1.7, part: 'head' },
  uppercut: { animation: 'Uppercut, back hand', start: 13, active: 6, total: 46, reach: 0.7, low: 1.05, high: 1.7, damage: 15, stun: 32, push: 2.6, step: 0.8, part: 'head', next: { punch: 'frontUppercut' } },
  frontKick: { animation: 'Front kick', start: 15, active: 5, total: 48, reach: 1.13, low: 0.95, high: 1.35, damage: 10, stun: 32, push: 2.0, step: 0, part: 'body', next: { kick: 'roundhouse', punch: 'backHook' } },
  roundhouse: { animation: 'Roundhouse', start: 20, active: 5, total: 60, reach: 1.13, low: 1.28, high: 1.55, damage: 20, stun: 34, push: 4.2, step: 0.8, part: 'head', next: { kick: 'reverseRoundhouse' } },
  lowKick: { animation: 'Low kick', start: 19, active: 6, total: 57, reach: 1.17, low: 0.35, high: 0.6, damage: 10, stun: 26, push: 1.6, step: 0, part: 'leg' },

  // These only come out as part of a combo.
  sideKick: { animation: 'Side kick', start: 19, active: 8, total: 57, reach: 1.18, low: 0.95, high: 1.3, damage: 20, stun: 36, push: 5.2, step: 0, part: 'body' },
  backHook: { animation: 'Hook, back hand', start: 14, active: 4, total: 44, reach: 0.75, low: 1.4, high: 1.6, damage: 15, stun: 30, push: 3.8, step: 2.4, part: 'head' },
  reverseRoundhouse: { animation: 'Reverse roundhouse', start: 22, active: 6, total: 56, reach: 0.65, low: 0.95, high: 1.25, damage: 20, stun: 34, push: 4.8, step: 3.2, part: 'body' },
  frontUppercut: { animation: 'Uppercut, front hand', start: 12, active: 6, total: 42, reach: 0.59, low: 1.1, high: 1.65, damage: 15, stun: 32, push: 3.4, step: 1.6, part: 'head' },

  // These need energy.
  questionKick: { animation: 'Question mark kick', start: 25, active: 5, total: 64, reach: 1.02, low: 1.38, high: 1.6, damage: 25, stun: 38, push: 4.6, step: 0.4, part: 'head', cost: 50, heal: 15 },
  spinningHook: { animation: 'Spinning hook kick', start: 33, active: 5, total: 72, reach: 1.04, low: 1.38, high: 1.6, damage: 40, stun: 44, push: 6.5, step: 0.4, part: 'head', cost: 100, heal: 30 },
};

// Which move a button starts, standing or crouching.
export const BUTTONS = {
  punch: { standing: 'jab', crouching: 'uppercut' },
  kick: { standing: 'frontKick', crouching: 'lowKick' },
};

// The energy button does the first of these that you have enough energy for.
export const ENERGY_MOVES = ['spinningHook', 'questionKick'];
