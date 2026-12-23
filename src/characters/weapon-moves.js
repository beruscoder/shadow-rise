// The weapon strikes of the energy moves. Keys are like those in src/preview/punches.js, with these extras:
//   D, E     right hand: where the weapon points, and where its edge faces.  D2, E2 = the same for the left hand
//   both     the left hand holds the same weapon, this many metres further down
//   turn     turns the whole body;  lift = metres off the floor;  tuck = how far the feet are pulled up;  stepF/B = foot forward
//   pull     how far a bow is drawn (0 to 1)
// When each strike lands is decided by the rules (moves.js). Here we only choose what it looks like.
import { MOVES, finisherOf, moveOf } from '../rules/moves.js';

const mirror = ([x, y, z]) => [x, y, -z];
const FREE_HAND = { B: [0.16, -0.16, -0.24], elbowB: [-0.4, -0.8, -0.5] };
const WIDE = [-0.2, -0.6, 1]; // elbow out to the side

// Every strike: before = drawn back, hit = the moment it lands, after = following through.
const STRIKES = {
  slash: { // from high on the right to low on the left
    before: { F: [0.02, 0.16, 0.28], elbowF: WIDE, D: [-0.6, 0.75, 0.28], E: [0.75, 0.6, 0], yaw: -26, twist: -6, lean: 4, px: 0.02, heelF: 10 },
    hit: { F: [0.52, -0.06, 0.02], D: [0.96, 0.05, -0.2], E: [0.05, -0.9, -0.4], yaw: 24, twist: 40, lean: -10, px: 0.24, drop: 0.07, stepF: 0.16, heelB: 40, toeF: 8 },
    after: { F: [0.2, -0.42, -0.24], D: [0.3, -0.45, -0.84], E: [-0.5, -0.6, 0.2], yaw: 38, twist: 48, lean: -16, px: 0.25, drop: 0.11, stepF: 0.16, heelB: 46, toeF: 12 },
  },
  back: { // from the left to the right, level
    before: { F: [0.16, -0.06, -0.3], elbowF: [0, 0.2, 1], D: [-0.3, 0.2, -0.93], E: [0.9, 0, -0.3], yaw: 40, twist: 50, lean: -6, px: 0.14, drop: 0.06, stepF: 0.16, heelB: 40 },
    hit: { F: [0.55, -0.06, 0], elbowF: [0, 0, 1], D: [0.99, 0.05, 0], E: [0, 0, 1], yaw: 4, twist: 24, lean: -8, px: 0.23, drop: 0.06, stepF: 0.18, heelB: 26 },
    after: { F: [0.16, 0.0, 0.5], elbowF: WIDE, D: [-0.1, 0.2, 0.97], E: [-0.9, 0.1, 0], yaw: -30, twist: -10, lean: -2, px: 0.2, drop: 0.05, stepF: 0.18 },
  },
  rise: { // up from the floor: this one lifts him
    before: { F: [0.0, -0.45, 0.3], elbowF: [-1, 0.2, 0.6], D: [-0.45, -0.4, 0.78], E: [0.6, -0.7, 0], yaw: -24, twist: 0, lean: -20, tilt: 8, px: 0.12, drop: 0.2, stepF: 0.18 },
    hit: { F: [0.52, -0.14, 0.08], D: [0.95, 0.25, 0], E: [-0.25, 0.95, 0], yaw: 22, twist: 34, lean: -4, px: 0.24, drop: 0.05, stepF: 0.18, heelB: 36 },
    after: { F: [0.24, 0.36, 0.02], elbowF: [0.6, -0.4, 0.8], D: [-0.05, 0.98, -0.15], E: [-0.95, -0.1, 0], yaw: 34, twist: 40, lean: 10, px: 0.22, lift: 0.06, stepF: 0.18, heelF: 24, heelB: 46 },
  },
  spin: { // a full turn with the arm out
    before: { F: [0.12, -0.04, 0.5], elbowF: WIDE, D: [-0.1, 0.05, 1], E: [0.95, 0, 0.1], yaw: -16, twist: -4, lean: -4, px: 0.16, drop: 0.12, turn: -30 },
    middle: { F: [0.16, -0.06, 0.52], elbowF: WIDE, D: [0.15, 0, 0.99], E: [0.95, 0, -0.1], yaw: 0, twist: 4, lean: -6, px: 0.18, drop: 0.1, lift: 0.05, tuck: 0.05, turn: 190 },
    hit: { F: [0.52, -0.06, 0.06], elbowF: WIDE, D: [0.98, 0, 0.1], E: [0.1, 0, -0.98], yaw: 18, twist: 32, lean: -8, px: 0.24, drop: 0.08, stepF: 0.16, turn: 352 },
    after: { F: [0.2, -0.14, -0.3], elbowF: [0, 0.2, 1], D: [0.1, -0.1, -0.98], E: [-0.95, 0, -0.1], yaw: 42, twist: 50, lean: -10, px: 0.24, drop: 0.12, stepF: 0.16, turn: 360, heelB: 44 },
  },
  chop: { // jumps, and brings it down with both hands
    crouch: { F: [0.12, -0.3, 0.12], D: [0.1, 0.9, 0.3], E: [0.9, 0, 0], yaw: 0, twist: 16, lean: -18, px: 0.06, drop: 0.24 },
    before: { F: [-0.02, 0.36, 0.1], elbowF: [0.5, 0.4, 0.9], D: [-0.72, 0.66, 0], E: [0.66, 0.72, 0], both: 0.12, yaw: -8, twist: 8, lean: 14, px: 0.14, lift: 0.44, tuck: 0.2 },
    hit: { F: [0.5, -0.1, 0.04], D: [0.95, -0.2, 0], E: [-0.2, -0.95, 0], both: 0.12, yaw: 6, twist: 22, lean: -22, px: 0.3, drop: 0.14, stepF: 0.24, heelB: 40 },
    after: { F: [0.36, -0.5, 0.05], D: [0.82, -0.5, 0], E: [-0.5, -0.82, 0], both: 0.12, yaw: 10, twist: 26, lean: -30, px: 0.3, drop: 0.27, stepF: 0.26, heelB: 56 },
  },
  thrust: { // straight forward with the point
    before: { F: [0.02, -0.14, 0.26], elbowF: [-1, -0.2, 0.5], D: [0.99, 0.08, -0.1], E: [0, -1, 0], yaw: -30, twist: -8, lean: -2, px: -0.02, drop: 0.08 },
    hit: { F: [0.6, -0.04, 0.02], D: [1, 0, 0], E: [0, -1, 0], yaw: 26, twist: 44, lean: -14, px: 0.3, drop: 0.12, stepF: 0.26, heelB: 46 },
    after: { F: [0.54, -0.05, 0.03], D: [0.99, 0.1, 0], E: [0, -1, 0], yaw: 24, twist: 42, lean: -12, px: 0.29, drop: 0.12, stepF: 0.26, heelB: 46 },
  },
  plunge: { // jumps, and stabs downward
    crouch: { F: [0.12, -0.3, 0.12], D: [0.6, 0.7, 0.2], E: [0.7, -0.6, 0], yaw: 0, twist: 16, lean: -18, px: 0.06, drop: 0.24 },
    before: { F: [0.06, 0.4, 0.16], elbowF: [0.2, 0.4, 0.9], D: [0.7, -0.7, -0.05], E: [-0.7, -0.7, 0], yaw: -20, twist: 0, lean: 10, px: 0.14, lift: 0.5, tuck: 0.22 },
    hit: { F: [0.52, -0.1, 0.04], D: [0.84, -0.54, 0], E: [-0.5, -0.84, 0], yaw: 18, twist: 36, lean: -20, px: 0.3, drop: 0.14, stepF: 0.24, heelB: 44 },
    after: { F: [0.42, -0.42, 0.04], D: [0.8, -0.6, 0], E: [-0.6, -0.8, 0], yaw: 22, twist: 38, lean: -28, px: 0.3, drop: 0.24, stepF: 0.26, heelB: 54 },
  },
  shot: { // draws the bow and lets go
    before: { pull: 1, F: [0.05, -0.01, 0.04], elbowF: [-1, 0.1, 0.4], B: [0.69, -0.02, -0.03], elbowB: [0, -0.5, -1], D2: [0.05, 0.99, 0.1], E2: [1, -0.05, 0], yaw: -48, twist: -32, lean: 1, px: 0.02, drop: 0.05, toeB: -50, heelB: 10 },
    hit: { pull: 0, F: [-0.1, 0.02, 0.18], elbowF: [-1, 0, 0.6], B: [0.7, 0, -0.04], elbowB: [0, -0.5, -1], D2: [0.16, 0.98, 0.1], E2: [0.98, -0.16, 0], yaw: -50, twist: -36, lean: 3, px: 0.03, drop: 0.05, toeB: -50, heelB: 10 },
    after: { pull: 0, F: [-0.06, -0.12, 0.26], elbowF: [-1, -0.3, 0.6], B: [0.68, -0.04, -0.04], elbowB: [0, -0.5, -1], D2: [0.3, 0.94, 0.1], E2: [0.94, -0.3, 0], yaw: -46, twist: -30, lean: 0, px: 0.02, drop: 0.04, toeB: -50, heelB: 10 },
  },
};
STRIKES.lowShot = Object.fromEntries(Object.entries(STRIKES.shot).map(([k, p]) => [k, { ...p, drop: 0.24, lean: p.lean + 8, D2: [-0.25, 0.94, 0.1], E2: [0.94, 0.25, 0] }])); // from a deep crouch
STRIKES.jumpShot = Object.fromEntries(Object.entries(STRIKES.shot).map(([k, p]) => [k, { ...p, lift: k === 'after' ? 0 : 0.42, tuck: k === 'after' ? 0 : 0.18, drop: k === 'after' ? 0.16 : 0.02, lean: k === 'after' ? -4 : -14 }]));
STRIKES.jumpShot.crouch = { ...STRIKES.shot.before, pull: 0.2, F: [0.4, -0.05, 0], drop: 0.24 };

