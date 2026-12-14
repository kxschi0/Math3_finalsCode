// Scene 5 — night investigation / traffic flow. Everything below is a pure function of useCurrentFrame().
import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { loadRiggedCharacter } from "../rig/loadRig";
import { perform, holdProp } from "../rig/actions";
import { loadNightPlaza } from "../scene1/set"; // read-only reuse of Scene 1's night plaza
import { AT, DURATION, SUBS, VOICES, PIANO_AT, ROAD_Y, CROSSING_X, SHOTS, VEHICLES, ease, span, heading,
  piaAt, kikoAt, titoAt, titoPoint, voice, vehicleX } from "./timeline";
import { makeBarrier, makeStreetSign, makeStreetlights, makeTricycle, makeClipboard, makeFlashlight,
  makeDustTrail, makeTag, makeNotebook, makeArrow } from "./set";
import { Panels5 } from "./Panels5";

const GROUND = 0.55; // top of the plaza tiles, same as Scene 1
const MOON_DIR = new THREE.Vector3(-0.55, 0.78, 0.3).normalize(); // one fixed shadow direction all scene

const place = (rig, pos, look) => {
  rig.character.position.set(pos[0], GROUND, pos[1]);
  rig.character.rotation.y = Math.PI + heading(pos, look);
};

// ---- acting ---------------------------------------------------------------------------------------------
const animate = (f, frame, fps, st) => {
  const t = frame / fps;
  const { pia, kiko, tito } = st;
  const offscreen = f >= AT.dust1[0]; // nobody is shown during the white-dust clue (Tito is off-screen)

  // Tito: counts, explains to the kids, points the flashlight along the roads, then strolls away
  {
    const a = titoAt(f);
    place(tito, a.pos, a.look);
    tito.character.visible = !offscreen;
    const point = titoPoint(f);
    const counting = 1 - ease(f, AT.observe[0] + 30, AT.observe[0] + 60);
    perform(tito, {
      t: t + 4.2, w: a.w, phase: a.phase,
      talk: voice(f, "tito"),
      point,
      carry: 0.8 * (1 - point) * (1 - 0.4 * a.w), // clipboard held up, tucked away while he points
      headYaw: 0.55 * counting * Math.sin(t * 1.7),
      headPitch: -0.1 * counting,
      shock: 0.35 * span(f, AT.kiko[1] - 40, AT.kiko[1] + 20, 10), // taken aback by the accusation
    });
    // keep the beam level with the arm: net angle = flashlight pitch + arm + elbow
    const j = tito.joints;
    const arm = (j.armR?.rotation.x ?? 0) + (j.elbowR?.rotation.x ?? 0);
    st.flash.rotation.set(-arm - 0.65 * (1 - point), Math.PI, 0);
    st.flashLight.visible = !offscreen;
  }

  // Pia: arrives, then writes in her notebook for the rest of the scene
  {
    const a = piaAt(f);
    place(pia, a.pos, a.look);
    pia.character.visible = !offscreen;
    const writing = ease(f, AT.augmented[0] - 30, AT.augmented[0] + 10);
    const talk = voice(f, "pia");
    perform(pia, {
      t: t + 1.3, w: a.w, phase: a.phase, talk,
      carry: 0.85 * writing,
      headPitch: -0.3 * writing * (1 - 0.75 * talk),
      think: 0.2 * span(f, AT.op1[0], AT.result[1], 20, 20),
      nod: 0.12 * span(f, AT.tres[1] - 40, AT.free[0] + 10, 10, 10),
    });
    if (writing > 0 && pia.joints.armR) { // scribbling
      const scribble = (1 - talk) * writing;
      pia.joints.armR.rotation.x += 0.05 * Math.sin(t * 10) * scribble;
      pia.joints.armR.rotation.z += 0.035 * Math.sin(t * 7 + 1) * scribble;
    }
    st.notebook.visible = writing > 0.02;
  }

  // Kiko: curious, then jumps to the wrong conclusion, then deflates
  {
    const a = kikoAt(f);
    place(kiko, a.pos, a.look);
    kiko.character.visible = !offscreen;
    perform(kiko, {
      t: t + 2.1, w: a.w, phase: a.phase,
      talk: voice(f, "kiko"),
      shrug: 0.5 * span(f, AT.observe[0] + 24, AT.observe[0] + 96, 12, 14),
      point: 0.9 * span(f, AT.kiko[0] + 24, AT.kiko[0] + 128, 8, 12),
      shock: 0.55 * span(f, AT.result[0] + 70, AT.kiko[0] + 60, 10, 14),
      slump: 0.6 * span(f, AT.tres[0] + 40, AT.pia[0] + 30, 24, 30),
      nod: 0.25 * span(f, AT.free[0] + 20, AT.free[0] + 100, 8, 8),
    });
  }
};

