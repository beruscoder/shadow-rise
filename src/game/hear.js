// Decides which sounds belong to what happens in the fight. It only looks at the fight and never changes it.
// It makes no sound itself (sounds.js does), so it can be tested without a loudspeaker.
import { MOVES, plainMove } from '../rules/moves.js';
import { tuning } from '../rules/tuning.js';

const STEP = 0.72;       // metres between two footsteps
const AIR = 6;           // frames before a hit can land that you hear the arm or leg swing
const CALL = 62;         // frames before its first strike that you hear the giant ending
const LAST_SECONDS = 10; // the timer ticks for this long at the end
const RESULT = 95;       // frames after the end of the whole fight before the drums or the gong
const WEAPON = { heavy: 'heavy', bow: 'bow' }; // which strike a weapon makes; all others are blades

export function createEar() {
  let fight = null, before = [], phase = null;
  const picture = ({ action, frame, x, z }) => ({ action, frame, x, z });

  // Call this once after every frame of the match. looks: for each fighter { weapon, ending }: the kind of weapon, and what ends his knockouts.
  // Gives back a list of { name, loud, x, z }. The names are in sound-recipes.js; x and z say where it comes from (left out = everywhere).
  function hear(match, looks) {
    const heard = [];
    if (match.fight !== fight) { fight = match.fight; before = fight.fighters.map((f) => ({ ...picture(f), walked: STEP * 0.6 })); phase = null; }
    const fresh = match.phase !== phase;
    phase = match.phase;
    if (fresh && phase === 'ready') heard.push({ name: 'round', loud: 1 });
    if (fresh && phase === 'fight') heard.push({ name: 'fight', loud: 1 });
    if (phase === 'over' && match.frame === RESULT) heard.push({ name: match.winner === 0 ? 'win' : 'lose', loud: 1 });
    if (phase === 'fight' && match.timeLeft > 0 && match.timeLeft <= LAST_SECONDS * 60 && match.timeLeft % 60 === 0) heard.push({ name: 'tick', loud: 1 });

    fight.fighters.forEach((fighter, i) => {
      const was = before[i], { action, frame, x, z } = fighter, began = action !== was.action || frame < was.frame;
      const say = (name, loud = 1) => heard.push({ name, loud, x, z });
      const at = (when) => (began ? frame >= when && when >= 0 : was.frame < when && frame >= when); // true once, also when he has to stand still for a while
      let walked = was.walked;
      if (['walk', 'crawl'].includes(action)) {
        walked += Math.hypot(x - was.x, z - was.z);
        if (walked >= STEP) { walked = 0; say('step', action === 'walk' ? 1 : 0.5); }
      } else if (action === 'idle') walked = STEP * 0.6; // the first step comes soon
      if (began) {
        if (action === 'air') say('jump');
        if (action === 'landing') say('land');
        if (action === 'roll') say('roll');
      }
      if (action === 'boost' && at(tuning.boostStart)) say('boost');
      if (action === 'attack') {
        const { start, intro = 0, cost } = MOVES[fighter.move];
        if (cost && began) { say('draw'); say(intro > 45 ? 'chargeFull' : 'charge'); }
        if (at(start - AIR)) say(cost ? 'weaponAir' : /kick|roundhouse/i.test(plainMove(fighter.move)) ? 'kickAir' : 'punchAir');
      }
      if (action === 'scene') {
        const first = MOVES[fighter.move].scene.hits.find((hit) => hit.spirit);
        if (first && at(Math.max(first.at - CALL, 1))) say(looks[i].ending);
      }
      before[i] = { ...picture(fighter), walked };
    });

    for (const event of fight.events) {
      const { x, z } = event, { damage, cost, scene } = MOVES[event.move], say = (name, loud = 1) => heard.push({ name, loud, x, z });
      const strike = event.strike && scene.hits[event.strike - 1];
      if (event.blocked) say('blocked', cost ? 1.3 : 1);
      if (strike?.spirit) { say('stomp', 1.2); say('hitHeavy'); } else if (cost) {
        say(WEAPON[looks[event.by].weapon] ?? 'slash', event.blocked ? 0.5 : event.last ? 1.25 : 1);
        if (!event.blocked) say(event.last ? 'hitHeavy' : 'hitMiddle', 0.8);
      } else if (!event.blocked) say(damage <= 5 ? 'hitLight' : damage < 20 ? 'hitMiddle' : 'hitHeavy');
      if (event.healed) say('heal');
      if (!event.blocked && fight.over && !fight.over.timeUp) heard.push({ name: 'knockout', loud: 1 });
    }
    return heard;
  }
  return { hear };
}
