// Nine kicks for the practice fighter, posed by hand after studying how each kick is done.
//
// Each kick is a list of [time in seconds, changes from the fighting stance].
//   az, el, r   where the kicking foot is, seen from its hip:
//               az = turn (0 forward, + towards the camera), el = height (0 level, 90 straight up), r = leg stretch (1 = straight)
//               An el past -90 swings the foot forward UNDER the body instead of around the side.
//   knee        the direction the kneecap points [forward, up, towards camera]
//   yaw, lean   how far the hips turn, and how far the body leans away from the target
//   px          hips forward or back;  toe = turn of the standing foot;  face = turn of the head
//   ankle       + pulls the toes up, - points them;  air = 1 when the foot has left the floor
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const rad = THREE.MathUtils.degToRad;
const about = (axis, degrees) => Q().setFromAxisAngle(axis, rad(degrees));

const ARMS = { armF: 58, foreF: 98, armB: -30, foreB: 55, twist: 0 }; // back arm swings down for balance
const FRONT_CHAMBER = { ...ARMS, yaw: -10, px: 0.14, spine: -4, el: -134, r: 0.7, knee: [1, 0.6, 0], ankle: -10, air: 1 };
const SIDE_CHAMBER = { ...ARMS, yaw: -85, lean: 18, px: 0.16, toe: -90, el: -142, r: 0.52, knee: [0.3, 0.6, 1], ankle: 5, air: 1 };
const LIFT = { ...ARMS, yaw: -28, px: 0.1, toe: -35, az: -150, el: -48, r: 0.92, knee: [1, 0.1, 0], air: 1 };