// ---- traffic, road tags and arrows -------------------------------------------------------------------------
const TAG_AT = [AT.vars[0] + 44, AT.vars[0] + 132, AT.vars[0] + 198];
const animateRoad = (f, st) => {
  VEHICLES.forEach((v, i) => {
    const car = st.cars[i];
    car.position.x = vehicleX(v, f);
  });
  st.tags.forEach((tag, i) => {
    const k = ease(f, TAG_AT[i], TAG_AT[i] + 16) * (1 - ease(f, AT.solution[1] - 14, AT.solution[1]));
    tag.visible = k > 0.01;
    tag.scale.set(5 * k, 2.5 * k, 1);
    st.arrows[i].userData.mesh.material.opacity = 0.85 * k;
  });
};

// ---- camera ----------------------------------------------------------------------------------------------------
const val = (v, f) => (typeof v === "function" ? v(f) : v);
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const cameraAt = (f) => {
  const shot = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
  const [a, b, c0, l0, h0, c1, l1, h1, drop] = shot;
  const e = ease(f, a, b);
  const pos = new THREE.Vector3(...mix(val(c0, f), val(c1, f), e));
  const look = new THREE.Vector3(...mix(val(l0, f), val(l1, f), e));
  const frameH = h0 + (h1 - h0) * e;
  const dist = pos.distanceTo(look);
  look.y += (drop * frameH) / 2;
  return { pos, look, frameH, dist };
};

const Director = ({ stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(({ camera }) => {
    const f = frame, st = stage;
    animate(f, frame, fps, st);
    animateRoad(f, st);

    const cam = cameraAt(f);
    const calm = f >= AT.dust1[0] ? 0.004 : 0.012; // the clue shots are nearly still
    camera.position.copy(cam.pos);
    camera.position.x += calm * Math.sin(f * 0.09);
    camera.position.y += calm * Math.sin(f * 0.06 + 1);
    camera.lookAt(cam.look);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(cam.frameH / (2 * cam.dist)));
    camera.updateProjectionMatrix();

    // soft cool eye light from the camera side keeps faces readable without flattening the night
    st.fill.position.copy(camera.position).add(new THREE.Vector3(0, 2, 0));
    st.fill.target.position.copy(cam.look);
    st.fill.target.updateMatrixWorld();

    // pale light over the crosswalk so the white dust reads clearly
    st.dustLight.intensity = 170 * ease(f, AT.dust1[0] - 6, AT.dust1[0] + 24);
  });
  return null;
};

// ---- overlay: vignette, math, subtitles, end fade --------------------------------------------------------------
const Overlay = () => {
  const frame = useCurrentFrame();
  const sub = SUBS.find(([a, b]) => frame >= a && frame < b);
  const fade = interpolate(frame, [DURATION - 36, DURATION - 4], [0, 0.78], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ fontFamily: "Arial, sans-serif", textAlign: "center", pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 68%, rgba(12,10,40,0.24) 100%)" }} />
      <Panels5 frame={frame} />
      {sub && (
        <div style={{ position: "absolute", bottom: 250, left: 90, right: 90, display: "flex", justifyContent: "center" }}>
          <div style={{ color: "#fff", fontSize: 46, fontWeight: 700, lineHeight: 1.28, maxHeight: 2 * 46 * 1.28 + 24,
            overflow: "hidden", padding: "10px 22px", borderRadius: 14, background: "rgba(8,6,16,0.66)", textShadow: "0 2px 4px #000" }}>
            {sub[3]}
          </div>
        </div>
      )}
      <AbsoluteFill style={{ background: `rgba(8,10,30,${fade})` }} />
    </AbsoluteFill>
  );
};

