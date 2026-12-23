// Every attack, as plain data. Times are frames (60 = 1 second). Distances are metres.
//   start    frames before the attack can hit
//   active   frames during which it can hit
//   total    frames until you can move again (this is the length of the animation)
//   reach    how far in front of the fighter it hits
//   low/high the part of the body's height it covers (0 = floor, 1.75 = top of the head)
//   damage   used from the next step on, when health bars arrive
//   stun     frames the enemy cannot move after being hit
//   push     how hard the enemy is knocked back (metres per second)
//   step     how fast the attacker slides forward before the hit
//   part     where the enemy feels it: head, body or leg
//   next     which move follows if you press the button again
export const MOVES = {
  jab: { animation: 'Jab', start: 8, active: 4, total: 25, reach: 0.95, low: 1.38, high: 1.55, damage: 5, stun: 19, push: 1.4, step: 0, part: 'head', next: { punch: 'cross' } },
  cross: { animation: 'Cross', start: 11, active: 5, total: 35, reach: 1.02, low: 1.36, high: 1.52, damage: 10, stun: 24, push: 1.6, step: 1.0, part: 'head', next: { punch: 'hook' } },
  hook: { animation: 'Hook, front hand', start: 14, active: 4, total: 42, reach: 0.74, low: 1.4, high: 1.6, damage: 15, stun: 30, push: 3.6, step: 1.7, part: 'head' },
  uppercut: { animation: 'Uppercut, back hand', start: 13, active: 6, total: 46, reach: 0.7, low: 1.05, high: 1.7, damage: 15, stun: 32, push: 2.6, step: 0.8, part: 'head' },
  frontKick: { animation: 'Front kick', start: 15, active: 5, total: 48, reach: 1.13, low: 0.95, high: 1.35, damage: 10, stun: 32, push: 2.0, step: 0, part: 'body', next: { kick: 'roundhouse' } },
  roundhouse: { animation: 'Roundhouse', start: 20, active: 5, total: 60, reach: 1.13, low: 1.28, high: 1.55, damage: 20, stun: 34, push: 4.2, step: 0.8, part: 'head' },
  lowKick: { animation: 'Low kick', start: 19, active: 6, total: 57, reach: 1.17, low: 0.35, high: 0.6, damage: 10, stun: 26, push: 1.6, step: 0, part: 'leg' },
};

// Which move a button starts, standing or crouching.
export const BUTTONS = {
  punch: { standing: 'jab', crouching: 'uppercut' },
  kick: { standing: 'frontKick', crouching: 'lowKick' },
};