export const KICKS = [
  { name: 'Front kick', level: 'Beginner', leg: 'B', keys: [
    [0.16, FRONT_CHAMBER],
    [0.29, { ...ARMS, yaw: -20, lean: 14, px: 0.2, toe: -20, el: -196, r: 0.99, knee: [0.2, 1, 0], ankle: 10, air: 1 }],
    [0.36, { ...ARMS, yaw: -21, lean: 15, px: 0.2, toe: -20, el: -197, r: 0.99, knee: [0.2, 1, 0], ankle: 10, air: 1 }],
    [0.5, FRONT_CHAMBER],
    [0.8, {}],
  ] },
  { name: 'Low kick', level: 'Beginner', leg: 'B', keys: [
    [0.14, LIFT],
    [0.26, { ...ARMS, yaw: -75, lean: 8, px: 0.18, toe: -70, az: -65, el: -32, r: 0.8, knee: [1, 0.1, 0.5], ankle: -30, air: 1 }],
    [0.36, { ...ARMS, yaw: -98, lean: 14, px: 0.22, toe: -95, el: -27, az: 0, r: 0.985, knee: [0.2, 0.2, 1], ankle: -40, air: 1 }],
    [0.44, { ...ARMS, yaw: -108, lean: 14, px: 0.22, toe: -100, el: -30, az: 22, r: 0.98, knee: [0.2, 0.2, 1], ankle: -40, air: 1 }],
    [0.64, { ...ARMS, yaw: -55, lean: 4, px: 0.14, toe: -50, az: -70, el: -42, r: 0.8, knee: [1, 0.1, 0.3], ankle: -15, air: 1 }],
    [0.95, {}],
  ] },
  { name: 'Roundhouse', level: 'Beginner', leg: 'B', keys: [
    [0.14, LIFT],
    [0.27, { ...ARMS, yaw: -75, lean: 20, px: 0.18, toe: -70, az: -72, el: -6, r: 0.72, knee: [1, 0.3, 0.3], ankle: -35, air: 1 }],
    [0.38, { ...ARMS, yaw: -108, lean: 46, px: 0.22, toe: -125, az: 0, el: 32, r: 0.99, knee: [0, 0.3, 1], ankle: -45, air: 1 }],
    [0.46, { ...ARMS, yaw: -116, lean: 46, px: 0.22, toe: -130, az: 24, el: 27, r: 0.97, knee: [0, 0.3, 1], ankle: -45, air: 1 }],
    [0.66, { ...ARMS, yaw: -68, lean: 16, px: 0.16, toe: -70, az: -55, el: -22, r: 0.66, knee: [1, 0.2, 0.6], ankle: -20, air: 1 }],
    [1.0, {}],
  ] },
  { name: 'Side kick', level: 'Intermediate', leg: 'B', keys: [
    [0.21, SIDE_CHAMBER],
    [0.34, { ...ARMS, yaw: -105, lean: 42, px: 0.24, toe: -140, el: -192, r: 0.995, knee: [0, 0.2, 1], ankle: 8, air: 1 }],
    [0.43, { ...ARMS, yaw: -106, lean: 43, px: 0.25, toe: -140, el: -193, r: 0.995, knee: [0, 0.2, 1], ankle: 8, air: 1 }],
    [0.6, SIDE_CHAMBER],
    [0.95, {}],
  ] },
  { name: 'Crescent kick', level: 'Intermediate', leg: 'B', end: { az: 0, under: true }, keys: [
    [0.15, { ...ARMS, yaw: -15, px: 0.1, az: -145, el: -50, r: 0.9, knee: [1, 0.4, 0], air: 1 }],
    [0.27, { ...ARMS, yaw: -28, lean: 14, px: 0.18, toe: -20, az: -62, el: 12, r: 0.94, knee: [0, 1, 0], ankle: 5, air: 1 }],
    [0.38, { ...ARMS, yaw: -20, lean: 20, px: 0.2, toe: -25, az: -6, el: 54, r: 0.98, knee: [-0.8, 0.6, 0], ankle: 10, air: 1 }],
    [0.48, { ...ARMS, yaw: -8, lean: 16, px: 0.2, toe: -20, az: 48, el: 20, r: 0.95, knee: [-0.2, 1, 0], ankle: 5, air: 1 }],
    [0.64, { yaw: -4, lean: 4, px: 0.12, toe: -8, az: 26, el: -56, r: 0.86, knee: [1, 0.3, 0], air: 1 }],
    [0.98, {}],
  ] },
  { name: 'Reverse roundhouse', level: 'Intermediate', leg: 'F', keys: [
    [0.15, { yaw: -14, px: -0.16, az: -35, el: -62, r: 0.68, knee: [1, 0.6, 0.3], air: 1 }],
    [0.28, { yaw: -24, lean: 10, px: -0.25, toe: 8, az: -56, el: -32, r: 0.62, knee: [0.6, 1, 0.7], ankle: -15, air: 1 }],
    [0.39, { yaw: 22, lean: 16, px: -0.26, toe: 22, az: 14, el: 8, r: 0.985, knee: [0, 1, -0.3], ankle: -35, air: 1, armF: -10, foreF: 60 }],
    [0.47, { yaw: 28, lean: 16, px: -0.26, toe: 24, az: 30, el: 4, r: 0.97, knee: [0, 1, -0.3], ankle: -35, air: 1, armF: -14, foreF: 60 }],
    [0.64, { yaw: 8, lean: 6, px: -0.18, toe: 10, az: 10, el: -52, r: 0.74, knee: [1, 0.6, 0], air: 1 }],
    [0.94, {}],
  ] },
  { name: 'Hook kick', level: 'Advanced', leg: 'B', keys: [
    [0.17, { ...ARMS, yaw: -60, lean: 12, px: 0.14, toe: -60, el: -128, r: 0.64, knee: [0.6, 0.6, 0.8], air: 1 }],
    [0.29, { ...ARMS, yaw: -100, lean: 38, px: 0.2, toe: -115, az: -142, el: -202, r: 0.93, knee: [-0.3, 0.3, 1], ankle: -20, air: 1 }],
    [0.39, { ...ARMS, yaw: -104, lean: 52, px: 0.22, toe: -130, az: -180, el: -216, r: 0.995, knee: [0, 0.2, 1], ankle: -30, air: 1 }],
    [0.48, { ...ARMS, yaw: -98, lean: 48, px: 0.22, toe: -130, az: -214, el: -208, r: 0.74, knee: [0.5, 0.2, 1], ankle: -35, air: 1 }],
    [0.66, { ...ARMS, yaw: -65, lean: 16, px: 0.15, toe: -70, az: -186, el: -138, r: 0.62, knee: [0.8, 0.5, 0.6], air: 1 }],
    [1.0, {}],
  ] },
  { name: 'Question mark kick', level: 'Advanced', leg: 'B', keys: [
    [0.15, FRONT_CHAMBER],
    [0.25, { ...ARMS, yaw: -38, lean: 10, px: 0.17, toe: -45, az: -186, el: -152, r: 0.74, knee: [1, 0.8, 0.2], air: 1 }],
    [0.36, { ...ARMS, yaw: -85, lean: 32, px: 0.2, toe: -95, az: -230, el: -192, r: 0.68, knee: [1, 0.5, 0.4], ankle: -35, air: 1 }],
    [0.46, { ...ARMS, yaw: -112, lean: 48, px: 0.22, toe: -130, az: -180, el: -217, r: 0.99, knee: [0, 0.3, 1], ankle: -45, air: 1 }],
    [0.54, { ...ARMS, yaw: -118, lean: 47, px: 0.22, toe: -132, az: -158, el: -208, r: 0.97, knee: [0, 0.3, 1], ankle: -45, air: 1 }],
    [0.74, { ...ARMS, yaw: -62, lean: 16, px: 0.16, toe: -65, az: -205, el: -146, r: 0.64, knee: [1, 0.4, 0.6], ankle: -15, air: 1 }],
    [1.06, {}],
  ] },
  { name: 'Spinning hook kick', level: 'Advanced', leg: 'B', end: { az: -540, yaw: 360, toe: 360, face: 360 }, keys: [
    [0.18, { yaw: 72, px: 0.12, toe: 60, face: 20, twist: 40, az: -180, el: -66, r: 0.95, knee: [0.6, 0.2, -0.4], air: 0.4 }],
    [0.35, { ...ARMS, yaw: 160, lean: 12, px: 0.2, toe: 145, face: 215, az: -225, el: -50, r: 0.82, knee: [-0.8, 0.3, 0.1], air: 1 }],
    [0.49, { ...ARMS, yaw: 230, lean: 34, px: 0.22, toe: 212, face: 305, az: -302, el: 8, r: 0.9, knee: [-0.6, 0.4, 0.8], ankle: -20, air: 1 }],
    [0.59, { ...ARMS, yaw: 260, lean: 50, px: 0.22, toe: 238, face: 350, az: -360, el: 35, r: 0.995, knee: [0, 0.2, 1], ankle: -30, air: 1 }],
    [0.68, { ...ARMS, yaw: 280, lean: 46, px: 0.22, toe: 256, face: 360, az: -400, el: 28, r: 0.76, knee: [0.5, 0.2, 1], ankle: -35, air: 1 }],
    [0.86, { ...ARMS, yaw: 318, lean: 16, px: 0.16, toe: 312, face: 360, az: -468, el: -34, r: 0.76, knee: [1, 0.2, 0.4], air: 1 }],
    [1.2, {}],
  ] },
];

