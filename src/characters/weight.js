// Body weight, added on top of the ready-made poses: feet that stay where they stand and take small steps,
// a body that leans when it starts and stops, limbs that swing on a little, and a jolt that fits the strength of a hit.
// It only changes how a fighter looks. The rules never see it.
import * as THREE from 'three';

export const WEIGHT = {
  lean: 0.022,     // how far he leans when he speeds up or slows down
  follow: 0.2,     // how much the arms and head swing on after a movement stops (0 = not at all)
  most: 0.24,      // the furthest a limb may swing on, in radians (0.24 is about 14 degrees)
  hit: 1,          // how hard a hit shakes the body
  step: 0.17,      // seconds for one small step into the stance
  lift: 0.07,      // metres the foot is lifted in such a step
  far: 0.26,       // a foot that is this far (metres) from its place steps at once
  tired: 0.09,     // how far he bends forward when his health is almost gone, in radians
  breath: 0.8,     // how much faster he breathes then
  look: 0.35,      // how far he looks up or down at the enemy, in radians
};
// What each kind of hit does: bends the chest back (minus = he folds forward), snaps the head back, turns the body, buckles the knees.
const JOLT = {
  jab: [1.4, 3, 1, 0.1], cross: [2, 4, -2, 0.15], hook: [1.5, 2.5, 4.5, 0.2], backHook: [1.5, 2.5, -4.5, 0.2],
  uppercut: [3, 6, -1, -0.1], frontUppercut: [3, 6, 1, -0.1], frontKick: [-3, 2, 0, 0.35], lowKick: [-1.5, 1, 2, 0.6],
  sideKick: [-4, 3, 0, 0.4], roundhouse: [1.5, 3, -5, 0.3], reverseRoundhouse: [-2, 3, 5, 0.4], weapon: [-3, 3, 2, 0.4], weaponFull: [-3, 4, 3, 0.4],
};
const THIGH = 0.44, SHIN = 0.43, LEG = (THIGH + SHIN) * 0.999;
const SIDES = ['F', 'B'], LOOSE = ['head', 'armF', 'armB', 'foreF', 'foreB'];
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(1, 0, 0), OUT = new THREE.Vector3(0, 0, 1);
const near = (angle) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();

// A spring: it is pulled back to its goal and swings past it a little. stiff = how quick, calm = how soon it is still (1 = never swings past).
function spring(stiff, calm) {
  return {
    at: 0, speed: 0, reset() { this.at = this.speed = 0; },
    move(goal, delta) {
      for (let left = delta; left > 1e-6; left -= 1 / 240) {
        const dt = Math.min(left, 1 / 240);
        this.speed += ((goal - this.at) * stiff ** 2 - 2 * calm * stiff * this.speed) * dt;
        this.at += this.speed * dt;
      }
      return this.at;
    },
  };
}
const limit = (value, most) => most * Math.tanh(value / most);

