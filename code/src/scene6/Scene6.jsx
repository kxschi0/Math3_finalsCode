// Scene 6 — ZERO EQUALS ONE. Barangay Hall, next morning.
// Everything below is a pure function of useCurrentFrame(): scrub anywhere and the frame is reproducible.
// Reuses (read-only) the hall loader, staging constants and helpers from Scene 2, the rig, and the NPC builder.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate, random } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp } from "../rig/actions";
import { makeNPC } from "../rig/npc";
import { loadHall, solveSit, applySit, place, ease, span, pulse, mix, glance,
  FLOOR, DAIS, CELL, CROWD, AUGIE, PIA, KIKO, RENZ, BOARD, EXTRAS } from "../scene2/Scene2";
import { AT, DURATION, SUBS, VOICES, SHOTS, SIREN, sirenLevel, voice, speaking, walk, JORDAN_PATH, PIA_PATH,
  REACH, jordanReach, jordanWriting, boardState, PIA_END, CARDS } from "./timeline";
import { makeBoard6 } from "./graphics";
import { Panels6 } from "./Panels6";

const A = AT;

// ---- a bigger, angrier crowd: the four extras from Scene 2 plus ten more ------------------------------------
const L = (shirt, pants, skin, hair) => ({ shirt, pants, skin, hair });
const MORE = [
  { at: [-9.5, -8.2], look: L("#6b4a2f", "#2d3340", "#c58a60", "#1a120c") },
  { at: [-7.8, -11.0], look: L("#2f5a7a", "#3b3b3b", "#e2b189", "#2a1a10") },
  { at: [-4.6, -12.6], look: L("#9a6a2c", "#2a2f45", "#b97c55", "#0f0f0f") },
  { at: [0.4, -13.4], look: L("#7a2f3f", "#33333b", "#d9a077", "#3a2414") },
  { at: [2.6, -9.8], look: L("#3f7a5a", "#2e2a24", "#c98d62", "#171210") },
  { at: [5.8, -9.2], look: L("#caa14a", "#37404f", "#a86f4a", "#1c1410") },
  { at: [9.4, -11.2], look: L("#4a4a8a", "#2b3a35", "#e0ac82", "#4a2c1a") },
  { at: [-13.6, -10.6], look: L("#8a5a3b", "#2e3550", "#d29a72", "#101010") },
  { at: [11.8, -8.6], look: L("#5b7f3a", "#3a2f28", "#b57a52", "#221810") },
  { at: [-2.4, -15.6], look: L("#a24a4a", "#2f3346", "#dba67d", "#2b1d12") },
];
const FOLK = [...EXTRAS, ...MORE];

// how angry / shocked the crowd is at any frame
const crowdMood = (f) => ({
  angry: Math.max(
    0.65 * (1 - ease(f, A.nervous[1], A.admit[0] + 40)),
    0.35 * span(f, A.admit[0] + 120, A.admit[0] + 200, 10, 10),
    0.95 * span(f, A.crowd[0] - 6, A.crowd[1] + 10, 10, 12),
    0.85 * span(f, A.mayor2[0], A.mayor2[1] - 20, 10, 20)),
  shock: Math.max(
    0.7 * span(f, A.admit[0] + 104, A.admit[0] + 170, 6, 16),
    0.9 * span(f, SIREN[0], SIREN[0] + 70, 3, 24)),
});

const hop = (f, a, b) => { const u = Math.max(0, Math.min(1, (f - a) / (b - a))); return 0.5 * 4 * u * (1 - u); };
const CROWD_LOOK = [-1, -8];