// A smooth curve through every key, with no overshoot, so the kick flows instead of stopping at each pose.
export function curve(times, values) {
  const slope = times.slice(1).map((t, i) => (values[i + 1] - values[i]) / (t - times[i]));
  const tangent = times.map((_, i) => {
    if (i === 0 || i === times.length - 1) return 0; // start and finish at rest
    const a = slope[i - 1], b = slope[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    let i = 0;
    while (i < times.length - 2 && t > times[i + 1]) i++;
    const wide = times[i + 1] - times[i], u = Math.min(Math.max((t - times[i]) / wide, 0), 1);
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * values[i] + (u3 - 2 * u2 + u) * wide * tangent[i]
      + (3 * u2 - 2 * u3) * values[i + 1] + (u3 - u2) * wide * tangent[i + 1];
  };
}

// Works out the thigh and shin directions that put the ankle on its target, with the knee facing `knee`.
export function solveLeg(hip, ankle, knee, THIGH, SHIN) {
  const down = ankle.clone().sub(hip);
  const length = Math.min(down.length(), (THIGH + SHIN) * 0.9999);
  down.normalize();
  const side = knee.clone().cross(down.clone().negate()).normalize();
  const bend = Math.acos(THREE.MathUtils.clamp((THIGH ** 2 + length ** 2 - SHIN ** 2) / (2 * THIGH * length), -1, 1));
  const thigh = down.clone().applyAxisAngle(side, bend);
  const shin = down.clone().multiplyScalar(length).addScaledVector(thigh, -THIGH).normalize();
  const facing = (bone) => {
    const up = bone.clone().negate();
    return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(side).normalize(), up, side));
  };
  return { thigh: facing(thigh), shin: facing(shin) };
}

