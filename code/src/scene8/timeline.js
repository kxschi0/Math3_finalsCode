// Scene 8: THE VAULT. 30 fps. Pure data: every value is a function of the frame.
import { ease, clamp } from "../scene6/timeline";
export { ease, clamp };

export const BEATS = [
  // Part A: the lock
  ["enter", 75], ["chemPia", 180], ["help", 100], ["atoms", 330], ["free", 90], ["x1", 90], ["x34", 150], ["x2", 120], ["balanced", 180],
  // Part B: opening and discovery
  ["dials", 120], ["open", 165], ["note", 240], ["renz", 90], ["tito", 90], ["gate", 90],
  // Part C
  ["realize", 330], ["panic", 210], ["huss", 75],
  // Part D: op beats are 105 frames of full-screen math, then a close-up
  ["start", 105], ["op1", 165], ["op2", 165], ["swap", 150], ["op3", 165], ["scale", 165], ["ref", 105],
  ["z", 90], ["silence", 90], ["y", 135], ["x", 135], ["check", 135], ["jordan", 120],
  // ending
  ["sprint", 165],
];
export const AT = {}; // AT.id = [from, to]
export const DURATION = BEATS.reduce((from, [id, len]) => { AT[id] = [from, from + len]; return from + len; }, 0);

// full-screen math frames: nothing of a face is ever covered, the whole picture is the graphic
const hold = (id, len) => [AT[id][0], len ? AT[id][0] + len : AT[id][1]];
export const MATH = {
  chem: [AT.chemPia[0] + 40, AT.balanced[1]],
  start: hold("start"), op1: hold("op1", 105), op2: hold("op2", 105), swap: hold("swap", 90),
  op3: hold("op3", 105), scale: hold("scale", 105), ref: hold("ref"),
  z: hold("z"), y: hold("y", 90), x: hold("x", 90), check: hold("check"),
};

// ---- dialogue: the approved lines, split only so that no subtitle exceeds two lines ----
const b = (id, off, len, who, text) => [AT[id][0] + off, AT[id][0] + off + len, who, text];
export const SUBS = [
  b("chemPia", 6, 60, "pia", "Chemical equation ito."),
  b("chemPia", 72, 104, "pia", "Kailangan pareho ang bilang ng atoms ng bawat element sa magkabilang panig—"),
  b("help", 4, 92, "kiko", "Ako na ang bahala. Please lang. Kailangan ko ring makatulong."),
  b("atoms", 8, 140, "kiko", "Carbon: 3x1 sa left side, at x3 sa right side. Kaya 3x1 = x3."),
  b("atoms", 158, 70, "kiko", "Hydrogen: 8x1 = 2x4."),
  b("atoms", 238, 80, "kiko", "Oxygen: 2x2 = 2x3 + x4."),
  b("free", 6, 80, "pia", "Tatlong equations, apat na unknowns…"),
  b("x1", 4, 82, "kiko", "…kaya may free variable! Gawin nating x1 = 1!"),
  b("x34", 6, 138, "kiko", "Kung gano'n, x3 = 3, at 2x4 = 8, kaya x4 = 4."),
  b("x2", 4, 112, "kiko", "Tapos 2x2 = 2(3) + 4 = 10, kaya x2 = 5!"),
  b("balanced", 8, 80, "kiko", "C3H8 + 5O2 → 3CO2 + 4H2O. Balanced!"),
  b("balanced", 92, 84, "kiko", "Sa wakas, pati buhay ko, balanse na rin."),
  b("note", 70, 90, "kiko", "KAYA PALA MAY TINATAGO SI MAYOR KANINA."),
  b("note", 166, 68, "kiko", "NAHIHIYA LANG PALA SIYA."),
  b("realize", 8, 92, "pia", "Ang card lang ni Renz ang tumutugma sa nakasulat sa board."),
  b("realize", 108, 70, "pia", "Pinalitan ni Jordan ang dalawa pa."),
  b("realize", 190, 132, "pia", "Ang row na sinisi niya ang siya lang palang row na hindi niya ginalaw."),
  b("panic", 6, 36, "kiko", "Pia. PIA!"),
  b("panic", 46, 100, "kiko", "Buong hapon tayong nag-asikaso ng generator at lock!"),
  b("panic", 150, 56, "kiko", "Sampung minuto na lang bago lumubog ang araw!"),
  b("huss", 0, 28, "kiko", "Sampung minuto na lang!"),
  b("huss", 32, 43, "pia", "Huss! Huss! Huss!"),
  b("jordan", 36, 70, "kiko", "…Si Jordan ang z."),
  b("sprint", 60, 40, "pia", "Huss!"),
];
export const VOICES = SUBS.map(([a]) => [a, null]);
export const voice = (f, who) => SUBS.reduce((m, [a, z, w]) => (w === who
  ? Math.max(m, ease(f, a, a + 6) * (1 - ease(f, z - 8, z))) : m), 0);