// ---- acting ---------------------------------------------------------------------------------------------------
const animate = (f, fps, st) => {
  const t = f / fps + 80; // offset so idle motion differs from earlier scenes
  const { augie, jordan, pia, kiko, renz, folk } = st;
  const mood = crowdMood(f);
  const sir = sirenLevel(f);

  // Mayor Augie: authoritative; announces, watches, then points Renz out
  {
    const boardLook = ease(f, A.erase[0], A.erase[0] + 20) * (1 - ease(f, A.jordan[0] + 40, A.jordan[0] + 70));
    const toRenz = ease(f, A.mayor2[0] + 2, A.mayor2[0] + 20) * (1 - ease(f, A.renz[0] + 10, A.renz[0] + 40));
    const body = mix(mix(CROWD, BOARD, boardLook), [RENZ[0], RENZ[2]], toRenz);
    place(augie, AUGIE[0], AUGIE[1], AUGIE[2], body);
    perform(augie, {
      t, talk: voice(f, "augie"),
      point: 0.9 * span(f, A.mayor2[0] + 4, A.mayor2[0] + 112, 14, 14) + 0.3 * span(f, A.mayor[0] + 90, A.mayor[0] + 150, 10, 10),
      shock: 0.35 * span(f, SIREN[0], SIREN[0] + 60, 3, 20),
      twist: 0.1 * Math.sin(t * 0.9),
    });
  }

  // Jordan: nervous but outwardly composed. Sweat, a trembling hand, crumbling chalk; never a villain.
  {
    const w = walk(f, JORDAN_PATH);
    const nerv = f < A.admit[1] ? 1 : f < SIREN[0] ? 0.5 : 0.2;
    const R = jordanReach(f), wr = jordanWriting(f);
    // face the board while working, the crowd otherwise
    const boardK = Math.max(
      ease(f, A.erase[0] + 20, A.erase[0] + 36) * (1 - ease(f, A.erase[0] + 108, A.erase[0] + 120)),
      0.5 * ease(f, A.op1[0], A.op1[0] + 20) * (1 - ease(f, A.op3[0] + 200, A.op3[0] + 220)),
      ease(f, A.reveal[0], A.reveal[0] + 20) * (1 - ease(f, SIREN[0] + 36, SIREN[0] + 66)),
      ease(f, A.jordan[0] + 4, A.jordan[0] + 20) * (1 - ease(f, A.jordan[0] + 80, A.jordan[0] + 100)));
    const target = w.moving > 0.05 && w.dir ? w.dir : mix(CROWD_LOOK, [w.x - 1.4, 11], boardK);
    place(jordan, w.x, DAIS, w.z, target);
    const spoke = voice(f, "jordan");
    perform(jordan, {
      t: t + 3, w: w.moving, phase: w.phase, talk: 0.85 * spoke, carry: 0.2 * (1 - R.w),
      shrug: 0.22 * nerv * pulse(f, A.nervous[0] + 10, A.nervous[0] + 70) + 0.2 * nerv * pulse(f, A.admit[0] + 10, A.admit[0] + 60),
      headPitch: -0.1 * nerv * (1 - spoke * 0.5),
      headYaw: 0.18 * nerv * Math.sin(t * 1.3) * (1 - boardK),
      nod: 0.15 * span(f, A.jordan[0] + 100, A.jordan[0] + 130, 8, 8),
    });
    const j = jordan.joints;
    if (j.armL) { // the trembling free hand
      j.armL.rotation.x += 0.045 * nerv * Math.sin(t * 29) * (1 - R.w);
      j.armL.rotation.z -= 0.03 * nerv * Math.sin(t * 23 + 1);
    }
    if (j.armR && R.w > 0) { // reach to the row he is working on
      const tap = R.row === 0 ? 0.12 * Math.abs(Math.sin(Math.max(0, f - (A.jordan[0] + 30)) * 0.55)) * (f > A.jordan[0] + 30 && f < A.jordan[0] + 62 ? 1 : 0) : 0;
      j.armR.rotation.x += (REACH[R.row][1] + tap - j.armR.rotation.x) * R.w;
      j.armR.rotation.z += 0.035 * Math.sin(t * 9) * wr;
      if (j.elbowR) j.elbowR.rotation.x += (0.2 + 0.1 * Math.sin(t * 13) * wr - j.elbowR.rotation.x) * R.w;
    }
    // eraser while wiping the 23, chalk the rest of the time; the stick is crumbled to a stub early on
    const wiping = f >= A.erase[0] + 22 && f < A.erase[0] + 82;
    st.eraser.visible = wiping;
    st.stick.visible = !wiping;
    if (wiping && j.armR) {
      j.armR.rotation.z += 0.16 * Math.sin(f * 0.8);
      j.armR.rotation.x += 0.05 * Math.sin(f * 0.8 + 1);
    }
    const c0 = A.nervous[0] + 66;
    st.stick.scale.z = 1 - 0.55 * ease(f, c0, c0 + 22);
    // chalk dust on the hands
    st.dust.forEach((d, i) => {
      const k = (f * 0.022 + i * 0.173) % 1;
      d.mesh.position.set(d.x, -0.15 - k * 1.3, d.z);
      d.mesh.scale.setScalar(0.5 * (1 - k) + 0.05);
    });
    // sweat beads on the forehead: they grow in during the nervous beat and slide down slowly
    const sweat = ease(f, A.establish[1] - 30, A.nervous[0] + 50) * (1 - 0.5 * ease(f, A.zero[0], A.meaning[0]));
    st.sweat.forEach((d, i) => {
      const k = (f * 0.0065 + i * 0.37) % 1;
      d.position.set([-0.27, 0.05, 0.29, -0.05][i], 0.95 - 0.55 * k, -0.6);
      d.scale.setScalar(Math.max(0.001, sweat * (0.6 + 0.4 * Math.sin(Math.PI * k))));
    });
  }

  // Pia: observant, analytical, then determined
  {
    const pw = walk(f, PIA_PATH);
    const toRenzFace = ease(f, A.renz[0] - 10, A.renz[0] + 10);
    const toCards = ease(f, A.pushin[0] + 30, A.pushin[0] + 110);
    let target = mix(BOARD, [RENZ[0], RENZ[2]], toRenzFace);
    target = mix(target, CARDS, toCards);
    if (pw.moving > 0.05 && pw.dir) target = pw.dir;
    place(pia, pw.x, FLOOR, pw.z, target);
    perform(pia, {
      t: t + 1.3, w: pw.moving, phase: pw.phase, talk: voice(f, "pia"),
      think: 0.55 * span(f, SIREN[0] + 30, A.zero[0] + 4, 20, 8),
      point: 0.85 * pulse(f, A.zero[0] + 24, A.zero[0] + 100) + 0.8 * pulse(f, A.meaning[0] + 160, A.meaning[0] + 290),
      armR: 0.85 * span(f, A.objection[0] + 4, A.objection[0] + 150, 12, 14),
      shake: 0.4 * pulse(f, A.objection[0] + 6, A.objection[0] + 96),
      headPitch: 0.04 * span(f, A.objection[0] + 380, A.mayor2[0], 16, 16) - 0.05 * toCards,
      nod: 0.1 * span(f, A.meaning[0] + 304, A.meaning[0] + 440, 12, 12),
    });
  }

  // Kiko: startled by the siren, confused, then slowly following
  {
    const toBoard = BOARD, toRenz = ease(f, A.crowd[0] + 30, A.crowd[0] + 60) * (1 - ease(f, A.renz[0], A.renz[0] + 40));
    const body = mix(toBoard, [RENZ[0], RENZ[2]], toRenz);
    place(kiko, KIKO[0], KIKO[1] + hop(f, SIREN[0], SIREN[0] + 14), KIKO[2], body);
    perform(kiko, {
      t: t + 2.1, talk: voice(f, "kiko") * 0.9,
      panic: 0.45 * span(f, SIREN[0], SIREN[0] + 36, 3, 14),
      shock: 0.6 * span(f, SIREN[0] + 10, SIREN[0] + 80, 8, 22),
      shrug: 0.6 * span(f, A.kiko[0] + 8, A.kiko[0] + 100, 14, 14),
      headPitch: 0.1 * span(f, A.kiko[0], A.zero[0], 14, 16),
      think: 0.4 * span(f, A.zero[0] + 20, A.meaning[0] + 150, 20, 20),
      nod: 0.35 * span(f, A.meaning[0] + 200, A.meaning[1], 30, 30) * (0.5 + 0.5 * Math.sin(t * 1.1)),
      slump: 0.25 * span(f, A.mayor2[0], A.pushin[0], 20, 30),
    });
  }

  // Renz: seated in the cell. Hope, flinch, then a quiet, steady line.
  {
    const toPia = ease(f, A.mayor2[0] + 50, A.mayor2[0] + 110);
    const body = mix([-9, 6], PIA_END, toPia);
    place(renz, RENZ[0], RENZ[1], RENZ[2], body);
    const steady = ease(f, A.renz[0] + 4, A.renz[0] + 30);
    perform(renz, {
      t: t + 4, carry: 0.4 * (1 - steady), slump: 0.5 - 0.4 * steady,
      headPitch: -0.28 * (1 - steady) * (1 - pulse(f, A.admit[0] + 110, A.admit[0] + 190)) + 0.04 * steady,
      headYaw: glance(RENZ[0], RENZ[2], body, [-9, 6], 1.0) * (0.7 * pulse(f, A.admit[0] + 110, A.admit[0] + 190) + 0.5 * toPia),
      shock: 0.45 * span(f, A.crowd[0] + 10, A.crowd[0] + 110, 12, 16),
      talk: 0.5 * voice(f, "renz"),
    });
    applySit(renz);
  }

  // the crowd: angry mutter, gasps, fists up, turning on Renz
  folk.forEach((r, i) => {
    const [x, z] = FOLK[i].at;
    const toRenz = ease(f, A.crowd[0] + 30, A.crowd[0] + 60) * (1 - ease(f, A.renz[0], A.renz[0] + 40));
    place(r, x, FLOOR, z, mix(BOARD, [RENZ[0], RENZ[2]], toRenz));
    const wig = 0.5 + 0.5 * Math.sin(t * 1.9 + i * 2.3);
    const shout = mood.angry * (0.5 + 0.5 * Math.sin(t * 5.1 + i * 1.7)) > 0.38 && mood.angry > 0.3;
    perform(r, {
      t: t + i * 1.7, talk: shout ? 1 : 0,
      point: mood.angry * Math.max(0, wig - 0.3) * 1.2,
      shake: 0.5 * mood.angry * (0.5 + 0.5 * Math.sin(t * 2.3 + i)),
      shock: mood.shock * (0.6 + 0.4 * ((i * 7) % 5) / 4),
    });
    r.mouth.scale.y = shout ? 1 + 2.5 * Math.abs(Math.sin(t * 14 + i)) : 1;
  });
  void sir;
};

