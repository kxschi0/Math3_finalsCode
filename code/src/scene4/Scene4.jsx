import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp, ground } from "../rig/actions";
import { T, SUBS, VOICES, SFX, SHOTS, heading, piaPos, piaAt, jordanPos, jordanAt, kikoPos, kikoAt,
  augieAt, lampPose, speaking, storyAt, screenAt } from "./timeline";
import { loadAfternoonPlaza, makeDust, makeKey, makePaper, makeHandprint, PIVOT } from "./set";
import { Panels } from "./Panels";

const GROUND = 0.64; // top of the plaza tiles
const PRINT_FROM = T.print[0];
const SUN_DIR = new THREE.Vector3(-0.72, 0.46, 0.52).normalize(); // fixed: one shadow direction all scene

const ease = (f, a, b) => interpolate(f, [a, b], [0, 1],
  { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
const span = (f, a, b, rise = 8, fall = 8) => ease(f, a, a + rise) * (1 - ease(f, b - fall, b));
const pulse = (f, a, b) => span(f, a, b, (b - a) / 2, (b - a) / 2);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

const place = (rig, pos, look, lift = 0) => {
  rig.character.position.set(pos[0], GROUND + lift, pos[1]);
  rig.character.rotation.y = Math.PI + heading(pos, look);
};

// ---- camera maths ------------------------------------------------------------
const subjectPos = (sub, f) => {
  if (sub === "pia") return piaPos(f);
  if (sub === "kiko") return kikoPos(f);
  if (sub === "jordan") return jordanPos(f);
  if (sub === "mid") return mix(piaPos(f), jordanPos(f), 0.5);
  return null;
};

const cameraAt = (f) => {
  const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
  const [a, b, sub, h, c0, l0, h0, c1, l1, h1, drop, still] = shot;
  const e = still ? 0 : ease(f, a, b);
  const c = mix(c0, c1, e), l = mix(l0, l1, e), frameH = h0 + (h1 - h0) * e;
  const feet = subjectPos(sub, f);
  const world = ([fw, rt, up]) => feet
    ? new THREE.Vector3(feet[0] + Math.sin(h) * fw - Math.cos(h) * rt, GROUND + up,
      feet[1] + Math.cos(h) * fw + Math.sin(h) * rt)
    : new THREE.Vector3(fw, rt, up); // absolute [x, y, z]
  const pos = world(c), look = world(l);
  const dist = pos.distanceTo(look);
  look.y += (drop * frameH) / 2; // pushes the subject down to leave room for the math panel
  return { pos, look, frameH, dist, still };
};

// Handprint: square-on to the sleeve, wherever the posed arm has put it.
const printCamera = (f, st) => {
  const arm = st.pia.joints.armL;
  st.pia.character.updateMatrixWorld(true);
  const look = arm.localToWorld(st.centre.clone());
  const out = new THREE.Vector3(-1, 0, 0).applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()));
  const push = ease(f, T.print[0], T.hold[0]);
  const pos = look.clone().addScaledVector(out, 3.6 - 0.5 * push);
  const frameH = 2.3 - 0.65 * push;
  return { pos, look, frameH, dist: pos.distanceTo(look), still: true };
};

// Brass key: front three-quarter view on Augie's right hand and hip.
const keyCamera = (f, st) => {
  const a = augieAt(f);
  const h = heading(a.pos, a.look);
  const world = (fw, rt, up) => new THREE.Vector3(a.pos[0] + Math.sin(h) * fw - Math.cos(h) * rt, GROUND + up,
    a.pos[1] + Math.cos(h) * fw + Math.sin(h) * rt);
  const push = ease(f, T.keyShot, T.keyGone);
  const pos = world(5.2 - 0.5 * push, 3.4, 3.5), look = world(0.5, 1.0, 2.85);
  return { pos, look, frameH: 3.6 - 0.4 * push, dist: pos.distanceTo(look), still: true };
};

