// Scene 9 blocking and acting. Every value is a function of the frame.
import * as THREE from "three";
import { perform, holdProp } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { place } from "../scene2/Scene2";
import { makeHandprint } from "../scene4/set";
import { makeChalkPalm, makeTorch, STAND } from "./set9";
import { AT, ease, voice, inFlash, isMorning } from "./timeline";

export const GROUND = 0.64;
const mix = (a, b, k) => a + (b - a) * k;

// [x, z] for each stage of the scene. Cuts between stages hide the jumps.
const PLAZA = { pia: [-1.5, 4], kiko: [-5, 7], renz: [-7, 0], jordan: [4, 0], augie: [0.5, -5], tito: [-4.5, -3] };
const REVEAL = { pia: [11.5, 22.5], kiko: [12.6, 25], renz: [11, 19.5], jordan: [4.8, 24], augie: [4.2, 20], tito: [10.4, 27.2] };
const HOME = { pia: [-4, -22], kiko: [4.5, -22], renz: [-6, -19], augie: [6.5, -19], tito: [-7.5, -23] };
export const NAMES = Object.keys(PLAZA);

const chalkBoard = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.position.set(-14, 4, -22);
  let shown = "";
  const draw = (text, wipe) => {
    const key = `${text}|${wipe.toFixed(2)}`;
    if (key === shown) return;
    shown = key;
    const c = canvas.getContext("2d");
    c.fillStyle = "#1f3a2e";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 200px 'Courier New', monospace";
    c.fillText(text, 256, 165);
    if (wipe > 0) { c.fillStyle = "#1f3a2e"; c.fillRect(20, 20, 472 * wipe, 280); }
    texture.needsUpdate = true;
  };
  return { mesh, draw };
};

export const makeActors = (rigs) => {
  const cast = Object.fromEntries(rigs.map((r) => [r.name, r]));
  const print = makeHandprint(cast.pia); // must run while Pia is still in her rest pose

  const guards = [0, 1].map((i) => makeNPC(`guard${i}`, { shirt: "#2c3a5e", pants: "#1c2233", skin: "#b9805a", hair: "#15100d" }));

  const chalk = new THREE.MeshStandardMaterial({ color: "#e8e8e8", emissive: "#777777", transparent: true, opacity: 0.6, roughness: 1 });
  const shadow = makeNPC("shadow", { shirt: "#fff", pants: "#fff", skin: "#fff", hair: "#fff" });
  shadow.character.traverse((o) => { if (o.isMesh) o.material = chalk; });

  const torch = makeTorch();
  if (!holdProp(cast.jordan, "L", torch, [0.3, 0, -0.35])) cast.jordan.character.add(torch);
  const palm = makeChalkPalm();
  const palmBack = makeChalkPalm(); // dark rim so white chalk reads against his skin
  palmBack.material.color.set("#241a14");
  palm.renderOrder = 4;
  palmBack.renderOrder = 3;

  return { cast, print, guards, shadow, chalk, torch, palm, palmBack, board: chalkBoard() };
};

