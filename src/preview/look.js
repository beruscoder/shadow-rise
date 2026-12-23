// How things look: fighter materials, lights, arena and sky.
import * as THREE from 'three';
import { settings } from './settings.js';

// Shared by every fighter material, so one change affects the whole body.
export const glow = {
  power: { value: 0 },   // 0 = off, 1 = full power
  colour: { value: new THREE.Color() },
  flat: { value: 0 },    // 1 = flat shadow look
};

function fighterMaterial(colour, glow, options) {
  const material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.62, metalness: 0.05, ...options });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uPower: glow.power, uGlow: glow.colour, uFlat: glow.flat,
      uShadow: { value: new THREE.Color(settings.shadowColour) },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uPower, uFlat; uniform vec3 uGlow, uShadow;`)
      .replace('#include <opaque_fragment>', `
        float edge = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        outgoingLight = mix(outgoingLight, uShadow, uFlat);
        outgoingLight += uGlow * uPower * (2.2 * pow(edge, 2.6) + 0.05);
        #include <opaque_fragment>`);
  };
  return material;
}

// own: pass a separate glow to let one fighter light up without the other.
export const createMaterials = (cloth = settings.clothColour, own = glow) => ({
  body: fighterMaterial(settings.bodyColour, own),
  cloth: fighterMaterial(cloth, own),
  // For the dressed characters, whose colours are painted on the shape itself.
  skin: fighterMaterial(0xffffff, own, { vertexColors: true }),
  clothSide: fighterMaterial(0xffffff, own, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }),
});

// size 1 fits one fighter; the game uses a bigger arena.
export function createArena(scene, size = 1) {
  scene.background = sunset();

  const sun = new THREE.DirectionalLight(0xffb066, 5); // behind the fighter: bright edges, long shadow
  sun.position.set(-2.5, 4, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3 * size, right: 3 * size, top: 3, bottom: -3, near: 1, far: 12 * size });
  sun.shadow.normalBias = 0.02;
  const front = new THREE.DirectionalLight(0x9fb4ff, 1.5); // soft cool light on the side we see
  front.position.set(3, 3, 5);
  const air = new THREE.HemisphereLight(0xffb48a, 0x2a1420, 0.9);

  const stone = new THREE.MeshStandardMaterial({ color: 0x6b4a4a, roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.4 * size, 3.2 * size, 0.5, 64), stone);
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  const rings = [1.5, 3.1].map((radius) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * size, radius * size + 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x2c1a20 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    ring.receiveShadow = true;
    return ring;
  });
  scene.add(sun, front, air, floor, ...rings);
}

// Crops the sky picture to fit the window instead of stretching it.
export function fitSky(scene, aspect) {
  const fit = aspect / (1600 / 900);
  scene.background.repeat.set(Math.min(fit, 1), Math.min(1 / fit, 1));
  scene.background.offset.set((1 - scene.background.repeat.x) / 2, (1 - scene.background.repeat.y) / 2);
}

function sunset() {
  const c = document.createElement('canvas');
  c.width = 1600; c.height = 900;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#54273f'); sky.addColorStop(0.5, '#c65a45'); sky.addColorStop(1, '#ffc77d');
  g.fillStyle = sky; g.fillRect(0, 0, 1600, 900);
  g.fillStyle = '#ffe9bd'; g.beginPath(); g.arc(800, 330, 150, 0, 7); g.fill();
  [['#d9775a', 500, 46, 0.006], ['#a94f4b', 555, 34, 0.010], ['#743643', 605, 22, 0.017]].forEach(([colour, y, tall, wide], n) => {
    g.fillStyle = colour; g.beginPath(); g.moveTo(0, 900);
    for (let x = 0; x <= 1600; x += 8) g.lineTo(x, y - tall * (Math.sin(x * wide + n * 2) + 0.5 * Math.sin(x * wide * 2.3 + n)));
    g.lineTo(1600, 900); g.fill();
  });
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