// ---- world positions the camera can follow ----------------------------------------------------------------------
const tmp = new THREE.Vector3();
const worldOf = (rig, key, lift = 0) => {
  const j = rig.joints[key] ?? rig.joints.hips;
  j.getWorldPosition(tmp);
  return [tmp.x, tmp.y + lift, tmp.z];
};
const updateWorld = (st) => {
  const { jordan, pia, kiko, renz, augie } = st;
  [jordan, pia, kiko, renz, augie].forEach((r) => r.character.updateWorldMatrix(true, true));
  st.W = {
    jordanHead: worldOf(jordan, "head", 0.55), jordanHand: worldOf(jordan, "handR"),
    piaHead: worldOf(pia, "head", 0.55), kikoHead: worldOf(kiko, "head", 0.55),
    renzHead: worldOf(renz, "head", 0.55), augieHead: worldOf(augie, "head", 0.55),
  };
};

// ---- Director: light, board, props, camera ----------------------------------------------------------------------
const val = (v, f, W) => (typeof v === "function" ? v(f, W) : v);
const mixv = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame, st = stage;
    if (!st.ready) { // interior from the first frame
      st.ready = true;
      st.hide.forEach((o) => { o.visible = false; });
      st.walls.forEach((o) => o.traverse((m) => { if (m.isMesh) m.castShadow = false; }));
    }
    animate(f, fps, st);
    updateWorld(st);
    const sir = sirenLevel(f);

    // Morning light: warm key from the east-south-east, fixed all scene so shadows keep one direction.
    st.sun.position.set(58, 24, -30);
    st.sun.intensity = 3.4 * (1 - 0.12 * sir);
    st.sun.target.position.set(0, 2, 0);
    st.sun.target.updateMatrixWorld();

    // restrained dust motes drifting in the light
    const pos = st.motes.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, -20 + random(`mx${i}`) * 40 + Math.sin(f * 0.01 + i) * 0.8,
        2 + ((random(`my${i}`) * 14 + f * 0.012 * (0.4 + random(`ms${i}`))) % 14),
        -26 + random(`mz${i}`) * 34 + Math.cos(f * 0.008 + i) * 0.6);
    }
    pos.needsUpdate = true;

    // Inconsistency Siren: red warning light as a reaction. Soft point lights plus slow beams; the board stays readable.
    st.red.forEach((l, i) => { l.intensity = 380 * sir * (i ? 1 : 0.8); });
    st.beams.forEach((b, i) => {
      b.rotation.y = f * 0.16 * (i ? -1 : 1) + i * 2;
      b.userData.mat.opacity = 0.16 * sir;
      b.visible = sir > 0.01;
    });

    // chalk crumbs: fall from the right hand once the stick gives way
    const hand = st.W.jordanHand;
    st.crumbs.forEach((c, i) => {
      const tau = (f - (A.nervous[0] + 66 + (i % 4) * 3)) / 30;
      c.mesh.visible = tau > 0 && tau < 1.6;
      if (!c.mesh.visible) return;
      const y = Math.max(DAIS + 0.04, hand[1] + c.vy * tau - 0.5 * 30 * tau * tau);
      c.mesh.position.set(hand[0] + c.vx * tau, y, hand[2] + c.vz * tau);
      c.mesh.rotation.set(tau * c.spin, tau * c.spin * 0.7, 0);
    });

    // the board: redraw only when what is written changes
    const bs = boardState(f);
    const key = JSON.stringify(bs);
    if (key !== st.boardKey) { st.boardKey = key; st.board.draw(bs); }

    // camera
    const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
    const [a, b, p0, l0, v0, p1, l1, v1] = shot;
    const e = ease(f, a, b);
    const pp = mixv(val(p0, f, st.W), val(p1, f, st.W), e), ll = mixv(val(l0, f, st.W), val(l1, f, st.W), e);
    const h = f >= AT.reveal[0] && f < SIREN[0] + 36 ? 0.004 : 0.012; // nearly still for the extreme close-up
    camera.position.set(pp[0] + h * Math.sin(f * 0.09), pp[1] + h * Math.sin(f * 0.06 + 1), pp[2]);
    camera.lookAt(ll[0], ll[1], ll[2]);
    camera.fov = v0 + (v1 - v0) * e;
    camera.updateProjectionMatrix();

    // soft warm eye light from the camera side keeps every face readable; a cool rim separates people from the hall
    const look = new THREE.Vector3(...ll);
    const dir = look.clone().sub(camera.position).normalize();
    st.fill.position.copy(camera.position).add(new THREE.Vector3(-1.5, 1.5, 0));
    st.fill.target.position.copy(look);
    st.rim.position.copy(look).addScaledVector(dir, 12).add(new THREE.Vector3(0, 7, 0));
    st.rim.target.position.copy(look);
    st.fill.target.updateMatrixWorld();
    st.rim.target.updateMatrixWorld();
  });
  return null;
};