// While something giant ends the fight for him: he calls it with the weapon held high, points it at the enemy, and orders the last blow.
const CALLING = {
  call: { free: true, F: [0.04, 0.46, 0.2], elbowF: [0.3, 0, 1], D: [-0.1, 0.99, 0.05], E: [1, 0, 0], B: [0.02, 0.1, -0.55], elbowB: [-0.4, -0.6, -1], yaw: 0, twist: 6, lean: 12, px: -0.04 },
  point: { free: true, F: [0.6, 0.08, 0.05], elbowF: [0, -1, 0.3], D: [0.99, 0.1, 0], E: [0, -1, 0], B: [-0.1, -0.3, -0.4], elbowB: [-1, -0.4, -0.6], yaw: 20, twist: 40, lean: -8, px: 0.14, drop: 0.04, stepF: 0.1, heelB: 30 },
  lift: { free: true, F: [0.02, 0.46, 0.16], elbowF: [0.3, 0, 1], D: [-0.3, 0.95, 0], E: [0.95, 0.3, 0], B: [0.06, 0.4, -0.24], elbowB: [0.3, 0, -1], yaw: -6, twist: 10, lean: 14, px: 0, lift: 0.02, heelF: 14, heelB: 40 },
  order: { free: true, F: [0.5, -0.34, 0.08], elbowF: [0, -0.4, 1], D: [0.9, -0.2, 0], E: [-0.2, -0.9, 0], B: [-0.12, -0.36, -0.36], elbowB: [-1, 0, -0.6], yaw: 14, twist: 34, lean: -22, px: 0.18, drop: 0.16, stepF: 0.16, heelB: 44 },
};

