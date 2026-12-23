// Things drawn on top of the fight: a flash where a hit lands, and boxes that show the hit rules.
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

export function createEffects(scene) {
  const picture = starPicture();
  const flashes = Array.from({ length: 4 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, age: 0, size: 1 };
  });
  let next = 0;

  const outline = (colour) => {
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: colour, depthTest: false }));
    lines.renderOrder = 5;
    lines.visible = false;
    scene.add(lines);
    return lines;
  };
  const boxes = [0, 1].map(() => ({ body: outline(0x7dffb0), attack: outline(0xff4030) }));
  let showing = false;
  const place = (lines, box) => {
    lines.visible = Boolean(showing && box);
    if (!lines.visible) return;
    lines.position.set((box.left + box.right) / 2, (box.low + box.high) / 2, 0);
    lines.scale.set(box.right - box.left, box.high - box.low, 1);
  };

  return {
    hit({ x, y, move, blocked }) {
      const flash = flashes[next++ % flashes.length];
      flash.age = 0;
      flash.size = 0.45 + MOVES[move].damage * (blocked ? 0.005 : 0.03); // stronger hits flash bigger, blocked ones stay small
      flash.sprite.material.color.set(blocked ? 0x8fc4ff : 0xffffff); // blue = blocked
      flash.sprite.position.set(x, y, 0.15);
      flash.sprite.material.rotation = next * 0.7;
      flash.sprite.visible = true;
    },
    toggleBoxes() { showing = !showing; },
    update(fight, delta) {
      for (const flash of flashes) {
        flash.age += delta;
        const life = flash.age / FLASH_TIME;
        if (life >= 1) { flash.sprite.visible = false; continue; }
        flash.sprite.scale.setScalar(flash.size * (0.6 + life * 0.8));
        flash.sprite.material.opacity = 1 - life * life;
      }
      fight.fighters.forEach((fighter, i) => {
        place(boxes[i].body, bodyBox(fighter));
        place(boxes[i].attack, attackBox(fighter));
      });
    },
  };
}
