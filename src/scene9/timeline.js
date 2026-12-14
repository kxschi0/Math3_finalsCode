// Scene 9: FINAL REVEAL. 30 fps, exactly 3090 frames (103 s). Pure data and pure functions of the frame.
import { ease, clamp } from "../scene6/timeline";
export { ease, clamp };

export const BEATS = [
  ["arrive", 135], ["tito", 70], ["mayor", 115], ["susi", 105],          // real cards
  ["confess1", 120], ["confess2", 360],                                  // confession
  ["flash", 135], ["renz", 315], ["ask", 45],                            // siren, witness
  ["grid", 30], ["quad", 235], ["rref", 320], ["sub", 215],              // interpolation
  ["stand", 60], ["reveal", 90], ["kiko", 65], ["jordan", 40], ["verdict", 95],
  ["print", 120], ["escort", 75], ["slam", 30], ["pedestal", 45], ["narrator", 225], ["end", 45],
];
export const AT = {}; // AT.id = [from, to]
export const DURATION = BEATS.reduce((from, [id, len]) => { AT[id] = [from, from + len]; return from + len; }, 0);

const b = (id, off, len, who, text) => [AT[id][0] + off, AT[id][0] + off + len, who, text];
export const SUBS = [
  b("arrive", 36, 48, "pia", "TUMIGIL KAYO! Ito ang totoong cards:"),
  b("arrive", 84, 50, "pia", "(1, 2, 3). Si Jordan ang 3!"),
  b("tito", 4, 64, "tito", "2x − y + z = 3! Iyan ang isinulat ko!"),
  b("mayor", 4, 108, "augie", "At x + 2y − z = 2 ang gate log ko. Si Jordan lang ang nakakita nito."),
  b("susi", 4, 50, "augie", "At 'yung susi kanina, sa bahay ko 'yon."),
  b("susi", 56, 47, "augie", "Ang susi ng Vault ang nawala ko."),
  b("confess1", 6, 56, "jordan", "Tama ang bawat row operation ko."),
  b("confess1", 62, 56, "jordan", "Hindi ko binago ang math. Ang system ang binago ko."),
  b("confess2", 4, 78, "jordan", "Binigyan ko muna kayo ng infinitely many suspects."),
  b("confess2", 84, 66, "jordan", "Tapos no solution, para may mapagbintangan."),
  b("confess2", 152, 66, "jordan", "At itinuro ko ang nag-iisang row na totoo."),
  b("confess2", 220, 80, "jordan", "Darating ang verifier bukas, kaya kailangang masunog ang mga card."),
  b("confess2", 302, 56, "jordan", "Gusto kong AKO ang maging pivot."),
  b("flash", 30, 45, "pia", "Ang siren ay hindi tao ang itinuturo."),
  b("flash", 78, 55, "pia", "Tumutunog ito kapag may impossible."),
  b("renz", 24, 92, "renz", "May nakita akong may dalang Leading One na nakabalot sa telang may chalk."),
  b("renz", 120, 100, "renz", "Sinundan ko ang mga puting bakas. Kaya ako naroon nang tumunog ang siren."),
  b("renz", 232, 79, "renz", "Ilang beses kong sinubukang sabihin sa inyo. Pero walang nakinig."),
  b("ask", 2, 43, "pia", "Renz, saan papunta ang mga footprints?"),
  b("quad", 4, 66, "pia", "Kurbado ang mga ito. Ang curve na dumadaan sa tatlong points"),
  b("quad", 70, 80, "pia", "ay quadratic, p(x) = a₀ + a₁x + a₂x²."),
  b("quad", 150, 83, "pia", "Kapag ipinasok natin ang bawat point, makakakuha tayo ng system:"),
  b("rref", 4, 90, "pia", "Jordan, siguradong magugustuhan mo ito. Hanggang RREF ang gagawin ko."),
  b("sub", 4, 56, "pia", "p(x) = 3 − 2x + x²."),
  b("sub", 62, 100, "pia", "Ang susunod na footprint, x = 4: 3 − 8 + 16 = 11."),
  b("sub", 164, 49, "pia", "Tile (4, 11)!"),
  b("kiko", 2, 62, "kiko", "Nahuli ka ng Gauss-Jordan elimination, Jordan."),
  b("jordan", 6, 34, "jordan", "…Ang sakit naman."),
  b("verdict", 4, 90, "augie", "Jordan. Ayon sa Law of the Line, IKAW ang aalisin sa bayang ito."),
  b("narrator", 6, 80, "narrator", "Sa bayang ito, walang nagsisinungaling."),
  b("narrator", 90, 50, "narrator", "Hindi dahil hindi nila kaya."),
  b("narrator", 144, 80, "narrator", "Kundi dahil darating ang araw… may magre-row reduce sa'yo."),
];
export const VOICES = SUBS.map(([a]) => [a, null]); // put a file from public/audio/ beside a frame
export const voice = (f, who) => SUBS.reduce((m, [a, z, w]) => (w === who
  ? Math.max(m, ease(f, a, a + 6) * (1 - ease(f, z - 8, z))) : m), 0);

// ---- flashback: midnight, then morning ----
export const inFlash = (f) => f >= AT.flash[0] && f < AT.flash[1];
export const isMorning = (f) => f >= AT.flash[0] + 75 && f < AT.flash[1];

// ---- row-operation clock: step 0 = augmented matrix, 1..7 = after that operation ----
export const OP_FROM = AT.rref[0] + 45, OP_LEN = 36;
export const opStep = (f) => clamp(Math.floor((f - OP_FROM) / OP_LEN) + 1, 0, 7);

// ---- stand, statue, gate ----
export const kick = (f) => ease(f, AT.stand[0] + 40, AT.stand[0] + 58);
export const statueRoll = (f) => ease(f, AT.reveal[0] + 24, AT.reveal[0] + 56); // 24-frame pause first
export const returned = (f) => f >= AT.slam[1];                                  // statue back on the pedestal
export const gateOpen = (f) => 1 - ease(f, AT.slam[0] + 8, AT.slam[0] + 16);
export const display9 = (f) => (returned(f) ? ["1 = 1", "#5dff9a"] : ["0 = 1", "#ff3b3b"]);

// ---- sound: [frame, file, length, volume]. No siren after the flashback. ----
export const AUDIO = [
  [AT.flash[0] + 2, "siren.wav", 55, 0.6],
  [AT.flash[0] + 112, "siren.wav", 23, 0.5],
  [AT.renz[0], "cricket9.wav", 45, 0.8],
  [AT.reveal[0] + 30, "vault_choir.wav", 75, 0.7],
  [AT.reveal[0] + 74, "oof9.wav", 16, 0.9],
  [AT.slam[0] + 14, "vault_clunk.wav", 16, 1],
  [AT.pedestal[0] + 6, "chime9.wav", 39, 0.8],
];
