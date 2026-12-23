// Numbers you can safely change. Save the file and the page reloads.
export const settings = {
  blendTime: 0.15,      // seconds to blend from one move into the next
  loopPause: 0.6,       // seconds to wait before a punch, kick or fall repeats
  fighterHeight: 1.8,   // metres

  bodyColour: 0x25232e,   // the fighter in the 3D look
  clothColour: 0x8e1f2b,  // headband and belt
  shadowColour: 0x050304, // the fighter in the flat shadow look
  cameraAngle: 28,        // degrees the camera starts turned to the side (0 = flat side view)

  powers: {               // glow colours in power mode
    Fire: 0xff6a1a,
    Lightning: 0x4db8ff,
    Shadow: 0xa64dff,
  },
  auraSparks: 90,         // sparks per second around the body
  strikeSparks: 40,       // sparks per metre a fast fist or foot travels
  strikeSpeed: 3,         // metres per second before a fist or foot leaves a trail
};
