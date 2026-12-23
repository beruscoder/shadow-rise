// Checks that feet step and never slide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './play-fight.js';

for (const every of [1, 3]) test(`after a walk the feet step into the stance and never slide (${60 / every} pictures a second)`, () => {
  const last = {}; let slid = 0, rested = 0;
  play(150, (f) => ({ left: f > 10 && f < 47 }), (frame, place, fight) => {
    for (const s of ['footF', 'footB']) {
      const at = place(0, s);
      if (frame > 66 && last[s] && at.y < 0.075 && last[s].y < 0.075) slid = Math.max(slid, Math.hypot(at.x - last[s].x, at.z - last[s].z));
      last[s] = at;
    }
    if (frame > 66) rested++;
  }, every);
  assert.ok(rested > 5 && slid < 0.03, `slid ${slid.toFixed(3)}`);
});
