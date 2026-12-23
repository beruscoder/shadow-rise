// Things drawn on top of the fight: a flash where a hit lands, dust and sparks, and boxes that show the hit rules.
import * as THREE from 'three';
import { attackBox, bodyBox } from '../rules/fight.js';
import { MOVES } from '../rules/moves.js';

const FLASH_TIME = 0.16; // seconds

function starPicture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  glow.addColorStop(0, '#fff'); glow.addColorStop(0.35, '#ffe2a0'); glow.addColorStop(1, '#ff8a2000');
  g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff3cf';
  for (let i = 0; i < 8; i++) { // thin rays
    const angle = (i / 8) * Math.PI * 2, long = i % 2 ? 40 : 62;
    g.beginPath();
    g.moveTo(64 + Math.cos(angle) * long, 64 + Math.sin(angle) * long);
    g.lineTo(64 + Math.cos(angle + 1.57) * 4, 64 + Math.sin(angle + 1.57) * 4);
    g.lineTo(64 + Math.cos(angle - 1.57) * 4, 64 + Math.sin(angle - 1.57) * 4);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

// Dust and sparks: one cloud of soft round grains, so it is only one thing to draw. The oldest grain is used again first.
const GRAINS = 160;
function createGrains(scene) {
  const list = Array.from({ length: GRAINS }, () => ({ life: 0, fade: 1, vx: 0, vy: 0, vz: 0, fall: 0, slow: 0, grow: 0 }));
  const geometry = new THREE.BufferGeometry(), screen = { value: 600 };
  const field = (name, size) => { const data = new THREE.BufferAttribute(new Float32Array(GRAINS * size), size).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, data); return data; };
  const position = field('position', 3), look = field('look', 2), tint = field('tint', 4); // look: size and how much is left. tint: colour and strength
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { uScreen: screen },
    vertexShader: `attribute vec2 look; attribute vec4 tint; uniform float uScreen; varying vec4 vTint;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vTint = vec4(tint.rgb, tint.a * look.y);
        gl_Position = projectionMatrix * p; gl_PointSize = look.y > 0.0 ? look.x * uScreen / -p.z : 0.0; }`,
    fragmentShader: `varying vec4 vTint;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        gl_FragColor = vec4(vTint.rgb, vTint.a * (1.0 - d) * (1.0 - d * 0.5));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  }));
  points.frustumCulled = false; points.renderOrder = 6; points.visible = false;
  scene.add(points);
  let next = 0;
  const colour = new THREE.Color();
  return {
    screen,
    add(x, y, z, { speed: [vx, vy, vz], seconds, size, tone, strength, fall = 0, slow = 0, grow = 0 }) {
      const i = next++ % GRAINS;
      Object.assign(list[i], { life: 1, fade: 1 / seconds, vx, vy, vz, fall, slow, grow });
      position.setXYZ(i, x, y, z); look.setXY(i, size, 1); tint.setXYZW(i, ...colour.set(tone).toArray(), strength);
    },
    update(delta) {
      let any = false;
      list.forEach((grain, i) => {
        if (grain.life <= 0) return;
        any = true;
        grain.life = Math.max(grain.life - grain.fade * delta, 0);
        const drag = Math.exp(-grain.slow * delta);
        grain.vx *= drag; grain.vz *= drag; grain.vy = grain.vy * drag - grain.fall * delta;
        position.setXYZ(i, position.getX(i) + grain.vx * delta, Math.max(position.getY(i) + grain.vy * delta, 0.02), position.getZ(i) + grain.vz * delta);
        look.setXY(i, look.getX(i) + grain.grow * delta, grain.life);
      });
      points.visible = any;
      position.needsUpdate = look.needsUpdate = tint.needsUpdate = true;
    },
  };
}
const some = (from, to) => from + Math.random() * (to - from);

export function createEffects(scene) {
  const grains = createGrains(scene);
  const picture = starPicture();
  const flashes = Array.from({ length: 4 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, age: 0, size: 1 };
  });
  let next = 0;

  const outline = (colour) => {
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: colour, depthTest: false }));
    lines.renderOrder = 5;
    lines.visible = false;
    scene.add(lines);
    return lines;
  };
  const boxes = [0, 1].map(() => ({ body: outline(0x7dffb0), attack: outline(0xff4030) }));
  let showing = false;
  // Both boxes turn with the fighter. The body's is around him; an attack's goes from him to as far as it reaches.
  const place = (lines, { x, z, aimX, aimZ }, box) => {
    lines.visible = Boolean(showing && box);
    if (!lines.visible) return;
    const ahead = (box.reach ?? 0) / 2;
    lines.position.set(x + aimX * ahead, (box.low + box.high) / 2, z + aimZ * ahead);
    lines.rotation.y = Math.atan2(-aimZ, aimX);
    lines.scale.set(box.reach ?? box.half * 2, box.high - box.low, (box.wide ?? box.half) * 2);
  };

  return {
    // big: how many times larger the flash is.
    hit({ x, y, z, move, blocked }, big = 1) {
      const flash = flashes[next++ % flashes.length];
      flash.age = 0;
      flash.size = (0.45 + MOVES[move].damage * (blocked ? 0.005 : 0.03)) * big; // stronger hits flash bigger, blocked ones stay small
      flash.sprite.material.color.set(blocked ? 0x8fc4ff : 0xffffff); // blue = blocked
      flash.sprite.position.set(x, y, z);
      flash.sprite.material.rotation = next * 0.7;
      flash.sprite.visible = true;
    },
    // A ring of dust where a body hits the floor. power: 1 = a normal fall.
    dust(x, z, power) {
      for (let i = 0; i < 12 + power * 14; i++) {
        const angle = Math.random() * Math.PI * 2, fast = some(0.5, 2.4) * power;
        grains.add(x + Math.cos(angle) * 0.2, some(0.03, 0.15), z + Math.sin(angle) * 0.2, {
          speed: [Math.cos(angle) * fast, some(0.1, 0.8) * power, Math.sin(angle) * fast], seconds: some(0.6, 1.5), size: some(0.2, 0.42), grow: 0.45, slow: 3.2, tone: Math.random() < 0.5 ? 0xc79a78 : 0xa87c62, strength: 0.34,
        });
      }
    },
    // One glowing bit that floats up, while a giant animal comes or goes.
    ember(x, y, z, tone) {
      grains.add(x + some(-0.3, 0.3), y + some(-0.3, 0.3), z + some(-0.3, 0.3), { speed: [some(-0.4, 0.4), some(0.5, 1.8), some(-0.4, 0.4)], seconds: some(0.5, 1.2), size: some(0.05, 0.14), slow: 0.6, tone, strength: 0.9 });
    },
    // Bright sparks that fly on in the direction of the hit (aimX, aimZ).
    sparks(x, y, z, aimX, aimZ, count, colour = 0xffc061) {
      for (let i = 0; i < count; i++) {
        const fast = some(0.6, 4.5);
        grains.add(x, y, z, { speed: [aimX * fast + some(-1.6, 1.6), some(-0.6, 3), aimZ * fast + some(-1.6, 1.6)], seconds: some(0.3, 0.8), size: some(0.03, 0.075), fall: 7, slow: 0.8, tone: Math.random() < 0.4 ? 0xffffff : colour, strength: 1 });
      }
    },
    resize(pixels, fov) { grains.screen.value = pixels / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))); },
    toggleBoxes() { showing = !showing; },
    update(fight, delta) {
      grains.update(delta);
      for (const flash of flashes) {
        flash.age += delta;
        const life = flash.age / FLASH_TIME;
        if (life >= 1) { flash.sprite.visible = false; continue; }
        flash.sprite.scale.setScalar(flash.size * (0.6 + life * 0.8));
        flash.sprite.material.opacity = 1 - life * life;
      }
      fight.fighters.forEach((fighter, i) => {
        place(boxes[i].body, fighter, bodyBox(fighter));
        place(boxes[i].attack, fighter, attackBox(fighter));
      });
    },
  };
}
