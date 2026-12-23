// Turns key presses into the { left, right, inside, outside, jump, crouch, punch, kick, special, block, dodge, boost } inputs that the fight rules understand.
// Change the letters here to use other keys. Names are key positions, so they work on any layout.
const KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'inside', KeyS: 'outside', Space: 'jump', KeyC: 'crouch',
  KeyJ: 'punch', KeyK: 'kick', KeyI: 'special', KeyL: 'block', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyU: 'boost',
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'inside', ArrowDown: 'outside',
};

export function createKeyboard() {
  const held = {}, tapped = {};
  addEventListener('keydown', (event) => {
    const input = KEYS[event.code];
    if (!input || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    held[input] = true;
    if (!event.repeat) tapped[input] = true;
  });
  addEventListener('keyup', (event) => { if (KEYS[event.code]) held[KEYS[event.code]] = false; });
  const clear = () => { for (const input of Object.values(KEYS)) held[input] = tapped[input] = false; };
  addEventListener('blur', clear); // otherwise a key stays "held" if you click another window
  clear();
  return {
    held,
    // Read once per frame of the rules. A very quick tap still counts for one frame.
    read() {
      const now = Object.fromEntries(Object.values(KEYS).map((input) => [input, held[input] || tapped[input]]));
      for (const input in tapped) tapped[input] = false;
      return now;
    },
  };
}
