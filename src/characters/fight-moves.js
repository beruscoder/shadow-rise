// The punches and kicks of fighters who have their own style. Which button does which, and when each one hits, is in src/rules/moves.js.
// strikes are posed like src/preview/punches.js (lift, tuck, step and turn are explained in weapon-moves.js; nod = tips the head).
// kicks are posed like src/preview/kicks.js, with these extras:
//   drop    how far the body sinks on the standing leg;  rise = metres off the floor;  tuck = how far the standing foot is pulled up
//   turn    turns the whole body
import { KICKS } from '../preview/kicks.js';

const both = (x, y, z) => ({ F: [x, y, z], B: [x, y - 0.01, -z] }); // the two hands do the same
const OUT = { elbowF: [0, 0, 1], elbowB: [0, 0, -1] };
const GUARD_F = { F: [0.2, 0, 0.12], elbowF: [0, -1, 0.35] }, GUARD_B = { B: [0.17, 0.0, -0.1], elbowB: [0, -1, -0.35] };

// ---- the Viking: big, heavy swings with his whole weight behind them
const viking = {
  strikes: [
    { name: 'Hammer fist', keys: [
      [0.07, { ...GUARD_B, F: [0.2, 0.36, 0.16], elbowF: [0.3, -0.1, 1], yaw: -6, twist: 18, lean: 4, px: 0.03, heelF: 8 }],
      [0.14, { ...GUARD_B, F: [0.66, 0.08, 0], elbowF: [0, -0.3, 1], yaw: 14, twist: 44, lean: -10, px: 0.14, drop: 0.03, stepF: 0.08, heelB: 32 }],
      [0.2, { ...GUARD_B, F: [0.62, -0.06, -0.02], elbowF: [0, -0.3, 1], yaw: 16, twist: 46, lean: -13, px: 0.15, drop: 0.05, stepF: 0.08, heelB: 34 }],
      [25 / 60, {}],
    ] },
    { name: 'Overhand', keys: [
      [0.09, { ...GUARD_F, B: [-0.06, 0.2, -0.36], elbowB: [-0.6, 0.2, -1], yaw: 14, twist: 44, lean: 5, px: -0.03, drop: 0.03 }],
      [0.19, { ...GUARD_F, B: [0.66, 0.1, -0.02], elbowB: [0, 0.5, -1], yaw: -50, twist: -26, lean: -15, px: 0.18, drop: 0.05, toeB: -42, heelB: 50, stepF: 0.1 }],
      [0.27, { ...GUARD_F, B: [0.62, 0, 0.12], elbowB: [0, 0.4, -1], yaw: -58, twist: -30, lean: -19, px: 0.2, drop: 0.08, toeB: -48, heelB: 54, stepF: 0.1 }],
      [35 / 60, {}],
    ] },
    { name: 'Headbutt', keys: [
      [0.11, { F: [0.4, -0.12, 0.2], B: [0.4, -0.12, -0.18], ...OUT, yaw: 0, twist: 8, lean: 16, px: -0.05, drop: 0.03, nod: 18 }],
      [0.23, { F: [0.12, -0.34, 0.3], B: [0.1, -0.34, -0.28], elbowF: [-1, 0, 0.6], elbowB: [-1, 0, -0.6], yaw: 0, twist: 4, lean: -13, px: 0.3, drop: 0, stepF: 0.22, heelB: 48, nod: -26 }],
      [0.31, { F: [0.08, -0.36, 0.32], B: [0.06, -0.36, -0.3], elbowF: [-1, 0, 0.6], elbowB: [-1, 0, -0.6], yaw: 0, twist: 4, lean: -17, px: 0.33, drop: 0, stepF: 0.22, heelB: 50, nod: -30 }],
      [42 / 60, {}],
    ] },
    { name: 'Haymaker', keys: [
      [0.12, { ...GUARD_F, B: [-0.16, 0, -0.46], elbowB: [-1, 0, -0.6], yaw: 24, twist: 48, lean: 3, px: -0.05, drop: 0.05 }],
      [0.19, { ...GUARD_F, B: [0.26, 0.06, -0.5], elbowB: [-0.4, 0.2, -1], yaw: -14, twist: 0, lean: -4, px: 0.08, drop: 0.04, toeB: -26, heelB: 34, stepF: 0.08 }],
      [0.24, { ...GUARD_F, B: [0.6, 0.06, -0.12], elbowB: [0, 0.3, -1], yaw: -54, twist: -30, lean: -7, px: 0.18, drop: 0.03, toeB: -52, heelB: 50, stepF: 0.14 }],
      [0.3, { ...GUARD_F, B: [0.5, 0.04, 0.24], elbowB: [0, 0.3, -1], yaw: -70, twist: -36, lean: -8, px: 0.2, drop: 0.04, toeB: -60, heelB: 52, stepF: 0.14 }],
      [0.4, { ...GUARD_F, B: [0.22, -0.04, 0.34], elbowB: [0.4, 0, -1], yaw: -74, twist: -36, lean: -10, px: 0.2, drop: 0.07, toeB: -62, heelB: 54, stepF: 0.14 }],
      [44 / 60, {}],
    ] },
    { name: 'Two-handed smash', keys: [
      [0.14, { ...both(0.1, 0.1, 0.07), ...OUT, yaw: 0, twist: 4, lean: 2, px: 0.02, drop: 0.12 }],
      [0.26, { ...both(-0.02, 0.4, 0.05), elbowF: [0.5, 0.2, 1], elbowB: [0.5, 0.2, -1], yaw: 0, twist: 4, lean: 16, px: 0.08, lift: 0.12, tuck: 0.08 }],
      [0.37, { ...both(0.5, -0.16, 0.04), ...OUT, yaw: 0, twist: 4, lean: -20, px: 0.26, drop: 0.12, stepF: 0.22, heelB: 46 }],
      [0.46, { ...both(0.48, -0.26, 0.04), ...OUT, yaw: 0, twist: 4, lean: -24, px: 0.28, drop: 0.16, stepF: 0.22, heelB: 50 }],
      [0.58, { ...both(0.4, -0.44, 0.05), ...OUT, yaw: 0, twist: 6, lean: -30, px: 0.27, drop: 0.24, stepF: 0.22, heelB: 54 }],
      [56 / 60, {}],
    ] },
    { name: 'Bear scoop', keys: [
      [0.12, { F: [0.14, -0.54, 0.26], B: [0.1, -0.55, -0.26], elbowF: [-1, 0, 0.5], elbowB: [-1, 0, -0.5], yaw: 0, twist: 6, lean: -28, px: 0.06, drop: 0.24 }],
      [0.22, { ...both(0.46, -0.16, 0.1), elbowF: [0, -1, 0.5], elbowB: [0, -1, -0.5], yaw: 0, twist: 6, lean: -10, px: 0.15, drop: 0.08, stepF: 0.12, heelB: 24 }],
      [0.31, { ...both(0.44, 0.14, 0.07), elbowF: [0, -1, 0.5], elbowB: [0, -1, -0.5], yaw: 0, twist: 6, lean: 5, px: 0.17, stepF: 0.12, heelF: 12, heelB: 40 }],
      [0.4, { ...both(0.3, 0.32, 0.12), elbowF: [0.3, -1, 0.7], elbowB: [0.3, -1, -0.7], yaw: 0, twist: 8, lean: 12, px: 0.15, stepF: 0.12, heelF: 16, heelB: 40 }],
      [46 / 60, {}],
    ] },
    { name: 'Backhand swing', keys: [
      [0.1, { ...GUARD_B, F: [0.1, -0.04, -0.28], elbowF: [0.4, 0.1, 1], yaw: 30, twist: 52, lean: -5, px: 0.03, drop: 0.05, heelB: 30 }],
      [0.2, { ...GUARD_B, F: [0.6, 0.04, 0.02], elbowF: [0, 0, 1], yaw: 6, twist: 26, lean: -3, px: 0.12, drop: 0.02, stepF: 0.1, heelB: 20 }],
      [0.29, { ...GUARD_B, F: [0.46, 0.08, 0.36], elbowF: [-0.4, 0, 1], yaw: -16, twist: 4, lean: 0, px: 0.12, stepF: 0.1 }],
      [42 / 60, {}],
    ] },
  ],
  kicks: [
    { name: 'Boot', leg: 'F', keys: [
      [0.14, { yaw: 14, lean: 6, px: -0.05, az: 0, el: -22, r: 0.56, knee: [0.6, 1, 0], ankle: 5, air: 1, armF: 10, foreF: 70, armB: 30, foreB: 100 }],
      [0.25, { yaw: 24, lean: 18, px: 0.1, az: 0, el: 12, r: 0.985, knee: [0.2, 1, 0], ankle: 18, air: 1, armF: -20, foreF: 50, armB: 36, foreB: 90 }],
      [0.34, { yaw: 25, lean: 19, px: 0.12, az: 0, el: 12, r: 0.985, knee: [0.2, 1, 0], ankle: 18, air: 1, armF: -20, foreF: 50, armB: 36, foreB: 90 }],
      [0.5, { yaw: 14, lean: 4, px: 0.05, az: 0, el: -34, r: 0.7, knee: [0.6, 1, 0], air: 1 }],
      [48 / 60, {}],
    ] },
    { name: 'Axe kick', leg: 'B', keys: [
      [0.12, { yaw: -6, lean: 6, px: 0.12, el: -150, r: 0.92, knee: [0.6, 0.8, 0], air: 1, armF: 40, foreF: 60, armB: -20, foreB: 40 }],
      [0.25, { yaw: -18, lean: 20, px: 0.2, toe: -16, el: -238, r: 0.97, knee: [0, 1, 0], ankle: 14, air: 1, armF: 70, foreF: 30, armB: -40, foreB: 30 }],
      [0.335, { yaw: -20, lean: 18, px: 0.24, toe: -16, el: -218, r: 0.985, knee: [0, 1, 0], ankle: 14, air: 1, armF: 50, foreF: 50, armB: -30, foreB: 40 }],
      [0.42, { yaw: -20, lean: 12, px: 0.24, toe: -16, el: -203, r: 0.985, knee: [0, 1, 0], ankle: 10, air: 1, armF: 40, foreF: 70, armB: -10, foreB: 60 }],
      [0.58, { yaw: -12, lean: 2, px: 0.2, toe: -10, el: -140, r: 0.9, knee: [0.6, 0.8, 0], air: 1 }],
      [1, {}],
    ] },
    { name: 'Stomping kick', leg: 'B', keys: [
      [0.19, { yaw: -14, lean: 10, px: 0.08, el: -196, r: 0.46, knee: [0.4, 1, 0], ankle: 20, air: 1, armF: 50, foreF: 80, armB: 40, foreB: 90 }],
      [0.315, { yaw: -32, lean: 24, px: 0.3, toe: -26, el: -190, r: 0.99, knee: [0.1, 1, 0.2], ankle: 24, air: 1, armF: -10, foreF: 40, armB: -30, foreB: 40 }],
      [0.45, { yaw: -34, lean: 25, px: 0.32, toe: -26, el: -190, r: 0.99, knee: [0.1, 1, 0.2], ankle: 24, air: 1, armF: -10, foreF: 40, armB: -30, foreB: 40 }],
      [0.64, { yaw: -14, lean: 4, px: 0.2, el: -140, r: 0.7, knee: [0.6, 1, 0], air: 1 }],
      [57 / 60, {}],
    ] },
    { name: 'Shin stomp', leg: 'B', keys: [
      [0.19, { yaw: -12, lean: 4, px: 0.08, el: -184, r: 0.5, knee: [0.4, 1, 0], ankle: 20, air: 1, armF: 60, foreF: 80, armB: 46, foreB: 90 }],
      [0.315, { yaw: -34, lean: 14, px: 0.34, drop: 0.04, toe: -26, el: -152, r: 0.985, knee: [0.3, 0.8, 0.3], ankle: 30, air: 1, armF: 20, foreF: 60, armB: -20, foreB: 50 }],
      [0.42, { yaw: -35, lean: 14, px: 0.35, drop: 0.05, toe: -26, el: -151, r: 0.985, knee: [0.3, 0.8, 0.3], ankle: 30, air: 1, armF: 20, foreF: 60, armB: -20, foreB: 50 }],
      [0.62, { yaw: -12, lean: 2, px: 0.18, el: -128, r: 0.76, knee: [1, 0.6, 0], air: 1 }],
      [57 / 60, {}],
    ] },
  ],
};

