// Presses the buttons for the blue practice fighter. This is for testing only; real enemies come later.
// It uses the same inputs as a player, so it has to follow the same rules.
export const PRACTICE = ['stands still', 'blocks', 'attacks'];

const EVERY = 80;     // frames between two attacks (higher = easier)
const NEAR = 0.95;    // how close it walks before attacking, in metres
const ATTACKS = [['punch'], ['kick'], ['down', 'kick'], ['punch'], ['special']]; // done in this order, again and again

export function createPractice() {
  let mode = 0, wait = EVERY, next = 0;
  return {
    get mode() { return PRACTICE[mode]; },
    change() { mode = (mode + 1) % PRACTICE.length; wait = EVERY; next = 0; },
    // The inputs for this frame. me is 0 or 1: which fighter it controls.
    read(fight, me = 1) {
      const input = { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, block: false };
      if (PRACTICE[mode] === 'blocks') input.block = true; // always standing, so a low kick gets through
      if (PRACTICE[mode] !== 'attacks') return input;
      const gap = fight.fighters[1 - me].x - fight.fighters[me].x;
      wait--;
      if (Math.abs(gap) > NEAR) input[gap > 0 ? 'right' : 'left'] = true;
      else if (wait <= 0) {
        for (const button of ATTACKS[next]) input[button] = true;
        next = (next + 1) % ATTACKS.length;
        wait = EVERY;
      }
      return input;
    },
  };
}
