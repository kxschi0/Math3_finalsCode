// Every Scene 2 timing lives here (frames at 30 fps). Local hall coordinates:
// hall.gltf is shifted by (-499.3, 0, -10.4), so the Town Board face is at z = 9.0,
// the podium at (-9.3, 3.6), the card table at x 2..9, the cell at x 14..22.
export const FPS = 30;

// true  = core screenplay beats 1-11 plus the Final Production Plan's remaining Scene 2 beats
//         (envelope/Jordan block, Jordan's x-y-z line, board system, augmented matrix, Renz, TAHIMIK)
// false = only beats 1-11 from the Scene 2 brief
export const INCLUDE_PLAN_TAIL = true;
export const CORE_END = 1400;
export const FULL_END = 1930;
export const DURATION = INCLUDE_PLAN_TAIL ? FULL_END : CORE_END;

export const T = {
  cut: 120,            // exterior establishing -> interior
  printUp: 1255, printDown: 1425,
  walkIn: [1400, 1445], block: [1440, 1500], jordanOut: [1590, 1635],
  sys: 1630, line: [1700, 1735], matrix: 1735,
};

// [start, end, speaker]  (voice recordings still to come: these are estimated read times)
export const LINES = [
  [270, 570, "augie"],
  [585, 645, "kiko"],
  [655, 1025, "pia"],
  [1040, 1255, "augie"],
  [1315, 1395, "augie"],
  [1500, 1630, "jordan"],
  [1820, 1885, "renz"],
  [1885, 1925, "crowd"],
];

// Subtitles: max two lines, bottom centre, never longer than ~70 characters.
export const SUBS = [
  [270, 360, "Katahimikan! Sa bayang ito, hindi tayo basta-basta nag-aakusa."],
  [360, 450, "Nagko-compute tayo. Bawat suspek ay nagsumite ng sealed alibi card,"],
  [450, 510, "isang equation tungkol sa mga secret number"],
  [510, 570, "ng tatlong taong malapit sa plaza kagabi."],
  [585, 645, "Teka, may secret number pala?"],
  [655, 730, "Lahat ng tao rito ay may sariling number"],
  [730, 790, "mula pa noong ipinanganak sila."],
  [790, 865, "Hindi mo puwedeng sabihin nang direkta ang number mo,"],
  [865, 935, "pero puwede kang gumawa ng equations tungkol dito."],
  [935, 980, "At nire-record ng pedestal ang secret number"],
  [980, 1025, "ng huling taong humawak sa Leading One."],
  [1040, 1110, "Tatlong card ang nasa Vault: kay Renz, kay Tito,"],
  [1110, 1175, "at ang gate log ng barangay. Lahat sealed."],
  [1175, 1255, "Walang makakabasa kundi ang Row Reducer."],
  [1315, 1395, "Kung sino ang may number 3, siya ang magnanakaw."],
  [1500, 1565, "Gawin nating x ang number ni Renz,"],
  [1565, 1630, "y ang kay Tito, at z ang sa akin."],
  [1820, 1885, "Mayor, kagabi may nakita akong taong may dalang—"],
  [1885, 1925, "TAHIMIK!"],
].filter(([a]) => a < DURATION);

// Voice files go in public/audio/. Replace null with the file name.
export const VOICES = LINES.map(([a]) => [a, null]);

