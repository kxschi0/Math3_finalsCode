const TAU = Math.PI * 2;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));

// Each character idles and walks a little differently so nobody moves in sync.
export const STYLES = {
  pia: { sway: 0.6, breath: 1.0, speed: 1.0, seed: 0.13, lean: 0.08 },
  kiko: { sway: 1.5, breath: 1.3, speed: 1.4, seed: 0.71, lean: 0.02 },
  renz: { sway: 0.3, breath: 0.8, speed: 0.7, seed: 0.37, lean: 0.12 },
  jordan: { sway: 0.9, breath: 0.9, speed: 0.9, seed: 0.52, lean: 0.0 },
  augie: { sway: 0.4, breath: 1.1, speed: 0.6, seed: 0.89, lean: -0.03 },
  tito: { sway: 0.8, breath: 1.0, speed: 1.1, seed: 0.24, lean: 0.1 },
};

// Pure function of its inputs: same frame in, same pose out. Always sets absolute values.
// p = { t (seconds), w (walk 0..1), phase (walk radians), headYaw, headPitch, armR, armL (raise 0..1), wave (0..1) }
export const applyPose = (rig, p) => {
  const j = rig.joints;
  const st = STYLES[rig.name] ?? STYLES.pia;
  const u = rig.H / 5.7;
  for (const key of Object.keys(j)) {
    j[key].rotation.set(0, 0, 0);
    j[key].position.copy(j[key].userData.base);
  }
  const t = p.t ?? 0, w = p.w ?? 0, phase = p.phase ?? 0;
  const ph = st.seed * TAU, sp = st.speed;
  const breath = Math.sin(TAU * 0.26 * sp * t + ph) * st.breath;
  const sway = Math.sin(TAU * 0.1 * sp * t + ph * 1.7) * st.sway;
  const look = Math.sin(TAU * 0.07 * sp * t + ph * 2.3) + 0.5 * Math.sin(TAU * 0.17 * sp * t + ph * 0.9);
  const idle = 1 - 0.7 * w;

  // idle: breathing, weight shift, small head drift
  if (j.hips) { j.hips.rotation.z += 0.03 * sway * idle; j.hips.position.x += 0.035 * u * sway * idle; }
  if (j.torso) {
    j.torso.rotation.z += -0.015 * sway * idle;
    j.torso.rotation.x += 0.015 * breath * idle - st.lean; // negative = lean forward
    j.torso.position.y += 0.02 * u * breath * idle;
  }
  if (j.head) {
    j.head.rotation.y += 0.14 * look * idle + (p.headYaw ?? 0);
    j.head.rotation.x += 0.04 * Math.sin(TAU * 0.13 * sp * t + ph) * idle + (p.headPitch ?? 0) + st.lean * 0.8; // headPitch + = look up
  }
  if (j.armR) { j.armR.rotation.z += 0.06; j.armR.rotation.x += 0.04 * breath * idle; }
  if (j.armL) { j.armL.rotation.z -= 0.06; j.armL.rotation.x -= 0.04 * breath * idle; }

  // walk
  if (w > 0) {
    const s = Math.sin(phase), c = Math.cos(phase), sL = Math.sin(phase + Math.PI), cL = Math.cos(phase + Math.PI);
    const A = 0.7 * w, F = 0.9 * w;
    if (j.legsR) { j.legsR.rotation.x += A * s; j.kneeR.rotation.x -= F * Math.max(0, c); }
    if (j.legsL) { j.legsL.rotation.x += A * sL; j.kneeL.rotation.x -= F * Math.max(0, cL); }
    if (j.armR) j.armR.rotation.x -= 0.6 * w * s;
    if (j.armL) j.armL.rotation.x += 0.6 * w * s;
    if (j.torso) { j.torso.rotation.y += 0.12 * w * s; j.torso.rotation.x -= 0.06 * w; }
    if (j.hips) j.hips.rotation.y -= 0.08 * w * s;
    j.root.position.y -= 0.03 * rig.H * w * Math.abs(s) * 0.5;
    if (!j.legsR) j.root.position.y += 0.015 * rig.H * w * Math.abs(s); // rigid fallback: just bob
  }

  // gesture: raise forward with a small anticipation dip, optional wave
  const raise = (joint, g, sign) => {
    if (!joint || !g) return;
    const e = easeInOut(g);
    const anticipation = -0.2 * Math.sin(Math.PI * Math.min(1, g * 3)) * (1 - g);
    joint.rotation.x = joint.rotation.x * (1 - e) + (1.55 * e + anticipation);
    joint.rotation.z += sign * 0.35 * Math.sin(TAU * 2.2 * t) * e * (p.wave ?? 0);
  };
  raise(j.armR, p.armR, 1);
  raise(j.armL, p.armL, -1);
};
