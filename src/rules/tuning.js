// Every number that decides how the fight feels. Change one, save, and the game page reloads.
// Distances are metres, speeds are metres per second, and times are frames (60 frames = 1 second).
export const tuning = {
  // Walking
  walkForward: 2.4,    // speed towards the enemy
  walkBack: 1.9,       // speed away from the enemy
  walkSide: 2.1,       // speed when circling around the enemy (inside or outside)
  walkGrip: 30,        // how quickly a walk starts and stops (higher = snappier, lower = heavier)

  // Crawling (hold crouch and walk)
  crawlForward: 1.15,  // speed towards the enemy
  crawlBack: 0.95,     // speed away from the enemy
  crawlSide: 1.05,     // speed when crawling around the enemy
  crawlNear: 0.85,     // how close he can crawl to the enemy, because his head is far in front
  crawlDown: 8,        // frames before he is all the way down. Until then he is only as low as a crouch
  crawlTall: 0.9,      // height of the body that can be hit: only low kicks reach it

  // Dodge roll
  rollSpeed: 4.4,      // speed of the roll (higher = further)
  rollGrip: 60,        // how quickly it gets up to speed
  rollMove: 23,        // frames of rolling
  rollTime: 32,        // frames until you can do something else. The part after rollMove is when the enemy can punish you
  rollSafeFrom: 3,     // from this frame of the roll nothing can hit you...
  rollSafeUntil: 16,   // ...until this one (further apart = easier to dodge)
  rollRest: 24,        // frames to wait after a roll before the next one
  rollTall: 0.85,      // height of the body that can be hit while rolling

  // Jumping
  jumpPower: 6.6,      // upward speed at take-off (higher = higher jump)
  gravity: 18,         // how hard the ground pulls back (higher = shorter, heavier jump)
  jumpForward: 2.9,    // sideways speed of a jump towards the enemy
  jumpBack: 2.4,       // sideways speed of a jump away from the enemy
  jumpSide: 3.1,       // speed of a side jump (inside or outside). It curves around the enemy
  jumpSidePower: 4.9,  // upward speed of a side jump: lower and quicker than a normal jump
  jumpStart: 4,        // frames of bending the knees before leaving the ground
  landing: 5,          // frames of soft landing before you can move again

  // Hitting
  rememberPress: 12,   // a button pressed this many frames too early still counts
  chainWait: 2,        // frames after a hit could land before the next move of a chain may start
  hurtGrip: 11,        // how quickly a pushed-back fighter stops sliding (lower = slides further)
  airHitUp: 2.6,       // upward speed given to a fighter who is hit in the air
  bodyHalf: 0.22,      // half the width of the body that can be hit
  attackWide: 0.1,     // how far to each side a straight attack still hits (higher = harder to step out of the way)
  standTall: 1.75,     // height of the body that can be hit when standing
  crouchTall: 1.35,    // and when crouching: high punches pass over

  // Rounds
  roundSeconds: 300,   // time for each round (300 = 5 minutes). If it runs out, the player loses the round
  roundsToWin: 2,      // rounds you must win to win the whole fight
  readyTime: 90,       // frames that "Round 1" is shown before anyone can move
  roundEndTime: 270,   // frames between the end of a round and the next one

  // Health and blocking
  health: 350,         // health at the start of a fight (higher = longer fights)
  blockedDamage: 0.2,  // how much of the damage still gets through a block (0 = none, 1 = all)
  blockedPush: 0.5,    // how much of the push still gets through a block
  blockStun: 14,       // frames you cannot move after blocking a hit

  // Energy
  energyFull: 100,     // a full bar. What each energy move costs is in moves.js
  energyPerDamage: 1,  // energy gained for each point of damage you do (blocked hits do less, so they give less)
  energyWhenHurt: 0.5, // energy gained for each point of damage you take
  sceneApart: 1.35,    // distance between the fighters during the scene of an energy move

  // Booster (once per round)
  boostTime: 300,      // frames it lasts (300 = 5 seconds). The clock stops during the scene of an energy move
  boostDamage: 1.4,    // how much harder every hit is (1 = no change)
  boostSpeed: 1.3,     // how much faster he walks, crawls and rolls
  boostStart: 18,      // frames of powering up before it begins. A hit during these stops it, but then he can try again
  boostPose: 32,       // frames until he can move again

  // Space
  arenaHalf: 8,        // distance from the middle of the arena to the left and right edge
  arenaDeep: 4,        // distance from the middle to the inside and outside edge
  mostApart: 5.5,      // the fighters can never be further from each other than this, so both stay in the picture
  startApart: 2.4,     // distance between the fighters at the start
  bodyWidth: 0.56,     // how close two fighters can stand
  jumpOverHeight: 0.95, // feet this high can pass over a standing enemy
  crouchOverHeight: 0.6, // feet this high can pass over a crouching enemy
  turnEase: 4,         // how quickly the view turns to keep both fighters side by side (0 = never turns)
  turnMost: 2.8,       // the fastest it may turn (lower = calmer)
  pushSpeed: 5,        // how fast overlapping fighters slide apart
};