// ---- loading ---------------------------------------------------------------------------------------------------
const load = async () => {
  const [set, pia, kiko, tito] = await Promise.all([loadNightPlaza(), ...["pia", "kiko", "tito"].map(loadRiggedCharacter)]);
  set.lamps.forEach((l) => { l.visible = true; }); // every window and porch lamp is on
  [pia, kiko, tito].forEach((r) => r.character.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } }));

  const clipboard = makeClipboard();
  holdProp(tito, "L", clipboard, [0, -0.1, -0.45]);
  const flash = makeFlashlight();
  holdProp(tito, "R", flash, [0, -0.1, -0.45]);
  const flashLight = flash.children.find((c) => c.isSpotLight);
  const notebook = makeNotebook();
  holdProp(pia, "L", notebook, [0, -0.1, -0.45]);

  const props = new THREE.Group();
  props.add(makeBarrier(), makeStreetSign("KALYE TRES", 9, 60), makeDustTrail(), ...makeStreetlights());

  const cars = VEHICLES.map(([z, dir, , color]) => {
    const car = makeTricycle(color);
    car.position.set(0, ROAD_Y, z);
    car.rotation.y = dir > 0 ? 0 : Math.PI;
    props.add(car);
    return car;
  });

  // road tags and arrows: x1 east (Uno), x2 west (Dos), x3 north (Tres, closed)
  const tags = [makeTag("x1", "#6db4ff"), makeTag("x2", "#6df0a8"), makeTag("x3", "#ffb15e")];
  tags[0].position.set(11, 7.5, 51.5);
  tags[1].position.set(-11, 7.5, 51.5);
  tags[2].position.set(0, 9, 61);
  const arrows = [[10, 52, 0, "#6db4ff"], [-10, 52, Math.PI, "#6df0a8"], [0, 56, -Math.PI / 2, "#ffb15e"]].map(([x, z, ry, c]) => {
    const a = makeArrow(c, 9, 1.8);
    a.position.set(x, ROAD_Y + 0.08, z);
    a.rotation.y = ry;
    return a;
  });
  props.add(...tags, ...arrows);
  tags.forEach((t) => { t.visible = false; });

  // lighting: cool blue-violet night, soft fill so faces always read, warm pools from the streetlights
  const moon = new THREE.DirectionalLight("#a9bbff", 1.9);
  const aim = new THREE.Vector3(0, 0, 48);
  moon.position.copy(aim).addScaledVector(MOON_DIR, 110);
  moon.target.position.copy(aim);
  moon.target.updateMatrixWorld();
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.05;
  const fill = new THREE.DirectionalLight("#d6defa", 0.95);
  const dustLight = new THREE.PointLight("#d8e4ff", 0, 28, 1.5);
  dustLight.position.set(CROSSING_X, 6.5, 54);

  return { ...set, pia, kiko, tito, flash, flashLight, notebook, cars, tags, arrows, props, moon, fill, dustLight };
};

export const Scene5 = () => {
  const [handle] = useState(() => delayRender("Loading Scene 5", { timeoutInMilliseconds: 120000 }));
  const [stage, setStage] = useState(null);
  useEffect(() => { load().then((s) => { setStage(s); continueRender(handle); }).catch(cancelRender); }, [handle]);
  const sounds = VOICES.filter(([, file]) => file);
  return (
    <AbsoluteFill style={{ backgroundColor: "#141a40" }}>
      {stage && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 40, near: 0.3, far: 1200 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.25 }}>
          <Director stage={stage} />
          <color attach="background" args={["#232b66"]} />
          <fog attach="fog" args={["#2a3272", 140, 460]} />
          <hemisphereLight args={["#9fb0ff", "#5a5688", 1.25]} />
          {[stage.moon, stage.fill].map((l) => (
            <React.Fragment key={l.uuid}><primitive object={l} /><primitive object={l.target} /></React.Fragment>))}
          <primitive object={stage.dustLight} />
          <primitive object={stage.plaza} />
          {stage.lamps.map((l, i) => <primitive key={i} object={l} />)}
          <primitive object={stage.props} />
          {[stage.pia, stage.kiko, stage.tito].map((r) => <primitive key={r.name} object={r.character} />)}
        </ThreeCanvas>
      )}
      <Overlay />
      {sounds.map(([from, file]) => (
        <Sequence key={`${from}-${file}`} from={from} layout="none"><Audio src={staticFile(`audio/${file}`)} /></Sequence>
      ))}
      {/* the single piano note that ends the scene */}
      <Sequence from={PIANO_AT} layout="none"><Audio src={staticFile("audio/scene5_piano.wav")} /></Sequence>
    </AbsoluteFill>
  );
};