export const animateActors = (f, fps, a) => {
  const t = f / fps;
  const { cast, guards, shadow, chalk, board, torch } = a;
  const flash = inFlash(f);
  const stage = f >= AT.pedestal[0] ? "home" : f >= AT.escort[0] ? "exit" : f >= AT.stand[0] ? "reveal" : "plaza";
  const run = f < 36 ? 1 - ease(f, 28, 36) : 0;
  const shocked = ease(f, AT.reveal[0] + 40, AT.reveal[0] + 52) * (1 - ease(f, AT.kiko[0], AT.kiko[1]));

  NAMES.forEach((name, i) => {
    const rig = cast[name];
    rig.character.visible = !flash && !(stage === "home" && name === "jordan") && !(stage === "exit" && name !== "jordan");
    let [x, z] = (stage === "home" ? HOME[name] : stage === "reveal" ? REVEAL[name] : PLAZA[name]) ?? PLAZA[name];
    let look = name === "jordan" ? PLAZA.pia : PLAZA.jordan;
    const p = { t: t + i * 1.7, talk: voice(f, name) };

    if (stage === "plaza") {
      if (name === "pia" || name === "kiko") { // they skid in
        const k = ease(f, 0, 36);
        x = mix(x - 12, x, k);
        z = mix(z + 10, z, k);
        p.run = run;
        p.phase = k * 16;
        p.slump = 0.5 * ease(f, 34, 46) * (1 - ease(f, 80, 110));
      }
      if (f >= AT.renz[0] && f < AT.quad[0]) look = name === "renz" ? PLAZA.pia : PLAZA.renz;
      if (name === "pia") p.point = 0.8 * ease(f, 84, 96) * (1 - ease(f, AT.tito[0], AT.tito[0] + 12));
      if (name === "jordan") p.talk *= 0.45; // controlled, not a cartoon villain
      if (name === "renz") p.slump = 0.3 * (1 - ease(f, AT.renz[0], AT.renz[0] + 40));
    } else if (stage === "reveal") {
      look = name === "tito" ? STAND : name === "jordan" ? [x, z - 10] : REVEAL.jordan;
      if (f >= AT.reveal[0] && f < AT.kiko[0]) look = [8, 24];
      if (name === "jordan") look = [x, z - 10];
      if (name !== "jordan" && name !== "tito") p.shock = 0.6 * shocked;
      if (name === "augie") p.point = ease(f, AT.verdict[0] + 40, AT.verdict[0] + 55) * (1 - ease(f, AT.print[0], AT.print[0] + 1));
      if (name === "jordan") p.slump = 0.5 * ease(f, AT.jordan[0], AT.jordan[0] + 20) * (1 - ease(f, AT.print[0], AT.print[0] + 1));
    } else if (stage === "exit") {
      const k = ease(f, AT.escort[0], AT.escort[1]);
      x = 14;
      z = mix(-35, -51, k);
      look = [14, -70];
      Object.assign(p, { w: k < 1 ? 1 : 0, phase: k * 14, slump: 0.6 });
    } else {
      look = [0, -10];
    }

    // Pia holds steady once her line ends, so the camera on her does not drift behind the matrix
    if (name === "pia" && f >= AT.rref[0] + 94 && f < AT.sub[0]) p.t = AT.rref[0] / fps;
    place(rig, x, GROUND, z, look);
    perform(rig, p);
  });

  const { pia, jordan, tito } = cast;
  if (f >= AT.print[0] && f < AT.print[1]) {
    pia.joints.armL?.rotation.set(0.3, 0, -0.45); // print held outward, as in Scene 4
    jordan.joints.armL?.rotation.set(2.35, 0, -0.25);
    jordan.joints.elbowL?.rotation.set(0.25, 0, 0);
  }
  const swing = Math.sin(Math.PI * ease(f, AT.stand[0] + 28, AT.stand[0] + 56));
  if (tito.joints.legsR) tito.joints.legsR.rotation.x += 1.3 * swing;
  torch.visible = stage === "reveal" && f >= AT.verdict[0];

  guards.forEach((g, i) => {
    g.character.visible = stage === "exit";
    if (stage !== "exit") return;
    const k = ease(f, AT.escort[0], AT.escort[1]);
    const x = 14 + (i ? 3 : -3);
    const z = mix(-35, -51, k);
    place(g, x, GROUND, z, [x, -70]);
    perform(g, { t: t + i, w: k < 1 ? 1 : 0, phase: k * 14 });
    // the arm on Jordan's side reaches across to hold him
    g.joints[i ? "armL" : "armR"].rotation.set(0.5, 0, i ? -0.5 : 0.5);
  });

  // flashback: a chalky figure slips from the pedestal, then Jordan changes 23 to 24
  const night = flash && !isMorning(f);
  shadow.character.visible = night;
  board.mesh.visible = flash && isMorning(f);
  if (night) {
    const k = ease(f, AT.flash[0] + 12, AT.flash[0] + 75);
    const x = mix(3, -12, k), z = mix(-26, -35, k);
    place(shadow, x, GROUND, z, [-20, -40]);
    perform(shadow, { t, w: k > 0 && k < 1 ? 1 : 0, phase: k * 12, slump: 0.6, carry: 1 });
    chalk.opacity = 0.65 * (1 - ease(f, AT.flash[0] + 58, AT.flash[0] + 75));
  }
  if (flash && isMorning(f)) {
    const m = f - (AT.flash[0] + 75);
    board.draw(m < 34 ? "23" : "24", m < 34 ? ease(m, 18, 33) : 0);
    jordan.character.visible = true;
    place(jordan, -11.6, GROUND, -20.6, [-14, -22]);
    perform(jordan, { t, armR: 0.9 });
    if (jordan.joints.armR) jordan.joints.armR.rotation.z += 0.2 * Math.sin(m * 0.7);
  }
};