// ---- acting ------------------------------------------------------------------
const animate = (f, frame, fps, st) => {
  const t = frame / fps;
  const { pia, kiko, jordan, augie } = st;

  // Kiko: sure of himself, then corrected
  {
    const a = kikoAt(f);
    place(kiko, a.pos, a.look);
    kiko.character.visible = f < T.keyShot; // he would block the key shot
    const writing = span(f, T.writing[0], 486, 10, 10);
    st.paper.visible = f >= T.writing[0] - 4 && f < T.conditions[0];
    perform(kiko, {
      t: t + 2.1, w: a.w, phase: a.phase,
      talk: speaking(f, "kiko") ? 1 : 0,
      shrug: 0.55 * span(f, 40, 84, 10, 14),
      carry: 0.75 * writing,
      headPitch: -0.22 * writing * (1 - span(f, 448, 486, 10, 8)),
      nod: 0.3 * pulse(f, 446, 486),
      slump: 0.6 * span(f, 505, 640, 24, 30),
      shock: 0.5 * span(f, 496, 540, 8, 14) + 0.85 * span(f, 996, 1050, 6, 16),
    });
  }

  // Pia: focused and knowledgeable
  {
    const a = piaAt(f);
    const hop = 0.18 * pulse(f, T.grab, T.grab + 18);
    place(pia, a.pos, a.look, hop);
    const still = f >= PRINT_FROM;
    perform(pia, {
      t: still ? 40 : t + 1.3, w: a.w, phase: a.phase,
      talk: still ? 0 : speaking(f, "pia") ? 1 : 0,
      point: 0.7 * pulse(f, 126, 168) + 0.8 * span(f, 488, 540, 10, 12),
      think: 0.5 * span(f, 430, 486, 14, 8),
      shake: 0.5 * pulse(f, 486, 516),
      shock: 0.6 * span(f, 973, 994, 4, 6) + 0.45 * span(f, 1016, 1046, 5, 18),
      headPitch: -0.14 * span(f, 436, 486, 10, 6) + 0.3 * span(f, 970, 992, 4, 6), // looks up at the lamp
      armR: 0.95 * span(f, 990, 1020, 4, 8), // reaches for Jordan's hand
    });
    const stumble = pulse(f, T.grab, T.release + 10);
    if (pia.joints.torso) pia.joints.torso.rotation.z += 0.28 * stumble;
    if (still) pia.joints.armL.rotation.set(0.3, 0, -0.45); // arm held clear of her body, print outward
    st.print.visible = f >= T.release;
  }

  // Jordan: calm and helpful; the rescue is crouch, burst, reach, settle
  {
    const a = jordanAt(f);
    place(jordan, a.pos, a.look);
    const crouch = pulse(f, 966, 980);
    perform(jordan, {
      t: t + 3, run: a.run, w: a.w, phase: a.phase,
      talk: speaking(f, "jordan") ? 0.85 : 0,
      nod: 0.25 * pulse(f, 790, 816) + 0.2 * pulse(f, 1062, 1084),
      point: span(f, 982, 1024, 8, 8),
      armL: 0.8 * span(f, 984, 1024, 8, 8),
      slump: 0.9 * crouch + 0.7 * span(f, 974, 1008, 6, 14),
    });
    if (crouch > 0 && jordan.joints.kneeL) {
      for (const s of ["L", "R"]) {
        jordan.joints["legs" + s].rotation.x += 0.55 * crouch;
        jordan.joints["knee" + s].rotation.x -= 1.0 * crouch;
      }
      if (jordan.isR15) ground(jordan, 0);
    }
  }

  // Mayor Augie: walks up during the math; pockets the key in his own shot
  {
    const a = augieAt(f);
    const shot = f >= T.keyShot;
    place(augie, a.pos, a.look);
    perform(augie, {
      t: shot ? 40 : t + 5, w: a.w, phase: a.phase,
      shock: 0.6 * span(f, 1010, 1060, 8, 18),
    });
    const show = ease(f, T.keyUp - 2, T.keyUp + 8);      // hand comes up with the key
    const tuck = ease(f, T.keyPocket, T.keyPocket + 14); // travels down to the pocket
    const slip = ease(f, T.keyPocket + 14, T.keyGone);   // slides inside
    if (shot) {
      const j = augie.joints;
      if (j.armR) { j.armR.rotation.x += 0.3 * show - 0.1 * tuck; j.armR.rotation.z -= 0.1 * show + 0.22 * tuck; }
      if (j.elbowR) j.elbowR.rotation.x += 1.45 * show - 0.95 * tuck;
    }
    st.key.position.set(0, -0.15 - 0.3 * slip, -0.35 + 0.25 * slip);
    st.key.scale.setScalar(1.35 * (1 - 0.75 * slip));
    st.key.visible = shot && f < T.keyGone;
    st.pocket.visible = shot;
  }
};