export function makeKickClip(kick, { GUARD, OFFSET, THIGH, SHIN, GROUND }) {
  const LEG = THIGH + SHIN;
  const K = kick.leg, S = K === 'B' ? 'F' : 'B'; // kicking and standing legs
  const hipOf = (leg) => V(...OFFSET['thigh' + leg]);

  // Where the feet are in the fighting stance, seen from the middle of the hips.
  const footOf = (leg) => {
    const a = rad(GUARD['thigh' + leg]), b = a + rad(GUARD['shin' + leg]);
    return hipOf(leg).add(V(THIGH * Math.sin(a) + SHIN * Math.sin(b), -THIGH * Math.cos(a) - SHIN * Math.cos(b)));
  };
  const reach = (leg) => footOf(leg).sub(hipOf(leg));
  const stanceHeight = GROUND.hipHeight;
  const planted = footOf(S).add(V(0, stanceHeight));
  const kickStart = reach(K);
  const elevation = THREE.MathUtils.radToDeg(Math.asin(kickStart.y / kickStart.length()));
  const base = {
    yaw: 0, lean: 0, px: 0, toe: 0, face: 0, ankle: 0, air: 0, drop: 0, rise: 0, tuck: 0, turn: 0, // the last four are explained in src/characters/fight-moves.js
    knee: [1, 0, 0],
    spine: GUARD.spine, twist: GUARD.twist, armF: GUARD.armF, foreF: GUARD.foreF, armB: GUARD.armB, foreB: GUARD.foreB,
    az: kickStart.x < 0 ? -180 : 0, el: elevation, r: kickStart.length() / LEG,
  };
  const { under, ...finish } = kick.end ?? {};
  const last = { ...base, ...finish, ...(under && { el: -180 - elevation }) };
  const poses = [[0, base], ...kick.keys.map(([t, change], i) => [t, i === kick.keys.length - 1 ? last : { ...base, ...change }])];
  const times = poses.map(([t]) => t);
  const flat = poses.map(([, { knee, ...rest }]) => ({ ...rest, kx: knee[0], ky: knee[1], kz: knee[2] }));
  const tracks = Object.fromEntries(Object.keys(flat[0]).map((k) => [k, curve(times, flat.map((p) => p[k]))]));

  const length = times.at(-1), steps = Math.round(length * 60);
  const clock = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * length);
  const positions = [], spins = {};
  const headInGuard = about(Y, GUARD.twist).multiply(about(Z, GUARD.spine)).multiply(about(Y, -GUARD.twist)).multiply(about(Z, GUARD.head));
  const stanceFoot = (leg) => about(Z, GUARD['foot' + leg]);

  for (const time of clock) {
    const p = Object.fromEntries(Object.entries(tracks).map(([k, at]) => [k, at(time)]));
    const local = {}, world = {};
    world.hips = about(Z, p.lean * 0.55).multiply(about(Y, p.yaw));

    // Stand at the height where the standing leg is as straight as it is in the stance.
    const standHip = hipOf(S).applyQuaternion(world.hips);
    const flatGap = Math.hypot(planted.x - p.px - standHip.x, planted.z - standHip.z);
    const stretch = reach(S).length();
    const hips = V(p.px, planted.y + Math.sqrt(Math.max(stretch ** 2 - flatGap ** 2, 0.01)) - standHip.y - p.drop + p.rise);
    positions.push(...hips.toArray());

    const standing = solveLeg(standHip.add(hips), planted.clone().add(V(0, p.rise + p.tuck)), X.clone().applyQuaternion(about(Y, p.toe)), THIGH, SHIN);
    world['thigh' + S] = standing.thigh; world['shin' + S] = standing.shin;
    world['foot' + S] = about(Y, p.toe).multiply(stanceFoot(S));

    const kickHip = hipOf(K).applyQuaternion(world.hips).add(hips);
    const az = rad(p.az), el = rad(p.el);
    const target = V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).multiplyScalar(p.r * LEG).add(kickHip);
    target.y = Math.max(target.y, GROUND.ankle); // never push the foot through the floor
    const kicking = solveLeg(kickHip, target, V(p.kx, p.ky, p.kz), THIGH, SHIN);
    world['thigh' + K] = kicking.thigh; world['shin' + K] = kicking.shin;
    world['foot' + K] = about(Y, p.yaw).multiply(stanceFoot(K)).slerp(kicking.shin.clone().multiply(about(Z, p.ankle)), p.air);

    const extraLean = about(Z, p.lean * 0.45);
    world.spine = extraLean.multiply(world.hips).multiply(about(Y, p.twist)).multiply(about(Z, p.spine));
    world.head = about(Y, p.face).premultiply(about(Z, p.lean * 0.5)).multiply(headInGuard);

    const inside = (child, parent) => { local[child] = world[parent].clone().invert().multiply(world[child]); };
    local.hips = p.turn ? about(Y, p.turn).multiply(world.hips) : world.hips;
    inside('spine', 'hips'); inside('head', 'spine');
    for (const leg of ['F', 'B']) { inside('thigh' + leg, 'hips'); inside('shin' + leg, 'thigh' + leg); inside('foot' + leg, 'shin' + leg); }
    local.armF = about(Y, 12 - p.twist).multiply(about(Z, p.armF));
    local.armB = about(Y, -12 - p.twist).multiply(about(Z, p.armB));
    local.foreF = about(Z, p.foreF); local.foreB = about(Z, p.foreB);
    for (const [joint, spin] of Object.entries(local)) (spins[joint] ??= []).push(...spin.toArray());
  }

  return new THREE.AnimationClip(kick.name, length, [
    new THREE.VectorKeyframeTrack('hips.position', clock, positions),
    ...Object.entries(spins).map(([joint, values]) => new THREE.QuaternionKeyframeTrack(`${joint}.quaternion`, clock, values)),
  ]);
}
