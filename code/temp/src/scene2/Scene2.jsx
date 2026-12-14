import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate, Easing, random } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp, ground } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { T, LINES, SUBS, SHOTS, VOICES, DURATION } from "./timeline";
import { makeBoard, makePrintout, makeEaselLog, makeLabel, SYS_CHARS, MAT_CHARS } from "./graphics";

// ---- helpers ---------------------------------------------------------------
export const FLOOR = 1.0, DAIS = 1.6, CELL = 1.3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (f, a, b) => interpolate(f, [a, b], [0, 1],
  { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
export const span = (f, a, b, rise = 8, fall = 8) => ease(f, a, a + rise) * (1 - ease(f, b - fall, b));
export const pulse = (f, a, b) => span(f, a, b, (b - a) / 2, (b - a) / 2);
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const speaking = (f, who) => LINES.some(([a, b, w]) => w === who && f >= a && f < b);
export const wrap = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
export const heading = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// Turns the head toward a point; positive yaw = the character's left.
export const glance = (x, z, body, look, max = 1.0) => clamp(wrap(heading(x, z, ...look) - heading(x, z, ...body)), -max, max);

export const place = (rig, x, y, z, [tx, tz]) => {
  rig.character.position.set(x, y, z);
  rig.character.rotation.y = Math.PI + heading(x, z, tx, tz);
};

// Keyframed walk: [[frame, x, z], ...]. Returns position, heading and walk phase.
const walk = (f, keys) => {
  let len = 0, x = keys[0][1], z = keys[0][2], moving = 0, dir = null;
  for (let i = 1; i < keys.length; i++) {
    const [fa, xa, za] = keys[i - 1], [fb, xb, zb] = keys[i];
    const dist = Math.hypot(xb - xa, zb - za);
    if (dist < 0.01) { if (f >= fb) { x = xb; z = zb; } continue; }
    const k = ease(f, fa, fb);
    if (f >= fa) { x = xa + (xb - xa) * k; z = za + (zb - za) * k; len += dist * k; }
    if (f >= fa && f < fb) { moving = Math.min(1, (f - fa) / 6, (fb - f) / 6); dir = [xb, zb]; }
    if (f >= fb) { x = xb; z = zb; len += 0; }
  }
  // distance walked so far (completed segments + current)
  let walked = 0;
  for (let i = 1; i < keys.length; i++) {
    const [fa, xa, za] = keys[i - 1], [fb, xb, zb] = keys[i];
    walked += Math.hypot(xb - xa, zb - za) * ease(f, fa, fb);
  }
  return { x, z, moving, dir, phase: walked * 0.9 };
};

// Sits a rig: bends hips and knees until the hips drop to the seat. Solved once, at load.
export const solveSit = (rig, seatH) => {
  const j = rig.joints;
  if (!j.legsL || !j.kneeL || !j.hips) return null;
  let out = { thigh: 1.35, bend: 1.35, rootY: 0 };
  for (let bend = 0.3; bend <= 2.2; bend += 0.05) {
    perform(rig, { t: 0 });
    for (const s of ["L", "R"]) {
      j["legs" + s].rotation.x += out.thigh;
      j["knee" + s].rotation.x -= bend;
      if (j["ankle" + s]) j["ankle" + s].rotation.x = -(out.thigh - bend) * 0.8;
    }
    ground(rig, 0);
    out = { thigh: 1.35, bend, rootY: j.root.position.y };
    if (j.hips.userData.p.y + j.root.position.y <= seatH + 0.15) break;
  }
  return out;
};
export const applySit = (rig) => {
  const s = rig.sit, j = rig.joints;
  if (!s) return;
  for (const side of ["L", "R"]) {
    j["legs" + side].rotation.x += s.thigh;
    j["knee" + side].rotation.x -= s.bend;
    if (j["ankle" + side]) j["ankle" + side].rotation.x = -(s.thigh - s.bend) * 0.8;
  }
  j.root.position.y = s.rootY;
};

// ---- stage layout (local hall coordinates) -----------------------------------
export const CROWD = [-6, -10];
export const AUGIE = [-9.3, DAIS, 6.0];
export const PIA = [-3.2, FLOOR, -9.0];
export const KIKO = [-1.4, FLOOR, -9.8];
export const RENZ = [20.5, CELL, -3.4];
export const BOARD = [0.7, 9];
const PAPER = [-7.2, 6.9, 3.3];
export const EXTRAS = [
  { at: [-6.6, -12.5], look: { shirt: "#8a3b3b", pants: "#2e3550", skin: "#c98d62", hair: "#1c1410" } },
  { at: [3.2, -11.2], look: { shirt: "#3d6b55", pants: "#3a2f28", skin: "#e0ac82", hair: "#4a2c1a" } },
  { at: [6.8, -13.6], look: { shirt: "#b58b39", pants: "#33333b", skin: "#a86f4a", hair: "#101010" } },
  { at: [-11.5, -14.2], look: { shirt: "#5a4a85", pants: "#283a36", skin: "#d29a72", hair: "#2b1d12" } },
];
const JORDAN_PATH = [[0, 6.2, 6.8], [T.walkIn[0], 6.2, 6.8], [T.walkIn[1], 5.5, 0.9],
  [T.jordanOut[0], 5.5, 0.9], [T.jordanOut[1], 9.4, 6.0]];

// ---- characters ------------------------------------------------------------
const animate = (f, fps, st) => {
  const t = f / fps;
  const inside = f >= T.cut - 2;
  const { augie, jordan, pia, kiko, renz, folk } = st;
  [augie, jordan, pia, kiko, renz, ...folk].forEach((r) => { r.character.visible = inside; });

  // Mayor Augie: authoritative, theatrical, at the podium
  {
    const turn = ease(f, T.sys, T.sys + 30) * (1 - ease(f, T.line[1] + 10, T.line[1] + 40));
    const body = mix(CROWD, BOARD, turn);
    place(augie, AUGIE[0], AUGIE[1], AUGIE[2], body);
    const printing = ease(f, T.printUp, T.printUp + 30) * (1 - ease(f, T.printDown - 30, T.printDown));
    const drawing = span(f, T.sys + 10, T.line[1] + 15, 15, 15);
    perform(augie, {
      t, talk: speaking(f, "augie") ? 1 : 0,
      point: pulse(f, 276, 308) * 0.9,
      armR: Math.max(printing, drawing), wave: drawing > 0.5 ? 0.35 : 0,
      headYaw: glance(AUGIE[0], AUGIE[2], body, [20, -3], 0.9) * pulse(f, 520, 570) * 0.6,
      twist: 0.12 * Math.sin(t * 0.9),
    });
  }

  // Jordan: composed, helpful, beside the board; chalk-dusted hands
  {
    const w = walk(f, JORDAN_PATH);
    const toCards = ease(f, T.block[0] - 5, T.block[0] + 5) * (1 - ease(f, 1495, 1505));
    const crowdLook = [-2, -8];
    const target = w.moving > 0.05 && w.dir ? w.dir
      : toCards > 0.5 ? [5.5, 10] : f >= 1495 && f < T.jordanOut[0] ? crowdLook : [-1, -6];
    const y = FLOOR + (DAIS - FLOOR) * ease(w.z, 1.2, 1.9);
    place(jordan, w.x, y, w.z, target);
    const calm = f >= 1495 && f < T.jordanOut[0] ? 1 : 0;
    perform(jordan, {
      t: t + 3, w: w.moving, phase: w.phase,
      carry: 0.22 + 0.1 * calm, talk: speaking(f, "jordan") ? 0.8 : 0,
      nod: 0.15 * pulse(f, 560, 600),
    });
    // dust drifts from the hands
    st.dust.forEach((d, i) => {
      const k = ((f * 0.022 + i * 0.173) % 1);
      d.mesh.position.set(d.x, -0.15 - k * 1.3, d.z);
      d.mesh.scale.setScalar(0.5 * (1 - k) + 0.05);
    });
  }

  // Pia: observant, skeptical, attentive
  {
    const toKiko = ease(f, 640, 665) * (1 - ease(f, 1030, 1050));
    const body = mix([-8, 5], [KIKO[0], KIKO[2]], toKiko);
    place(pia, PIA[0], PIA[1], PIA[2], body);
    const whisperGlance = pulse(f, 585, 650);
    const read = pulse(f, 1325, 1395);
    perform(pia, {
      t: t + 1.3, talk: speaking(f, "pia") ? 1 : 0,
      think: 0.8 * span(f, 1060, 1255, 25, 25),
      headYaw: glance(PIA[0], PIA[2], body, [KIKO[0], KIKO[2]], 0.9) * whisperGlance
        + 0.35 * pulse(f, 935, 1000) + 0.25 * ease(f, 1630, 1660),
      nod: 0.5 * read, headPitch: -0.06 * span(f, 800, 860),
    });
  }

  // Kiko: curious, expressive, a little lost
  {
    const toPia = ease(f, 560, 590) * (1 - ease(f, 700, 730)) + 0.5 * ease(f, 700, 730) * (1 - ease(f, 1030, 1050));
    const body = mix([-8, 5], [PIA[0], PIA[2]], toPia);
    place(kiko, KIKO[0], KIKO[1], KIKO[2], body);
    perform(kiko, {
      t: t + 2.1, talk: speaking(f, "kiko") ? 0.8 : 0,
      shrug: 0.7 * span(f, 585, 650, 12, 14),
      nod: 0.55 * span(f, 700, 1020, 40, 40) * (0.5 + 0.5 * Math.sin(t * 1.1)),
      shock: 0.5 * span(f, 1040, 1110) + 0.5 * pulse(f, 1320, 1370),
      headPitch: 0.1 * pulse(f, 330, 520), twist: 0.2 * toPia,
    });
  }

  // Renz: alone in the cell, uncomfortable, frustrated
  {
    const body = [10, -3.4];
    place(renz, RENZ[0], RENZ[1], RENZ[2], body);
    const trying = span(f, T.block[0] + 380, 1885, 10, 6);
    perform(renz, {
      t: t + 4, carry: 0.4 * (1 - trying), slump: 0.5 - 0.3 * trying,
      headPitch: -0.3 * (1 - pulse(f, 440, 475)) * (1 - trying) + 0.25 * pulse(f, 1320, 1370),
      headYaw: glance(RENZ[0], RENZ[2], body, [-9, 6], 1.0) * (pulse(f, 440, 475) * 0.8 + pulse(f, 1320, 1370) * 0.6),
      shake: 0.7 * pulse(f, 790, 845), shock: 0.35 * pulse(f, 1320, 1370),
      talk: speaking(f, "renz") ? 1 : 0, armR: 0.2 * trying,
    });
    applySit(renz);
  }

  // Extras: murmuring crowd, TAHIMIK at the end
  folk.forEach((r, i) => {
    const [x, z] = EXTRAS[i].at;
    const toRenz = ease(f, 1815, 1840);
    const body = mix([-8, 5], [20, -3], toRenz);
    place(r, x, FLOOR, z, body);
    const shout = f >= 1885 && f < 1925;
    perform(r, { t: t + i * 1.7, talk: shout ? 1 : 0, point: ease(f, 1880, 1892) * (1 - ease(f, 1925, 1935)) });
    r.mouth.scale.y = shout ? 1 + 2.5 * Math.abs(Math.sin(t * 14 + i)) : 1;
  });
};

// ---- Director: camera, light, board, props --------------------------------
const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame;
    const st = stage;
    const interior = f >= T.cut;

    // Exterior shot keeps roof and south wall; interior shots open them up.
    if (st.mode !== interior) {
      st.mode = interior;
      st.hide.forEach((o) => { o.visible = !interior; });
      st.walls.forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = !interior; }));
    }
    st.board.mesh.visible = interior;
    st.easel.visible = interior;

    animate(f, fps, st);

    // Low morning sun: warm key from the east-south-east, long shadows toward the Town Board.
    const k = f / DURATION;
    st.sun.position.set(60 - 8 * k, 22 + 5 * k, -34 + 6 * k);
    st.sun.intensity = 3.0 + 0.3 * k;
    st.sun.target.position.set(0, 2, 0);
    st.sun.target.updateMatrixWorld();

    // dust motes in the light shaft
    const pos = st.motes.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i,
        -20 + random(`mx${i}`) * 40 + Math.sin(f * 0.01 + i) * 0.8,
        2 + ((random(`my${i}`) * 14 + f * 0.012 * (0.4 + random(`ms${i}`))) % 14),
        -26 + random(`mz${i}`) * 34 + Math.cos(f * 0.008 + i) * 0.6);
    }
    pos.needsUpdate = true;
    st.motes.visible = interior;

    // Town Board: redraw only when what is written changes (pure function of the frame)
    const compact = f >= T.sys - 40;
    const sysChars = clamp(Math.floor((f - T.sys) * 0.9), 0, SYS_CHARS);
    const line = ease(f, T.line[0], T.line[1]);
    const matChars = clamp(Math.floor((f - T.matrix) * 0.75), 0, MAT_CHARS);
    const key = `${compact}|${sysChars}|${Math.round(line * 30)}|${matChars}`;
    if (key !== st.boardKey) {
      st.boardKey = key;
      st.board.draw({ compact, sysChars, line, matChars });
    }

    // Mayor's printout
    const up = ease(f, T.printUp + 5, T.printUp + 30) * (1 - ease(f, T.printDown - 20, T.printDown));
    st.paper.visible = up > 0.01;
    st.paper.position.set(PAPER[0], PAPER[1] - 0.8 * (1 - up) + 0.03 * Math.sin(f * 0.15), PAPER[2]);
    st.paper.rotation.set(0.04, Math.PI + 0.05, 0.03 * Math.sin(f * 0.09));
    st.paper.scale.setScalar(0.4 + 0.6 * up);

    // Camera
    const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
    const [a, b, p0, l0, v0, p1, l1, v1] = shot;
    const e = ease(f, a, b);
    const hand = f < T.cut ? 0 : 0.025;
    const pp = mix(p0, p1, e), ll = mix(l0, l1, e);
    camera.position.set(pp[0] + hand * Math.sin(f * 0.11), pp[1] + hand * Math.sin(f * 0.07 + 1), pp[2]);
    camera.lookAt(ll[0] + hand * Math.sin(f * 0.05 + 2), ll[1], ll[2]);
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();
  });
  return null;
};

