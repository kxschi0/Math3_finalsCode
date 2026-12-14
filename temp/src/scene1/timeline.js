// Every Scene 1 timing lives here (frames at 30 fps).
export const DURATION = 960;
export const T = {
  cut: 30, display: 45, lights: 225, rush: 250, houses: [240, 300], reveal: [300, 400],
  interrupt: 522, dutch: 570, freeze: 600, wipe: 870, title: 894,
};

export const SUBS = [
  [45, 135, "WEE-OOO! WEE-OOO! IMPOSSIBLE. IMPOSSIBLE."],
  [140, 300, "Sa bayang ito, walang nagsisinungaling. Kasi bawat sinasabi mo, nagiging equation."],
  [330, 390, "Nawawala ang Leading One!"],
  [395, 482, "At tingnan n’yo kung sino ang nakatayo mismo sa tabi nito…"],
  [487, 522, "Teka, kaya kong magpaliwa—"],
  [522, 570, "IKAW! IKAW! IKAW!"],
  [612, 728, "Iyon ang gabing naging pangunahing suspek ng buong bayan ang bagong dating."],
  [732, 868, "At walang sinuman ang nag-isip na tanungin kung ano ba talaga ang dini-detect ng siren."],
];

// Voice recordings. Put files in public/audio/ and replace null with the file name.
export const VOICES = [
  [45, null], // robot: WEE-OOO... IMPOSSIBLE
  [140, null], // narrator, first line
  [330, null], // townsperson 1
  [395, null], // townsperson 2
  [487, null], // Renz (cut the recording off mid-word)
  [522, null], // townsfolk: IKAW x3
  [612, null], // narrator, second line
  [732, null], // narrator, last sentence
];
