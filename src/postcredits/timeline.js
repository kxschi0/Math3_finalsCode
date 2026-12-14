// Post-credits stinger: CARDIO IS MATH. 390 frames (13 s) at 30 fps.
export const DURATION = 390;
export const GAP = 30; // black pause between the main end card and the stinger

export const CUT = { clock: 45, snap: 75, react: 135, duo: 225, black: 366 };

// [from, to, who, text]
export const SUBS = [
  [18, 72, "teacher", "Sampung segundo na lang!"],
  [84, 134, "pia", "Huss! Huss! Huss!"],
  [232, 282, "renz", "…Palagi ba siyang ganyan?"],
  [292, 362, "kiko", "Cardio ang Gaussian elimination, pre."],
];

// No ambience or pencil recording exists in public/audio/. To add them: [from, "file.wav", length, volume]
export const AUDIO = [];