// ---- overlay: subtitles, vignette, tilt-shift focus falloff ----------------
const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const fade = interpolate(frame, [0, 14], [1, 0], { extrapolateRight: "clamp" });
  const band = (pos) => ({
    position: "absolute", left: 0, right: 0, [pos]: 0, height: 380,
    backdropFilter: "blur(5px)", WebkitBackdropFilter: "blur(5px)",
    WebkitMaskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
    maskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
  });
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <div style={band("top")} />
      <div style={band("bottom")} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(20,10,40,0.38) 100%)" }} />
      {fade > 0 && <AbsoluteFill style={{ backgroundColor: "#000", opacity: fade }} />}
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, maxHeight: 2 * 46 * 1.28 + 24,
            overflow: "hidden", padding: "10px 22px", borderRadius: 14, background: "rgba(8,6,16,0.55)",
            textShadow: "0 2px 4px #000" }}>
            {sub[2]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---- loading ---------------------------------------------------------------
export const loadHall = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/hall/hall.gltf"));
  const root = gltf.scene;
  root.position.set(-499.3, 0, -10.4); // same recentering as Environments.tsx
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { m.roughness = 0.85; m.metalness = 0; }
  });
  root.updateMatrixWorld(true);
  const find = (n) => root.getObjectByName(n);
  const hide = ["Ceiling_Hideable", "WallSouth_Hideable", "SouthDetails_Hideable"].map(find).filter(Boolean);
  const walls = ["WallEast", "WallWest", "WallNorth"].map(find).filter(Boolean);
  const envelopes = [];
  root.traverse((o) => { if (/^Envelope_/.test(o.name)) envelopes.push(o); });
  envelopes.sort((p, q) => (p.name < q.name ? -1 : 1));
  const labels = ["RENZ", "TITO", "MAYOR'S|GATE LOG"].map((text, i) => {
    const label = makeLabel(text);
    const box = new THREE.Box3().setFromObject(envelopes[i] ?? root);
    const c = box.getCenter(new THREE.Vector3());
    label.position.set(c.x, box.max.y + 0.03, c.z);
    return label;
  });
  return { root, hide, walls, labels, missing: { hide: 3 - hide.length, walls: 3 - walls.length, envelopes: 3 - envelopes.length } };
};