// Camera: [from, to, pos0, look0, fov0, pos1, look1, fov1]
export const SHOTS = [
  [0, 120, [-26, 4.5, -66], [2, 9, -32], 42, [-16, 6.5, -60], [4, 9.5, -32], 40],          // establishing, morning light on facade
  [120, 210, [0.7, 2.6, -12], [0.7, 4.3, 9], 62, [0.7, 5.8, -10.5], [0.7, 9.3, 9], 58],     // tilt up: Town Board reveal
  [210, 270, [3.5, 5.2, -19], [-5, 5.5, 6], 50, [2.2, 5.0, -17], [-6, 5.5, 6], 50],         // hall wide: Mayor, Jordan, crowd
  [270, 345, [-5.4, 3.4, -1.5], [-9.3, 7, 5.9], 38, [-6.4, 3.9, -0.2], [-9.3, 7, 5.9], 38], // Mayor podium, low angle
  [345, 420, [-5.6, 6.4, -15.6], [-9.2, 6.9, 6], 28, [-5.9, 6.4, -14.6], [-9.2, 6.9, 6], 28], // over crowd shoulder to Mayor
  [420, 480, [3, 4, -0.6], [6.2, 5, 6.8], 36, [3.6, 4.3, 0.2], [6.2, 5, 6.8], 36],          // Jordan, chalk hands
  [480, 525, [-2.4, 6, -1], [-2.3, 5.6, -9.4], 44, [-2.3, 5.9, -2], [-2.3, 5.6, -9.4], 42], // Pia + Kiko two-shot
  [525, 585, [9, 6, -8], [20.3, 5, -3.4], 27, [10, 5.9, -7.2], [20.3, 5, -3.4], 25],        // Renz through the cell bars
  [585, 645, [0.6, 6, -5], [-1.4, 5.6, -9.8], 26, [0.2, 6, -5.6], [-1.4, 5.6, -9.8], 24],   // Kiko whisper close-up
  [645, 760, [1.2, 6.2, -13.6], [-3.3, 5.7, -9], 30, [0.6, 6.1, -13], [-3.3, 5.7, -9], 28], // over Kiko's shoulder to Pia
  [760, 835, [11, 6, 4], [20.3, 5, -3.4], 30, [11.5, 5.9, 3], [20.3, 5, -3.4], 28],         // Renz, second angle
  [835, 905, [0.4, 5.9, -4], [-1.4, 5.6, -9.8], 28, [0.8, 5.8, -4.6], [-1.4, 5.6, -9.8], 28], // Kiko reaction
  [905, 1025, [-6.6, 6, -5.4], [-3.4, 5.6, -9.1], 27, [-6.1, 5.9, -5.8], [-3.4, 5.6, -9.1], 25], // Pia close-up
  [1025, 1100, [-0.5, 4.4, 0.2], [-9.3, 6.8, 5.9], 34, [-1.8, 4.8, 0.6], [-9.3, 6.8, 5.9], 34], // Mayor, side profile
  [1100, 1170, [-5.6, 6.1, -4.8], [-3.5, 5.7, -9.1], 26, [-5.1, 6, -5.2], [-3.5, 5.7, -9.1], 26], // Pia skeptical
  [1170, 1255, [5.4, 6.4, -0.8], [5.4, 4.4, 3.1], 36, [5.4, 5.9, 0.2], [5.4, 4.4, 3.1], 32], // INSERT: three sealed envelopes
  [1255, 1315, [-4.6, 3.8, -1.4], [-8, 6.5, 4], 38, [-5.2, 4.3, -0.6], [-8, 6.5, 4], 38],   // Mayor raises the printout
  [1315, 1400, [-7.2, 6.9, -2.3], [-7.2, 6.9, 3.3], 48, [-7.2, 6.9, -1.9], [-7.2, 6.9, 3.3], 46], // PRINTOUT close-up
  [1400, 1440, [-4.5, 4.6, -7], [5, 5, 3], 42, [-3.5, 4.7, -6], [5, 5, 3], 42],             // Jordan steps toward the cards
  [1440, 1500, [5.6, 6.0, -3.4], [5.5, 4.8, 3.1], 40, [5.6, 6.0, -3.0], [5.5, 4.8, 3.1], 40], // OTS behind Jordan: body blocks cards
  [1500, 1590, [8.5, 6.2, -3], [5.5, 5.6, 0.9], 30, [8.0, 6.1, -2.4], [5.5, 5.6, 0.9], 30],  // Jordan, calm and helpful
  [1590, 1630, [0.7, 6.2, -6], [0.7, 7.8, 9], 58, [0.7, 7, -5.4], [0.7, 7.8, 9], 56],       // board comes into view
  [1630, 1740, [0.7, 10.5, -5.4], [0.7, 11, 9], 60, [0.7, 10.6, -4.9], [0.7, 11, 9], 60],   // board: system + the Line
  [1740, 1820, [0.7, 9.8, -5], [0.7, 10, 9], 60, [0.7, 8.2, -5], [0.7, 7, 9], 60],          // tilt to AUGMENTED MATRIX
  [1820, 1885, [9.2, 6, -7.6], [20.3, 5, -3.4], 26, [10.2, 5.9, -7], [20.3, 5, -3.4], 26],  // Renz interrupts
  [1885, 1930, [0, 5.5, -20], [-1, 5.5, 6], 52, [0, 5.8, -18], [-1, 5.5, 6], 52],           // crowd: TAHIMIK
].filter(([a]) => a < DURATION);