const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = storyAt(frame), st = stage;
    animate(f, frame, fps, st);

    const lamp = lampPose(f);
    st.lamp.position.set(PIVOT.x + lamp.dx, PIVOT.y + lamp.dy, PIVOT.z);
    st.lamp.rotation.z = lamp.rz;
    st.roll.rotation.y = lamp.ry;
    st.dust.update(f - T.impact);

    const cam = f >= T.keyShot ? keyCamera(f, st) : f >= PRINT_FROM ? printCamera(f, st) : cameraAt(f);
    const shake = f >= T.impact ? 0.14 * Math.exp(-(f - T.impact) / 6) : 0;
    const drift = cam.still ? 0 : 0.012;
    camera.position.copy(cam.pos);
    camera.position.x += drift * Math.sin(f * 0.09) + shake * Math.sin(f * 2.7);
    camera.position.y += drift * Math.sin(f * 0.06 + 1) + shake * Math.sin(f * 3.9);
    camera.lookAt(cam.look);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(cam.frameH / (2 * cam.dist)));
    camera.updateProjectionMatrix();

    // soft warm eye light from the camera side keeps faces readable
    st.fill.position.copy(camera.position).add(new THREE.Vector3(0, 2, 0));
    st.fill.target.position.copy(cam.look);
    st.fill.target.updateMatrixWorld();
  });
  return null;
};

const Overlay = () => {
  const frame = storyAt(useCurrentFrame());
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const writing = frame >= 342 && frame < 430;
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(30,14,50,0.3) 100%)" }} />
      {writing && <AbsoluteFill style={{ background: "rgba(20,12,36,0.35)" }} />}
      <Panels frame={frame} />
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, maxHeight: 2 * 46 * 1.28 + 24,
            overflow: "hidden", padding: "10px 22px", borderRadius: 14, background: "rgba(8,6,16,0.6)",
            textShadow: "0 2px 4px #000" }}>
            {sub[2]}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const load = async () => {
  const [set, pia, kiko, jordan, augie] = await Promise.all([
    loadAfternoonPlaza(), ...["pia", "kiko", "jordan", "augie"].map(loadRiggedCharacter)]);
  [pia, kiko, jordan, augie].forEach((r) => r.character.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }));

  const { decal, centre } = makeHandprint(pia); // must run before anything poses Pia
  const paper = makePaper();
  holdProp(kiko, "L", paper, [0, -0.1, -0.45]);
  const key = makeKey();
  holdProp(augie, "R", key, [0, -0.15, -0.35]);
  // the pocket opening on his right hip
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.05),
    new THREE.MeshStandardMaterial({ color: "#15101a", roughness: 1 }));
  const hips = augie.joints.hips;
  pocket.position.set(0.66 - hips.userData.p.x, 2.45 - hips.userData.p.y, -0.54);
  hips.add(pocket);

  const sun = new THREE.DirectionalLight("#ffc27a", 3.1);
  const sunAim = new THREE.Vector3(5, 0, 0);
  sun.position.copy(sunAim).addScaledVector(SUN_DIR, 110);
  sun.target.position.copy(sunAim);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 240 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  const fill = new THREE.DirectionalLight("#ffe6cf", 0.45);

  return { ...set, pia, kiko, jordan, augie, paper, key, pocket, print: decal, centre,
    dust: makeDust(), sun, fill };
};

export const Scene4 = () => {
  const [handle] = useState(() => delayRender("Loading Scene 4", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  // nothing is allowed to start inside the silent handprint hold
  const sounds = [...VOICES, ...SFX].filter(([from, file]) => file && !(from >= T.hold[0] && from < T.hold[1]));
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1200 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
          <Director stage={stage} />
          <color attach="background" args={["#b7bfe0"]} />
          <fog attach="fog" args={["#e3c3ab", 90, 520]} />
          <hemisphereLight args={["#98a4ff", "#6d5578", 0.85]} />
          {[stage.sun, stage.fill].map((l) => (
            <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
          <primitive object={stage.plaza} />
          <primitive object={stage.lamp} />
          <primitive object={stage.dust.points} />
          {[stage.pia, stage.kiko, stage.jordan, stage.augie].map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {sounds.map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={screenAt(from)} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};