// Which strikes each kind of fighter uses: [the opening strike, the scene of the half bar, the scene of the full bar].
const PLANS = {
  sabre: ['slash', ['rise', 'chop'], ['back', 'rise', 'slash', 'spin', 'chop']],
  straight: ['thrust', ['spin', 'thrust'], ['back', 'slash', 'spin', 'thrust', 'plunge']],
  twin: ['slash', ['back', 'chop'], ['back', 'slash', 'spin', 'rise', 'chop']],
  heavy: ['slash', ['back', 'chop'], ['back', 'slash', 'rise', 'spin', 'chop']],
  short: ['thrust', ['back', 'plunge'], ['slash', 'thrust', 'back', 'spin', 'plunge']],
  bow: ['shot', ['shot', 'jumpShot'], ['shot', 'lowShot', 'shot', 'lowShot', 'jumpShot']],
};

// How the enemy's body reacts to each strike of a scene: { weapon: [first strike, ...], weaponFull: [...] }.
const STRUCK = { slash: 'hurtHeadStrong', back: 'hurtHeadStrong2', rise: 'hurtUp', spin: 'hurtBodyStrong', chop: 'hurtHeadStrong', thrust: 'hurtBodyStrong', plunge: 'hurtHeadStrong', shot: 'hurtBodyStrong', lowShot: 'hurtUp', jumpShot: 'hurtHeadStrong' };
export function weaponHurts(style) {
  const [opening, short, long] = PLANS[style];
  const list = (plan) => [opening, ...plan].map((name) => STRUCK[name]).map((hurt, i, all) => (hurt === all[i - 1] ? 'hurtHead2' : hurt)); // never the same one twice in a row
  return { weapon: list(short), weaponFull: list(long) };
}