export function createWeight(root, joints) {
  const joint = Object.fromEntries(joints.map((j) => [j.name, j])), { hips, spine, head } = joint;
  const pitch = spring(13, 0.5), side = spring(13, 0.5), turn = spring(15, 0.45), nod = spring(19, 0.42), dip = spring(15, 0.6), gaze = spring(9, 1), tired = spring(3, 1);
  const limbs = LOOSE.map((name) => ({ joint: joint[name], old: Q(), spin: V(), swing: [spring(20, 0.45), spring(20, 0.45), spring(20, 0.45)] }));
  const feet = Object.fromEntries(SIDES.map((s) => [s, { at: V(), yaw: 0, from: V(), fromYaw: 0, step: null, held: false, off: V(), offYaw: 0 }]));
  const springs = [pitch, side, turn, nod, dip, gaze, tired, ...limbs.flatMap((l) => l.swing)];
  let fresh = true, loose = 0, velocity = V(), rest = 0;
  const change = Q(), a = V(), b = V(), spot = V(), inverse = Q();

  const toWorld = (v) => v.multiplyScalar(root.scale.x).applyAxisAngle(UP, root.rotation.y).add(root.position);
  const toBody = (v) => v.sub(root.position).applyAxisAngle(UP, -root.rotation.y).divideScalar(root.scale.x);
  // Turns a joint around an axis of the whole body.
  const bend = (j, parent, axis, by) => { if (by) j.quaternion.premultiply(change.setFromAxisAngle(a.copy(axis).applyQuaternion(inverse.copy(parent).invert()), by)); };

  // Where a leg is now, measured from the body.
  function legOf(s) {
    const hip = joint['thigh' + s].position.clone().applyQuaternion(hips.quaternion).add(hips.position);
    const thigh = hips.quaternion.clone().multiply(joint['thigh' + s].quaternion);
    const knee = joint['shin' + s].position.clone().applyQuaternion(thigh).add(hip);
    const shin = thigh.clone().multiply(joint['shin' + s].quaternion);
    const ankle = joint['foot' + s].position.clone().applyQuaternion(shin).add(knee);
    const foot = shin.clone().multiply(joint['foot' + s].quaternion);
    const toes = AHEAD.clone().applyQuaternion(foot);
    return { knee: knee.sub(hip), ankle, foot, yaw: Math.atan2(-toes.z, toes.x) + root.rotation.y };
  }
  // Bends the leg so the ankle comes to a spot. The knee keeps pointing where it pointed.
  function place(s, { knee, foot, yaw }, ankle, newYaw) {
    const hip = joint['thigh' + s].position.clone().applyQuaternion(hips.quaternion).add(hips.position);
    const down = ankle.clone().sub(hip), long = THREE.MathUtils.clamp(down.length(), 0.2, LEG);
    down.normalize();
    const toes = AHEAD.clone().applyQuaternion(foot);
    const pole = knee.addScaledVector(toes, 0.06).addScaledVector(down, -knee.dot(down)).normalize();
    const across = pole.clone().cross(down).negate().normalize();
    const bendBy = Math.acos(THREE.MathUtils.clamp((THIGH ** 2 + long ** 2 - SHIN ** 2) / (2 * THIGH * long), -1, 1));
    const upper = down.clone().multiplyScalar(Math.cos(bendBy)).addScaledVector(pole, Math.sin(bendBy));
    const lower = down.clone().multiplyScalar(long).addScaledVector(upper, -THIGH).normalize();
    const facing = (bone) => { const up = bone.clone().negate(), x = up.clone().cross(across).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, x.clone().cross(up))); };
    const thigh = facing(upper), shin = facing(lower);
    joint['thigh' + s].quaternion.copy(hips.quaternion).invert().multiply(thigh);
    joint['shin' + s].quaternion.copy(thigh).invert().multiply(shin);
    joint['foot' + s].quaternion.copy(shin).invert().multiply(change.setFromAxisAngle(UP, newYaw - yaw)).multiply(foot);
  }

  // state: loose = how much of all this shows (0 to 1); stand = the feet should stay where they are;
  // health = 1 for full; look = how high the enemy's head is above his own, as an angle, or 0.
  function update(delta, state) {
    if (fresh) { springs.forEach((s) => s.reset()); velocity.set(0, 0, 0); loose = state.loose; rest = 0; }
    if (delta > 0) loose += (state.loose - loose) * (1 - Math.exp(-delta * (state.loose < loose ? 45 : 14)));

    // ---- where the poses want the feet to be
    const legs = Object.fromEntries(SIDES.map((s) => [s, legOf(s)])), wanted = {};
    for (const s of SIDES) wanted[s] = { at: toWorld(legs[s].ankle.clone()), yaw: legs[s].yaw };

    // ---- leaning into a start, and back at a stop
    if (delta > 0) {
      const now = spot.copy(state.speed).applyAxisAngle(UP, -root.rotation.y), soft = 1 - Math.exp(-delta * 18);
      const push = a.copy(now).sub(velocity).multiplyScalar(soft / delta); velocity.addScaledVector(b.copy(now).sub(velocity), soft);
      pitch.move(-limit(push.x * WEIGHT.lean, 0.2), delta); side.move(limit(push.z * WEIGHT.lean, 0.16), delta);
      for (const s of [turn, nod, dip]) s.move(0, delta);
      gaze.move(THREE.MathUtils.clamp(state.look, -WEIGHT.look, WEIGHT.look), delta); tired.move(Math.max(1 - state.health * 2.2, 0), delta);
    }

    // ---- arms and head swing on after they stop
    for (const limb of limbs) {
      if (fresh) { limb.old.copy(limb.joint.quaternion); limb.spin.set(0, 0, 0); }
      else if (delta > 0) {
        change.copy(limb.joint.quaternion).multiply(inverse.copy(limb.old).invert());
        if (change.w < 0) change.set(-change.x, -change.y, -change.z, -change.w);
        spot.set(change.x, change.y, change.z).multiplyScalar(2 / Math.max(delta, 1 / 120)).clampLength(0, 14);
        limb.swing.forEach((s, i) => { s.speed -= (spot.getComponent(i) - limb.spin.getComponent(i)) * WEIGHT.follow; s.move(0, delta); });
        limb.spin.copy(spot); limb.old.copy(limb.joint.quaternion);
      }
      spot.set(...limb.swing.map((s) => s.at));
      const far = spot.length() * loose;
      if (far > 1e-4) limb.joint.quaternion.premultiply(change.setFromAxisAngle(spot.normalize(), limit(far, WEIGHT.most)));
    }

    const back = limit(pitch.at, 0.4) - tired.at * WEIGHT.tired, tilt = limit(side.at, 0.25), twist = limit(turn.at, 0.4);
    bend(spine, hips.quaternion, OUT, back * loose); bend(spine, hips.quaternion, AHEAD, tilt * loose); bend(spine, hips.quaternion, UP, twist * loose);
    const chest = hips.quaternion.clone().multiply(spine.quaternion);
    bend(head, chest, OUT, (limit(nod.at, 0.45) - back * 0.6 + gaze.at) * loose); // the head stays level while the chest leans
    bend(head, chest, AHEAD, -tilt * 0.6 * loose); bend(head, chest, UP, -twist * 0.5 * loose);

    // ---- the feet
    let moved = false;
    const goal = {};
    for (const s of SIDES) {
      const foot = feet[s], want = wanted[s], other = feet[s === 'F' ? 'B' : 'F'];
      if (fresh) { foot.held = false; foot.step = null; foot.off.set(0, 0, 0); foot.offYaw = 0; foot.at.copy(want.at); foot.yaw = want.yaw; }
      if (state.stand && !fresh) {
        if (!foot.held) { foot.held = true; foot.step = null; }
        const gap = Math.hypot(want.at.x - foot.at.x, want.at.z - foot.at.z), twisted = Math.abs(near(want.yaw - foot.yaw)), high = foot.at.y - want.at.y;
        if (foot.step === null) {
          const must = gap > WEIGHT.far || high > 0.03 || twisted > 0.9;
          if (must || ((gap > 0.03 || twisted > 0.2) && other.step === null && rest > 0.05)) { foot.step = 0; foot.from.copy(foot.at); foot.fromYaw = foot.yaw; foot.long = Math.min(gap / 0.2, 1); }
          else foot.at.y = want.at.y;
        }
        if (foot.step !== null) {
          foot.step = Math.min(foot.step + delta / WEIGHT.step, 1);
          const t = foot.step * foot.step * (3 - 2 * foot.step);
          foot.at.lerpVectors(foot.from, want.at, t); foot.at.y += Math.sin(Math.PI * foot.step) * WEIGHT.lift * (0.35 + 0.65 * foot.long);
          foot.yaw = foot.fromYaw + near(want.yaw - foot.fromYaw) * t;
          if (foot.step === 1) foot.step = null;
        }
        foot.off.subVectors(foot.at, want.at); foot.offYaw = near(foot.yaw - want.yaw);
      } else { // the pose moves the feet; what was left over melts away
        foot.held = false; foot.step = null;
        const keep = Math.exp(-delta * 16);
        foot.off.multiplyScalar(keep); foot.offYaw *= keep;
        foot.at.copy(want.at).add(foot.off); foot.yaw = want.yaw + foot.offYaw;
      }
      if (foot.off.lengthSq() > 1e-7 || Math.abs(foot.offYaw) > 1e-3) moved = true;
      goal[s] = { at: toBody(foot.at.clone()), yaw: near(foot.yaw - want.yaw) + legs[s].yaw };
    }
    rest = state.stand ? rest + delta : 0;

    // ---- the knees give way a little, and the hips come down when a foot is far away
    const sink = THREE.MathUtils.clamp(dip.at, -0.02, 0.09) * loose * (state.low ? 0.3 : 1);
    if (moved || Math.abs(sink) > 5e-4) {
      hips.position.y -= sink;
      if (state.stand) for (const s of SIDES) {
        const hip = joint['thigh' + s].position.clone().applyQuaternion(hips.quaternion).add(hips.position), { at } = goal[s];
        const room = Math.sqrt(Math.max(LEG ** 2 - (at.x - hip.x) ** 2 - (at.z - hip.z) ** 2, 0.09));
        hips.position.y = Math.min(hips.position.y, hips.position.y + at.y + room - hip.y);
      }
      for (const s of SIDES) place(s, legs[s], goal[s].at, goal[s].yaw);
    }
    fresh = false;
  }
  return {
    update,
    // He is hit, or feels his own blow land. move: the plain name of the move; power: 1 = a normal hit; way: -1 when he is the one who hits.
    jolt(move, power) {
      const [chest, snap, round, knees] = JOLT[move] ?? JOLT.cross, hard = power * WEIGHT.hit;
      pitch.speed += chest * hard; nod.speed += snap * hard; turn.speed += round * hard; dip.speed += knees * 3 * hard;
    },
    drop(power) { dip.speed += power; }, // landing on the feet
    forget() { fresh = true; },
    feet,
  };
}