const load = async () => {
  const [hall, augie, jordan, pia, kiko, renz] = await Promise.all([
    loadHall(), ...["augie", "jordan", "pia", "kiko", "renz"].map(loadRiggedCharacter),
  ]);
  if (Object.values(hall.missing).some(Boolean)) console.warn("[scene2] hall nodes missing", hall.missing);
  const folk = EXTRAS.map((e, i) => makeNPC(`npc${i}`, e.look));
  renz.sit = solveSit(renz, 2.7 - CELL); // bench seat top is y = 2.7
  if (!renz.sit) console.warn("[scene2] Renz has no knee joints, he will stand in the cell");

  // chalk on Jordan's hands: a pale patch on each hand, bigger on the left, plus falling dust
  const white = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const dust = [];
  for (const [side, size] of [["L", 0.42], ["R", 0.3]]) {
    const g = new THREE.Group();
    const patch = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), white);
    patch.scale.set(1, 0.55, 1);
    g.add(patch);
    if (side === "L") {
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.7), white);
      stick.position.set(0.1, -0.1, -0.25);
      g.add(stick);
    }
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), white);
      g.add(m);
      dust.push({ mesh: m, x: (random(`dx${side}${i}`) - 0.5) * 0.5, z: (random(`dz${side}${i}`) - 0.5) * 0.5 });
    }
    holdProp(jordan, side, g, [0, 0, 0]);
  }

  const sun = new THREE.DirectionalLight("#ffd29a", 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 220 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;

  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position",
    new THREE.BufferAttribute(new Float32Array(60 * 3), 3)),
    new THREE.PointsMaterial({ color: "#ffe2b0", size: 0.16, transparent: true, opacity: 0.55, depthWrite: false }));
  motes.frustumCulled = false;

  const printout = makePrintout();
  return { hall, augie, jordan, pia, kiko, renz, folk, dust, sun, motes,
    hide: hall.hide, walls: hall.walls, mode: null, board: makeBoard(), boardKey: "",
    paper: printout, easel: makeEaselLog(printout) };
};

export const Scene2 = () => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("Loading Scene 2", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => {
    load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender);
  }, [handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1500 }}>
          <Director stage={stage} />
          <color attach="background" args={["#a9bde6"]} />
          <fog attach="fog" args={["#e6c7b0", 110, 600]} />
          {/* warm sun against cool violet-blue shade */}
          <hemisphereLight args={["#8a9bff", "#5a4a80", 0.55]} />
          <primitive object={stage.sun} />
          <primitive object={stage.sun.target} />
          <primitive object={stage.hall.root} />
          {stage.hall.labels.map((l) => <primitive key={l.uuid} object={l} />)}
          <primitive object={stage.board.mesh} />
          <primitive object={stage.easel} />
          <primitive object={stage.paper} />
          <primitive object={stage.motes} />
          {[stage.augie, stage.jordan, stage.pia, stage.kiko, stage.renz, ...stage.folk]
            .map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={from} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
export { DURATION };