// ---- animation curves ----
export const dialTurn = (f, i) => ease(f, AT.dials[0] + 8 + i * 24, AT.dials[0] + 32 + i * 24); // dial i = 0..3
export const doorOpen = (f) => ease(f, AT.open[0] + 30, AT.open[0] + 135);
export const CODE = [1, 5, 3, 4];

// ---- staging: vault coordinates (model recentred as in Environments.tsx) ----
export const FLOOR = 0.9;
export const PIA_AT = [10, 3.5];      // screen left of the door
export const KIKO_AT = [4.5, 3.5];
export const PIA_DESK = [7.5, -4];    // behind the table while she solves
export const EXIT = [20.8, -10];      // foot of the stairs

// ---- camera: [from, to, pos0, look0, fov0, pos1, look1, fov1]. The door faces -Z, so screen right is world -X ----
const S = (id, p0, l0, v0, p1 = p0, l1 = l0, v1 = v0, a = 0, z) => [AT[id][0] + a, z === undefined ? AT[id][1] : AT[id][0] + z, p0, l0, v0, p1, l1, v1];
const piaFace = [PIA_DESK[0] + 1.2, 6, PIA_DESK[1] + 4.6], piaHead = [PIA_DESK[0], 5.6, PIA_DESK[1]];
const hands = [PIA_DESK[0], 4.1, -2.0], overDesk = [PIA_DESK[0] + 1.5, 8, 2.5];
const kiko3q = [KIKO_AT[0] - 1.5, 6, -1.5], kikoHead = [KIKO_AT[0], 5.6, KIKO_AT[1]];
export const SHOTS = [
  S("enter", [-4, 9, -14], [7.5, 6, 6], 50, [0, 8, -10], [7.5, 6, 9], 46),
  S("chemPia", [7.5, 7.5, -7], [7.5, 7.4, 9], 40), // the lock; the math frame takes over while Pia speaks
  S("dials", [7.5, 7.6, 1], [7.5, 7.5, 9], 34, [7.5, 7.5, 2], [7.5, 7.5, 9], 28),
  S("open", [1, 7.5, -8], [7.5, 6.5, 10], 46, [3, 7, -5], [7.5, 6, 12], 40),
  S("note", [5.5, 6.2, 5.86], [12, 6, 5.86], 34, [7.5, 6.1, 5.86], [12, 6, 5.86], 28),
  S("renz", [10.2, 8, 11.6], [10.2, 4, 14.5], 34, [10.2, 7.6, 12], [10.2, 4, 14.5], 31),
  S("tito", [7.5, 8, 11.6], [7.5, 4, 14.5], 34, [7.5, 7.6, 12], [7.5, 4, 14.5], 31),
  S("gate", [4.8, 8, 11.6], [4.8, 4, 14.5], 34, [4.8, 7.6, 12], [4.8, 4, 14.5], 31),
  S("realize", [7.5, 12, 8], [7.5, 4, 14.4], 48, [7.5, 11.5, 8.6], [7.5, 4, 14.4], 45, 0, 190),
  S("realize", [8.6, 6, 8], [10, 5.6, 3.5], 30, [9, 5.9, 7.2], [10, 5.6, 3.5], 24, 190), // close-up on Pia
  S("panic", [2, 6, -1], [-6, 9, 1.5], 46, kiko3q, kikoHead, 30, 0, 60), // the window, then Kiko
  S("panic", kiko3q, kikoHead, 30, kiko3q, kikoHead, 25, 60),
  S("huss", [11, 6, -0.5], [10, 5.6, 3.5], 28),
  S("start", piaFace, piaHead, 24),
  S("op1", piaFace, piaHead, 16, piaFace, piaHead, 13),        // narrowing eyes
  S("op2", overDesk, hands, 24),                               // notebook and pencil
  S("swap", [PIA_DESK[0] - 2.5, 6, 0], piaHead, 20),           // sweat
  S("op3", overDesk, hands, 18, overDesk, hands, 15),          // hands working
  S("scale", kiko3q, kikoHead, 26),                            // Kiko watching
  S("ref", piaFace, piaHead, 20),
  S("z", piaFace, piaHead, 18),
  S("silence", piaFace, piaHead, 22, piaFace, piaHead, 17),
  S("y", overDesk, hands, 20),
  S("x", piaFace, piaHead, 18),
  S("check", piaFace, piaHead, 22),
  S("jordan", kiko3q, kikoHead, 28, kiko3q, kikoHead, 22),
  S("sprint", [2, 7, -2], [12, 4.5, -5], 46, [8, 7.5, -6], [21, 8, -13], 40),
];