// ---- The computer's brain (brain.js). It presses the same buttons as you, so it hits exactly as hard as you do on every level.
// A chance goes from 0 (never) to 1 (always).
export const levels = {
  //                easy: slow and forgiving   normal: a fair fight   hard: punishes mistakes
  easy:   { reaction: 30, defend: 0.3,  wrong: 0.35, guess: 0.06, punish: 0.2, combo: 0.35, rest: 75, special: 0.25, lively: 0.3 },
  normal: { reaction: 20, defend: 0.55, wrong: 0.2,  guess: 0.15, punish: 0.4, combo: 0.5,  rest: 56, special: 0.4, lively: 1 },
  hard:   { reaction: 12, defend: 0.85, wrong: 0.07, guess: 0.35, punish: 0.85, combo: 0.9, rest: 22, special: 0.8, lively: 1 },
  // reaction: frames before it notices what you do (20 = a third of a second, like a person). Lower = harder
  // defend:   chance that it defends against an attack it has noticed
  // wrong:    chance that it then blocks at the wrong height
  // guess:    chance that it holds up a block just in case, while it waits near you
  // punish:   chance that it hits back when you miss
  // combo:    chance that it goes on with a combo after a hit
  // rest:     frames it waits between two attacks, about. Higher = easier
  // special:  chance that it takes a good moment for the energy move
  // lively:   how much it circles, steps back and rolls between attacks (1 = as much as it likes). Lower = easier to hit
};

// How each opponent likes to fight. The numbers in walk, defence and attacks are shares: twice as high = twice as often.
export const brains = {
  viking: { // slow and heavy: walks straight at you and swings hard
    walk: { forward: 6, around: 2, back: 0.6, wait: 1.5 },  // what he does between attacks (roll is possible too)
    pace: 1.15,          // how long he waits between attacks (1 = as long as the level says, higher = longer)
    keep: 1.15,          // the distance he likes to keep between attacks, in metres (a kick reaches about 1.3)
    // How much more or less than the level says (1 = the same, 2 = twice as often):
    defend: 1,           // defending against an attack he notices
    guard: 1,            // holding up a block just in case
    punish: 1,           // hitting back when you miss
    defence: { block: 6, back: 1.5, roll: 0.5 },            // how he answers an attack
    attacks: { punch: 3, kick: 3, lowPunch: 2, lowKick: 1.5 }, // lowPunch and lowKick are done crouching
    boostBelow: 0.6,     // uses the booster when his health is below this part of the full bar
    saves: 0.35,         // chance that he saves a half-full energy bar for the full energy move
  },
  samurai: { // patient: waits for your mistake, then hits
    walk: { forward: 3, around: 3, back: 1.5, wait: 4 },
    pace: 1.5, keep: 1.4, defend: 1.2, guard: 0.8, punish: 2,
    defence: { block: 5, back: 4, roll: 0.5 },
    attacks: { punch: 3, kick: 3, lowPunch: 1.5, lowKick: 1.5 },
    boostBelow: 0.4, saves: 0.6,
  },
  archer: { // keeps away from you and kicks from as far as possible
    walk: { forward: 2, around: 3, back: 8, wait: 0.5, roll: 1.2 },
    pace: 1.3, keep: 2.3, defend: 1.1, guard: 0.6, punish: 1,
    defence: { block: 2, back: 5, roll: 1.5 },
    attacks: { punch: 0.7, kick: 5, lowPunch: 0.2, lowKick: 3.5 },
    boostBelow: 0.5, saves: 0.3,
  },
  mirror: { // fast: circles and rolls around you, with quick punches
    walk: { forward: 4, around: 7, back: 1, wait: 0.3, roll: 2.2 },
    pace: 1.1, keep: 1.3, defend: 1.1, guard: 0.4, punish: 1.1,
    defence: { block: 1.5, back: 1, roll: 6 },
    attacks: { punch: 5, kick: 2, lowPunch: 1.5, lowKick: 1.5 },
    boostBelow: 0.7, saves: 0.3,
  },
  jaguar: { // wild: attacks all the time, often low, and hardly ever waits behind a block
    walk: { forward: 8, around: 2.5, back: 0.3, wait: 0.2 },
    pace: 0.6, keep: 0.95, defend: 0.95, guard: 0.3, punish: 1.1,
    defence: { block: 2, back: 0.5, roll: 2 },
    attacks: { punch: 2.5, kick: 2, lowPunch: 3, lowKick: 4 },
    boostBelow: 0.8, saves: 0.1,
  },
  spartan: { // a wall: stands behind a block, then hits back
    walk: { forward: 5, around: 1, back: 0.5, wait: 3 },
    pace: 1.1, keep: 1.15, defend: 1.25, guard: 2.5, punish: 1.5,
    defence: { block: 10, back: 0.3, roll: 0.2 },
    attacks: { punch: 4, kick: 3, lowPunch: 1.5, lowKick: 1 },
    boostBelow: 0.4, saves: 0.5,
  },
};