// ---- the jaguar warrior: low to the ground, claws, leaps and spins
const jaguar = {
  strikes: [
    { name: 'Claw swipe', keys: [
      [0.06, { ...GUARD_B, F: [0.16, 0.3, 0.32], elbowF: [-0.2, -0.3, 1], yaw: -14, twist: 10, lean: -8, px: 0.04, drop: 0.1 }],
      [0.135, { ...GUARD_B, F: [0.64, 0.18, 0.06], elbowF: [0, 0, 1], yaw: 16, twist: 40, lean: -14, px: 0.14, drop: 0.09, stepF: 0.12, heelB: 34 }],
      [0.185, { ...GUARD_B, F: [0.6, 0.08, -0.14], elbowF: [0, 0.2, 1], yaw: 26, twist: 46, lean: -17, px: 0.15, drop: 0.1, stepF: 0.12, heelB: 38 }],
      [0.25, { ...GUARD_B, F: [0.34, -0.16, -0.26], elbowF: [0.2, 0.2, 1], yaw: 28, twist: 46, lean: -18, px: 0.13, drop: 0.12, stepF: 0.1, heelB: 36 }],
      [25 / 60, {}],
    ] },
    { name: 'Raking claw', keys: [
      [0.09, { ...GUARD_F, B: [-0.02, 0.32, -0.34], elbowB: [-0.3, 0.1, -1], yaw: 16, twist: 42, lean: -4, px: 0, drop: 0.12 }],
      [0.19, { ...GUARD_F, B: [0.62, 0.2, -0.06], elbowB: [0, 0.2, -1], yaw: -44, twist: -24, lean: -17, px: 0.2, drop: 0.1, stepF: 0.14, toeB: -40, heelB: 50 }],
      [0.265, { ...GUARD_F, B: [0.58, 0.08, 0.14], elbowB: [0, 0.2, -1], yaw: -56, twist: -28, lean: -20, px: 0.22, drop: 0.12, stepF: 0.14, toeB: -46, heelB: 54 }],
      [0.35, { ...GUARD_F, B: [0.3, -0.24, 0.28], elbowB: [0.3, 0, -1], yaw: -58, twist: -28, lean: -22, px: 0.2, drop: 0.16, stepF: 0.14, toeB: -46, heelB: 54 }],
      [35 / 60, {}],
    ] },
    { name: 'Double claw', keys: [
      [0.13, { ...both(0.06, 0.24, 0.52), ...OUT, yaw: 0, twist: 4, lean: 6, px: 0, drop: 0.15 }],
      [0.235, { F: [0.54, 0.16, 0.08], B: [0.54, 0.1, -0.08], ...OUT, yaw: 0, twist: 4, lean: -15, px: 0.2, drop: 0.07, stepF: 0.2, heelB: 44 }],
      [0.3, { F: [0.48, 0.1, -0.14], B: [0.48, 0.02, 0.14], ...OUT, yaw: 0, twist: 4, lean: -18, px: 0.22, drop: 0.09, stepF: 0.2, heelB: 48 }],
      [0.4, { F: [0.26, -0.18, -0.24], B: [0.24, -0.26, 0.24], ...OUT, yaw: 0, twist: 6, lean: -22, px: 0.2, drop: 0.15, stepF: 0.2, heelB: 48 }],
      [42 / 60, {}],
    ] },
    { name: 'Leaping claw', keys: [
      [0.11, { ...GUARD_F, B: [-0.04, 0.2, -0.36], elbowB: [-0.4, 0, -1], yaw: 14, twist: 40, lean: -18, px: 0.02, drop: 0.2 }],
      [0.235, { ...GUARD_F, B: [0.6, -0.04, -0.06], elbowB: [0, 0.2, -1], yaw: -44, twist: -24, lean: -13, px: 0.2, lift: 0.2, tuck: 0.12, toeB: -40, heelB: 60, heelF: 30 }],
      [0.3, { ...GUARD_F, B: [0.54, -0.1, 0.16], elbowB: [0, 0.2, -1], yaw: -56, twist: -28, lean: -17, px: 0.24, lift: 0.14, tuck: 0.06, toeB: -46, heelB: 56, heelF: 14 }],
      [0.43, { ...GUARD_F, B: [0.26, -0.32, 0.26], elbowB: [0.3, 0, -1], yaw: -50, twist: -24, lean: -24, px: 0.24, drop: 0.2, stepF: 0.14, toeB: -44, heelB: 54 }],
      [44 / 60, {}],
    ] },
    { name: 'Falling claws', keys: [
      [0.13, { ...both(0.06, -0.3, 0.3), elbowF: [-1, 0, 0.6], elbowB: [-1, 0, -0.6], yaw: 0, twist: 6, lean: -24, px: 0.02, drop: 0.26 }],
      [0.26, { ...both(0.08, 0.36, 0.3), elbowF: [0.3, 0, 1], elbowB: [0.3, 0, -1], yaw: 0, twist: 4, lean: 8, px: 0.14, lift: 0.36, tuck: 0.22, heelF: 30, heelB: 50 }],
      [0.37, { ...both(0.5, -0.24, 0.1), ...OUT, yaw: 0, twist: 4, lean: -18, px: 0.26, lift: 0.14, tuck: 0.08, stepF: 0.12, heelB: 50 }],
      [0.46, { ...both(0.48, -0.22, 0.06), ...OUT, yaw: 0, twist: 4, lean: -26, px: 0.3, drop: 0.1, stepF: 0.22, heelB: 50 }],
      [0.58, { ...both(0.36, -0.42, 0.14), ...OUT, yaw: 0, twist: 8, lean: -34, px: 0.27, drop: 0.28, stepF: 0.22, heelB: 54 }],
      [56 / 60, {}],
    ] },
    { name: 'Rising claw, back hand', keys: [
      [0.13, { ...GUARD_F, B: [0.08, -0.58, -0.32], elbowB: [-1, 0, -0.5], yaw: 10, twist: 18, lean: -30, px: 0.04, drop: 0.3 }],
      [0.22, { ...GUARD_F, B: [0.48, -0.14, -0.16], elbowB: [0, -0.5, -1], yaw: -28, twist: -12, lean: -10, px: 0.14, drop: 0.08, stepF: 0.1, toeB: -26, heelB: 40 }],
      [0.31, { ...GUARD_F, B: [0.48, 0.14, 0.02], elbowB: [0.2, -0.3, -1], yaw: -50, twist: -24, lean: 2, px: 0.18, lift: 0.05, tuck: 0.02, stepF: 0.1, toeB: -44, heelB: 56, heelF: 20 }],
      [0.4, { ...GUARD_F, B: [0.26, 0.34, 0.2], elbowB: [0.5, 0, -1], yaw: -58, twist: -26, lean: 8, px: 0.18, lift: 0.03, stepF: 0.1, toeB: -48, heelB: 56, heelF: 14 }],
      [46 / 60, {}],
    ] },
    { name: 'Rising claw, front hand', keys: [
      [0.1, { ...GUARD_B, F: [0.12, -0.5, 0.34], elbowF: [-1, 0, 0.5], yaw: -20, twist: 4, lean: -24, px: 0.05, drop: 0.24 }],
      [0.2, { ...GUARD_B, F: [0.5, -0.08, 0.12], elbowF: [0, -0.4, 1], yaw: 16, twist: 26, lean: -8, px: 0.12, drop: 0.05, stepF: 0.08, heelB: 36 }],
      [0.29, { ...GUARD_B, F: [0.46, 0.18, -0.06], elbowF: [0.2, -0.3, 1], yaw: 34, twist: 34, lean: 2, px: 0.13, lift: 0.03, stepF: 0.08, toeF: 20, heelF: 20, heelB: 46 }],
      [0.37, { ...GUARD_B, F: [0.24, 0.32, -0.2], elbowF: [0.5, 0, 1], yaw: 38, twist: 36, lean: 6, px: 0.12, stepF: 0.08, toeF: 24, heelF: 16, heelB: 44 }],
      [42 / 60, {}],
    ] },
  ],
  kicks: [
    { name: 'Whip kick', leg: 'F', keys: [
      [0.13, { yaw: 40, lean: 12, px: 0, drop: 0.08, toe: 40, az: 55, el: -18, r: 0.6, knee: [1, 0.4, -0.3], ankle: -20, air: 1, armF: -10, foreF: 60, armB: 40, foreB: 90 }],
      [0.25, { yaw: 92, lean: 32, px: 0.12, drop: 0.05, toe: 100, az: 4, el: 18, r: 0.985, knee: [0, 0.3, -1], ankle: -40, air: 1, armF: -30, foreF: 40, armB: 46, foreB: 90, face: -10 }],
      [0.335, { yaw: 100, lean: 32, px: 0.13, drop: 0.05, toe: 104, az: -14, el: 15, r: 0.98, knee: [0, 0.3, -1], ankle: -40, air: 1, armF: -30, foreF: 40, armB: 46, foreB: 90, face: -10 }],
      [0.5, { yaw: 48, lean: 10, px: 0.04, drop: 0.1, toe: 50, az: 30, el: -34, r: 0.62, knee: [1, 0.4, -0.3], air: 1 }],
      [48 / 60, {}],
    ] },
    // the spinning hook kick, done quicker
    { ...KICKS.find((k) => k.name === 'Spinning hook kick'), name: 'Whirling heel', keys: KICKS.find((k) => k.name === 'Spinning hook kick').keys.map(([, pose], i) => [[0.1, 0.2, 0.28, 0.345, 0.42, 0.62, 1][i], pose]) },
    { name: 'Leaping kick', leg: 'B', keys: [
      [0.12, { yaw: -6, lean: -8, px: 0.06, drop: 0.16, el: -120, r: 0.84, air: 1, armF: -10, foreF: 50, armB: -30, foreB: 50 }],
      [0.21, { yaw: -14, lean: 2, px: 0.14, rise: 0.22, tuck: 0.12, el: -176, r: 0.5, knee: [0.5, 1, 0], air: 1, armF: 60, foreF: 60, armB: 30, foreB: 70 }],
      [0.315, { yaw: -26, lean: 14, px: 0.24, rise: 0.32, tuck: 0.26, el: -180, r: 0.99, knee: [0.1, 1, 0.1], ankle: 12, air: 1, armF: 76, foreF: 30, armB: -40, foreB: 30 }],
      [0.45, { yaw: -26, lean: 12, px: 0.28, rise: 0.22, tuck: 0.16, el: -178, r: 0.985, knee: [0.1, 1, 0.1], ankle: 12, air: 1, armF: 70, foreF: 40, armB: -36, foreB: 40 }],
      [0.6, { yaw: -12, lean: -6, px: 0.22, drop: 0.14, el: -132, r: 0.8, knee: [0.7, 0.8, 0], air: 1 }],
      [57 / 60, {}],
    ] },
    { name: 'Low spinning kick', leg: 'B', end: { turn: -360 }, keys: [
      [0.11, { yaw: -40, lean: -6, px: 0.06, drop: 0.22, toe: -30, turn: -40, az: -110, el: -40, r: 0.8, knee: [1, 0.2, 0.2], air: 1, armF: 60, foreF: 40, armB: 40, foreB: 40 }],
      [0.21, { yaw: -90, lean: 12, px: 0.12, drop: 0.36, toe: -70, turn: -180, az: -24, el: -12, r: 0.94, knee: [0.2, 0.3, 1], ankle: -25, air: 1, armF: 80, foreF: 20, armB: 20, foreB: 40 }],
      [0.32, { yaw: -98, lean: 16, px: 0.2, drop: 0.38, toe: -80, turn: -338, az: -4, el: -4, r: 0.985, knee: [0, 0.2, 1], ankle: -35, air: 1, armF: 80, foreF: 20, armB: 10, foreB: 40 }],
      [0.42, { yaw: -100, lean: 16, px: 0.2, drop: 0.36, toe: -80, turn: -374, az: 4, el: -5, r: 0.98, knee: [0, 0.2, 1], ankle: -35, air: 1, armF: 76, foreF: 30, armB: 10, foreB: 40 }],
      [0.64, { yaw: -50, lean: 0, px: 0.12, drop: 0.18, toe: -44, turn: -366, az: -80, el: -40, r: 0.8, knee: [1, 0.1, 0.3], air: 1 }],
      [57 / 60, {}],
    ] },
  ],
};

export const FIGHT_MOVES = { viking, jaguar };
