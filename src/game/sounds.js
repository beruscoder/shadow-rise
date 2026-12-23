// Plays the sounds. Which sound belongs to what is in hear.js, and how each one is made is in sound-recipes.js.
import { RATE } from './sound-recipes.js';

const VOLUME = 0.8;   // everything together (0 = silent, 1 = loudest)
const WIND = 0.5;     // the wind and the fire in the background (0 = off)
const CHANGE = 0.06;  // how much higher or lower a sound may be each time, so it never sounds exactly the same
const SIDES = 0.7;    // how far to the left and right you hear things (0 = always in the middle)
// How loud each sound is next to the others.
const LOUD = {
  step: 0.16, jump: 0.14, land: 0.35, roll: 0.3,
  punchAir: 0.2, kickAir: 0.28, weaponAir: 0.45,
  hitLight: 0.42, hitMiddle: 0.58, hitHeavy: 0.8, blocked: 0.5,
  fall: 0.6, stomp: 0.75,
  draw: 0.4, charge: 0.45, chargeFull: 0.5, slash: 0.75, heavy: 0.8, bow: 0.7,
  boost: 0.6, heal: 0.22, knockout: 1,
  round: 0.4, fight: 0.6, win: 0.7, lose: 0.6, tick: 0.25,
  elephant: 0.75, tiger: 0.85, ice: 0.6, mirrors: 0.6, lightning: 0.9, moons: 0.5, arrows: 0.5,
};
const KEY = 'shadow-rise-sound'; // where the browser remembers whether the sound is on

export function createSounds() {
  const made = {}, turn = {}, lastTime = {};
  let on = localStorage.getItem(KEY) !== 'off', paused = true;
  if (!globalThis.AudioContext) return { get on() { return false; }, toggle() {}, pause() {}, play() {} };
  const context = new AudioContext(), master = context.createGain(), guard = context.createDynamicsCompressor(); // the guard keeps many sounds at once from crackling
  guard.threshold.value = -10; guard.ratio.value = 8; guard.attack.value = 0.002; guard.release.value = 0.12;
  // And a soft ceiling: very loud moments are rounded off just below what a loudspeaker can take.
  const curve = Float32Array.from({ length: 2049 }, (_, i) => (Math.tanh(1.5 * (i / 1024 - 1)) / Math.tanh(1.5)) * 0.95);
  const ceiling = new WaveShaperNode(context, { curve });
  master.connect(guard).connect(new GainNode(context, { gain: 0.6 })).connect(ceiling).connect(context.destination);
  master.gain.value = 0;

  function startWind(buffer) {
    const wind = new AudioBufferSourceNode(context, { buffer, loop: true });
    wind.connect(new GainNode(context, { gain: WIND })).connect(master);
    wind.start();
  }
  const maker = new Worker(new URL('./sound-maker.js', import.meta.url), { type: 'module' });
  maker.onmessage = ({ data: { name, list } }) => {
    const buffer = context.createBuffer(1, list.length, RATE);
    buffer.copyToChannel(list, 0);
    if (name !== 'wind') { (made[name] ??= []).push(buffer); return; }
    startWind(buffer);
    maker.terminate(); // the wind is the last one
  };

  const setVolume = () => master.gain.setTargetAtTime(on && !paused ? VOLUME : 0, context.currentTime, 0.04);
  // A browser allows sound only after you click or press a key.
  const wake = () => { if (context.state === 'suspended') context.resume(); };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);

  return {
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem(KEY, on ? 'on' : 'off'); setVolume(); },
    pause(now) { if (now !== paused) { paused = now; setVolume(); } },
    // side: from -1 (left) to 1 (right).
    play({ name, loud = 1, side = 0 }) {
      const buffers = made[name], now = context.currentTime;
      if (!buffers || !on || paused || context.state !== 'running' || now - (lastTime[name] ?? -1) < 0.03) return;
      lastTime[name] = now;
      turn[name] = ((turn[name] ?? -1) + 1) % buffers.length;
      const source = new AudioBufferSourceNode(context, { buffer: buffers[turn[name]], playbackRate: 1 + (Math.random() * 2 - 1) * CHANGE });
      source.connect(new GainNode(context, { gain: LOUD[name] * loud })).connect(new StereoPannerNode(context, { pan: Math.max(-1, Math.min(side, 1)) * SIDES })).connect(master);
      source.start();
    },
    // For tests in the browser.
    get state() { return { context, master, made, out: ceiling }; },
  };
}
export { LOUD };
