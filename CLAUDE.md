# Shadow Rise

A side-view browser fighting game with black silhouette fighters. The full idea, move rules and build phases are in `GAME_PLAN.md`. Read it before starting a feature.

## Working with the user

- The user is new to both games and coding. Use simple English and explain any new word in one line.
- The user directs and play-tests; Claude writes the code. Claude cannot feel the game, so ask what felt wrong instead of claiming it feels good.
- Build one feature at a time. For anything big, give a short plan before coding.
- After each feature, say which keys to press, what to test, and which numbers the user can change.
- Leave working features alone unless the request needs them changed.
- Commit only when the user asks. "Save this version" means commit. "Go back to the last good version" means return to the last commit: first say which uncommitted work would be lost.

## Technology

- Plain JavaScript (ES modules) and Three.js. No TypeScript, Rust or game engine.
- It must run in Chrome on Linux Mint with 7.5 GB RAM and an RTX 3050 4 GB. The desktop uses the weaker Intel graphics by default, so keep scenes light.
- Disk space is limited. Ask before adding large packages, models or tools.

## Code rules

- **Fight rules stay separate from drawing.** Rules code must not import Three.js or touch the page, the clock or the keyboard. It must run in Node without graphics, because AI training will use it later.
- The rules run at a fixed 60 steps per second. Move timings are whole numbers of frames.
- Any randomness in the rules comes from a seeded generator, so a fight can be replayed exactly.
- Hits are decided by hitboxes and hurtboxes in the rules, never by the animation.
- Players, coded enemies and AI all control a fighter through the same set of inputs.
- Keep all tuning numbers (damage, speed, frames, knockback, jump, gravity) in one commented file.
- Moves are data, not special code. Every created move goes through the same points checker, whether a player or an AI made it.
- Test the fight rules and the points checker with Node's built-in test runner.

## AI and safety

- The game must be fully playable without an AI key or a language model.
- Never put an API key in the code, Git or logs. Never ask the user to paste a key into chat.
- Treat AI output as untrusted: check it against the rules before using it.
- Do not use Claude's outputs as training data for the game's own language model. Use an open model whose licence allows it.

## Art and animation

- Use original names, story and art. Never use files taken from Shadow Fight.
- Mixamo animations may be used inside the game, but not shared as separate downloads or used to train AI. Check Adobe's current terms before release or before putting the files in a public repository.
- The user signs in to Mixamo and downloads the files themselves.