// ---- overlay: vignette, siren glow, math panels, subtitles, fade to black ---------------------------------------
const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const sir = sirenLevel(frame);
  const flash = Math.max(0, 1 - (frame - SIREN[0]) / 5) * (frame >= SIREN[0] ? 0.35 : 0);
  const fade = interpolate(frame, [A.pushin[1] - 30, A.pushin[1] - 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const band = (pos) => ({
    position: "absolute", left: 0, right: 0, [pos]: 0, height: 300,
    backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
    WebkitMaskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
    maskImage: `linear-gradient(${pos === "top" ? "to bottom" : "to top"}, #000 0%, transparent 100%)`,
  });
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <div style={band("top")} />
      <div style={band("bottom")} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 62%, rgba(20,12,40,0.28) 100%)" }} />
      {sir > 0.01 && ( // red only at the edges: the matrix in the middle stays clean
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 45%, rgba(255,30,20,${0.42 * sir}) 100%)` }} />
      )}
      {flash > 0 && <AbsoluteFill style={{ background: `rgba(255,255,255,${flash})` }} />}
      <Panels6 frame={frame} />
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, maxHeight: 2 * 46 * 1.28 + 24,
            overflow: "hidden", padding: "10px 22px", borderRadius: 14, background: "rgba(8,6,16,0.6)", textShadow: "0 2px 4px #000" }}>
            {sub[3]}
          </div>
        </div>
      )}
      <AbsoluteFill style={{ background: `rgba(0,0,0,${fade})` }} />
    </AbsoluteFill>
  );
};

// ---- loading -----------------------------------------------------------------------------------------------------
const white = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });

const load = async () => {
  const [hall, augie, jordan, pia, kiko, renz] = await Promise.all([
    loadHall(), ...["augie", "jordan", "pia", "kiko", "renz"].map(loadRiggedCharacter)]);
  const folk = FOLK.map((e, i) => makeNPC(`npc${i}`, e.look));
  renz.sit = solveSit(renz, 2.7 - CELL); // bench seat top is y = 2.7

  // Jordan's right hand: chalk stick (crumbles) and a board eraser (toggled), with chalk dust on the skin
  const handR = new THREE.Group();
  const patchR = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), white);
  patchR.scale.set(1, 0.55, 1);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.7), white);
  stick.position.set(0.1, -0.1, -0.25);
  const eraser = new THREE.Group();
  const felt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.4), new THREE.MeshStandardMaterial({ color: "#3d3a38", roughness: 1 }));
  const wood = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: "#8a5a2e", roughness: 0.8 }));
  wood.position.y = 0.17;
  eraser.add(felt, wood);
  eraser.position.set(0, -0.1, -0.35);
  eraser.visible = false;
  handR.add(patchR, stick, eraser);
  holdProp(jordan, "R", handR, [0, 0, 0]);

  const handL = new THREE.Group(); // bigger chalk patch on the left (the nervous hand), with falling specks
  const patchL = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), white);
  patchL.scale.set(1, 0.55, 1);
  handL.add(patchL);
  const dust = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), white);
    handL.add(m);
    dust.push({ mesh: m, x: (random(`dx${i}`) - 0.5) * 0.5, z: (random(`dz${i}`) - 0.5) * 0.5 });
  }
  holdProp(jordan, "L", handL, [0, 0, 0]);

  // sweat beads on the forehead (children of the head joint, so they follow every head movement)
  const bead = new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: 0.1, metalness: 0, transparent: true, opacity: 0.85, emissive: "#3b5f78" });
  const sweat = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bead);
    m.scale.setScalar(0.001);
    (jordan.joints.head ?? jordan.joints.hips).add(m);
    return m;
  });

  // crumbs of chalk
  const crumbGeo = new THREE.BoxGeometry(0.1, 0.07, 0.09);
  const crumbs = Array.from({ length: 16 }, (_, i) => {
    const mesh = new THREE.Mesh(crumbGeo, white);
    mesh.visible = false;
    return { mesh, vx: (random(`cx${i}`) - 0.5) * 1.6, vy: 1 + random(`cy${i}`) * 2.4, vz: (random(`cz${i}`) - 0.5) * 1.2, spin: 3 + 6 * random(`cs${i}`) };
  });

  // lighting: warm sun through the windows, cool fill, soft eye light, cool rim; red siren lights (off until the siren)
  const sun = new THREE.DirectionalLight("#ffd9a6", 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 220 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  const fill = new THREE.DirectionalLight("#ffeedd", 0.5);
  const rim = new THREE.DirectionalLight("#c4d4ff", 0.8);
  const red = [[-13, 11, 3], [13, 11, 3]].map((p) => {
    const l = new THREE.PointLight("#ff2a1c", 0, 55, 1.6);
    l.position.set(...p);
    return l;
  });
  const beamGeo = new THREE.ConeGeometry(2.4, 15, 20, 1, true);
  beamGeo.translate(0, -7.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beams = [[-13, 10, 3], [13, 10, 3]].map((p) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: "#ff3b2a", transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    g.add(new THREE.Mesh(beamGeo, mat));
    g.userData.mat = mat;
    g.position.set(...p);
    g.visible = false;
    return g;
  });
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position",
    new THREE.BufferAttribute(new Float32Array(60 * 3), 3)),
    new THREE.PointsMaterial({ color: "#ffe2b0", size: 0.14, transparent: true, opacity: 0.42, depthWrite: false }));
  motes.frustumCulled = false;

  return { hall, hide: hall.hide, walls: hall.walls, augie, jordan, pia, kiko, renz, folk, dust, sweat, crumbs,
    stick, eraser, sun, fill, rim, red, beams, motes, board: makeBoard6(), boardKey: "", ready: false, W: null };
};

export const Scene6 = () => {
  const [handle] = useState(() => delayRender("Loading Scene 6", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1500 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
          <Director stage={stage} />
          <color attach="background" args={["#a9bde6"]} />
          <fog attach="fog" args={["#e6d3c0", 120, 600]} />
          {/* cool, subtle ambient fill in the shade; the warm sun does the modelling */}
          <hemisphereLight args={["#9db4ff", "#6a5f88", 0.5]} />
          {[stage.sun, stage.fill, stage.rim].map((l) => (
            <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
          {stage.red.map((l) => <primitive key={l.uuid} object={l} />)}
          {stage.beams.map((b) => <primitive key={b.uuid} object={b} />)}
          <primitive object={stage.hall.root} />
          <primitive object={stage.board.mesh} />
          <primitive object={stage.motes} />
          {stage.crumbs.map((c) => <primitive key={c.mesh.uuid} object={c.mesh} />)}
          {[stage.augie, stage.jordan, stage.pia, stage.kiko, stage.renz, ...stage.folk]
            .map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {VOICES.filter(([, file]) => file).map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
      {/* sound cues, locked to the same frames as the picture */}
      <Sequence from={SIREN[0]} layout="none"><Audio src={staticFile("audio/sting.wav")} volume={0.8} /></Sequence>
      <Sequence from={SIREN[0]} durationInFrames={90} layout="none"><Audio src={staticFile("audio/siren.wav")} volume={0.5} /></Sequence>
      <Sequence from={A.pushin[0] + 6} durationInFrames={A.black[0] - A.pushin[0] - 6} layout="none">
        <Audio src={staticFile("audio/heartbeat.wav")} volume={0.9} />
      </Sequence>
    </AbsoluteFill>
  );
};
export { DURATION };