// style: one of the plans above. home: the hand's way to the weapon: side (L or R hip) and where the weapon points while it waits.
// fights: his fighting style, see STYLES in moves.js.
export function weaponMoves({ style, home }, fights) {
  const bow = style === 'bow', grab = [0, -0.5, home.side === 'R' ? 0.22 : -0.21];
  // Fits a strike to the way this fighter holds the weapon.
  function fit(pose) {
    if (bow) return pose;
    if (style === 'heavy' && !pose.free) return { ...pose, both: 0.2 };
    if (style !== 'twin') return { ...FREE_HAND, ...pose };
    // Two swords: the left hand mirrors the right one.
    return { ...pose, both: 0, B: mirror(pose.F), elbowB: mirror(pose.elbowF ?? [0, -1, 0.35]), D2: mirror(pose.D), E2: mirror(pose.E), yaw: (pose.yaw ?? 0) * 0.2, twist: (pose.twist ?? 25) * 0.3 };
  }
  const holding = fit(bow
    ? { ...STRIKES.shot.after, pull: 0, F: [0.3, -0.2, 0.05], yaw: -30, twist: -10 }
    : { F: [0.36, -0.24, 0.14], D: [0.5, 0.86, 0], E: [0.86, -0.5, 0], px: 0.04, drop: 0.05 });
  const reach = bow ? { B: [0.03, -0.5, -0.24], elbowB: [-1, -0.2, -0.4], D2: home.points, E2: [1, 0, 0], yaw: 14, twist: 30, drop: 0.02 }
    : { F: grab, elbowF: [-0.6, 0, 1], D: home.points, E: [0.4, -0.9, 0], twist: home.side === 'R' ? 14 : 44, yaw: home.side === 'R' ? 0 : 10, drop: 0.03,
      ...(style === 'twin' && { B: [0.04, -0.46, -0.2], elbowB: [-0.8, -0.2, -0.8], D2: home.points, E2: [0.4, -0.9, 0] }) };
  const raised = bow ? { ...STRIKES.shot.before, pull: 0.85, B: [0.5, 0.42, -0.04], F: [0.02, 0.16, 0.06], D2: [-0.55, 0.83, 0.05], E2: [0.83, 0.55, 0], lean: 12 }
    : fit({ F: [0.14, 0.42, 0.16], elbowF: [0.4, -0.2, 1], D: [-0.06, 1, 0.02], E: [1, 0, 0], yaw: 4, twist: 14, lean: 6, px: 0.02 });
  const drawn = bow ? { ...holding, B: [0.5, -0.1, -0.34], D2: [0.3, 0.9, -0.3], E2: [0.8, -0.2, -0.5] }
    : fit({ F: [0.28, -0.2, 0.44], elbowF: WIDE, D: [0.55, -0.1, 0.83], E: [0.8, 0, -0.55], yaw: -18, twist: 4, lean: -4, drop: 0.08 });

  // Adds one strike that lands at `at` seconds. from: when the strike before it was finished.
  function strike(keys, name, at, from, turned) {
    const { crouch, before, middle, hit, after } = STRIKES[name], room = at - from;
    const put = (t, pose) => keys.push([t, { ...fit(pose), turn: turned + (pose.turn ?? 0) }]);
    if (crouch && room > 0.3) put(from + room * 0.38, crouch);
    if (bow) { put(at - Math.min(room * 0.45, 0.2), before); put(at - 0.085, before); put(at - 0.055, hit); put(at + 0.08, after); }
    else {
      put(at - (middle ? Math.min(room * 0.7, 0.3) : Math.min(room * 0.5, 0.15)), before);
      if (middle) put(at - 0.1, middle);
      put(at, hit);
      put(at + 0.085, after);
    }
    return turned + (after.turn ?? 0);
  }
  // Puts the weapon away and goes back to the guard.
  function finish(keys, last, end, turned) {
    const rest = { ...holding, turn: turned };
    if (end - last > 0.85 && !keys.at(-1)[1].free) keys.push([last + 0.36, { ...keys.at(-1)[1] }]); // holds the last pose for a moment
    keys.push([end - 0.42, rest], [end - 0.2, { ...reach, turn: turned }], [end, { turn: turned }]);
  }

  // The poses while something giant strikes at the times one and two.
  function calling(put, one, two) {
    if (bow) { // shoots into the sky, twice
      const up = { free: true, ...STRIKES.shot.before, B: [0.44, 0.52, -0.04], F: [-0.06, 0.12, 0.06], D2: [-0.62, 0.78, 0.05], E2: [0.78, 0.62, 0], lean: 14 }, loose = { ...up, pull: 0, F: [-0.16, 0.08, 0.16] };
      put(one - 0.78, up); put(one - 0.7, up); put(one - 0.66, loose); put(one, loose); put(two - 0.8, up); put(two - 0.64, up); put(two - 0.6, loose); put(two - 0.1, loose); put(two + 0.2, holding);
      return;
    }
    const pose = (name) => { const p = CALLING[name]; return style === 'twin' ? { ...p, yaw: p.yaw * 0.2, B: mirror(p.F), elbowB: mirror(p.elbowF), D2: mirror(p.D), E2: mirror(p.E) } : p; };
    put(one - 0.68, pose('call')); put(one - 0.2, pose('call')); put(one, pose('point')); put(one + 0.2, pose('point')); put(two - 0.2, pose('lift')); put(two, pose('order')); put(two + 0.2, pose('order'));
  }

  const [opening, short, long] = PLANS[style], list = {};
  const winning = MOVES[moveOf(fights, 'weaponFull')].finish ? [['weaponFinish', long]] : []; // begins like weaponFull, but has its own scene
  for (const [name, plan] of [['weapon', short], ['weaponFull', long], ...winning]) {
    const { intro, start, total, scene } = MOVES[moveOf(fights, name)], hero = intro / 60, lands = start / 60, end = total / 60;
    const keys = [[0.17, reach], [hero * (name === 'weapon' ? 0.6 : 0.42), drawn], [hero * (name === 'weapon' ? 0.98 : 0.66), raised]];
    if (name === 'weaponFull') keys.push([hero, { ...raised, lean: 9, drop: 0.012 }]);
    strike(keys, opening, lands, hero, 0);
    finish(keys, lands + 0.085, end, 0);
    if (name !== 'weaponFinish') list[name] = { name, keys: [[0, {}], ...keys], out: 0.18, in: end - 0.2, calm: lands + 0.22, shots: bow ? [lands] : [] };

    const [mine, animal] = [false, true].map((spirit) => scene.hits.filter((hit) => Boolean(hit.spirit) === spirit).map(({ at }) => at / 60));
    const hits = mine, first = STRIKES[opening], acts = [[0, fit(first.hit)], [0.085, fit(first.after)]];
    let turned = 0, from = 0.085;
    plan.slice(0, hits.length).forEach((next, i) => { turned = strike(acts, next, hits[i], from, turned); from = hits[i] + 0.085; });
    const calm = from + 0.14;
    if (animal.length) {
      calling((t, pose) => acts.push([t, { ...pose, turn: turned }]), ...animal);
      from = animal[1];
    }
    finish(acts, from, scene.total / 60, turned);
    list[scene.animation] = { name: scene.animation, keys: acts, out: 0, in: scene.total / 60 - 0.2, calm, shots: bow ? hits : [] };
  }
  if (finisherOf(fights)) { // after a knockout with any other hit: he draws his weapon and calls it
    const { animation, total, hits } = MOVES[finisherOf(fights)].scene, [one, two] = hits.map(({ at }) => at / 60), end = total / 60;
    const keys = [[0, {}], [0.17, reach], [0.4, drawn]];
    calling((t, pose) => keys.push([t, pose]), one, two);
    finish(keys, two, end, 0);
    list[animation] = { name: animation, keys, out: 0.18, in: end - 0.2, calm: two + 0.14, shots: [] };
  }
  return Object.values(list);
}
