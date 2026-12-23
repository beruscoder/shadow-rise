// Every number that decides how the fight feels. Change one, save, and the game page reloads.
// Distances are metres, speeds are metres per second, and times are frames (60 frames = 1 second).
export const tuning = {
  // Walking
  walkForward: 2.4,    // speed towards the enemy
  walkBack: 1.9,       // speed away from the enemy
  walkGrip: 30,        // how quickly a walk starts and stops (higher = snappier, lower = heavier)

  // Jumping
  jumpPower: 6.6,      // upward speed at take-off (higher = higher jump)
  gravity: 18,         // how hard the ground pulls back (higher = shorter, heavier jump)
  jumpForward: 2.9,    // sideways speed of a jump towards the enemy
  jumpBack: 2.4,       // sideways speed of a jump away from the enemy
  jumpStart: 4,        // frames of bending the knees before leaving the ground
  landing: 5,          // frames of soft landing before you can move again

  // Hitting
  rememberPress: 12,   // a button pressed this many frames too early still counts
  chainWait: 2,        // frames after a hit could land before the next move of a chain may start
  hurtGrip: 11,        // how quickly a pushed-back fighter stops sliding (lower = slides further)
  airHitUp: 2.6,       // upward speed given to a fighter who is hit in the air
  bodyHalf: 0.22,      // half the width of the body that can be hit
  standTall: 1.75,     // height of the body that can be hit when standing
  crouchTall: 1.35,    // and when crouching: high punches pass over

  // Rounds
  roundSeconds: 300,   // time for each round (300 = 5 minutes). If it runs out, the player loses the round
  roundsToWin: 2,      // rounds you must win to win the whole fight
  readyTime: 90,       // frames that "Round 1" is shown before anyone can move
  roundEndTime: 210,   // frames between the end of a round and the next one

  // Health and blocking
  health: 200,         // health at the start of a fight (higher = longer fights)
  blockedDamage: 0.2,  // how much of the damage still gets through a block (0 = none, 1 = all)
  blockedPush: 0.5,    // how much of the push still gets through a block
  blockStun: 14,       // frames you cannot move after blocking a hit

  // Energy
  energyFull: 100,     // a full bar. What each energy move costs is in moves.js
  energyPerDamage: 1,  // energy gained for each point of damage you do (blocked hits do less, so they give less)
  energyWhenHurt: 0.5, // energy gained for each point of damage you take

  // Space
  arenaHalf: 3.8,      // distance from the middle of the arena to each edge
  startApart: 2.4,     // distance between the fighters at the start
  bodyWidth: 0.56,     // how close two fighters can stand
  jumpOverHeight: 0.95, // feet this high can pass over a standing enemy
  crouchOverHeight: 0.6, // feet this high can pass over a crouching enemy
  pushSpeed: 5,        // how fast overlapping fighters slide apart
};
