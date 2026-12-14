import * as THREE from "three";

// Rig for the 15-part (R15) characters. Every part stays a rigid piece on its own
// joint, so nothing is deformed. Model front is -Z, so the character's left is -X.
export const buildR15 = ({ body, acc, H, add, attach, rigRoot, joints }) => {
  const byY = (p, q) => p.c.y - q.c.y;
  const head = [...body].sort((p, q) => q.c.y - p.c.y)[0];
  const rest = body.filter((i) => i !== head);
  // Arms sit far out from the centre, legs just beside it, the two torso parts on it.
  const arm = rest.filter((i) => Math.abs(i.c.x) > 0.13 * H);
  const leg = rest.filter((i) => Math.abs(i.c.x) <= 0.13 * H && Math.abs(i.c.x) > 0.03 * H);
  const core = rest.filter((i) => Math.abs(i.c.x) <= 0.03 * H).sort(byY);
  const side = (list, s) => list.filter((i) => (s === "L" ? i.c.x < 0 : i.c.x > 0)).sort(byY);
  const parts = [side(arm, "L"), side(arm, "R"), side(leg, "L"), side(leg, "R"), core];
  if (parts.map((p) => p.length).join() !== "3,3,3,3,2") return false;
  const [aL, aR, lL, lR, [lower, upper]] = parts;

  const v = (x, y) => new THREE.Vector3(x, y, 0);
  const hipY = Math.max(lL[2].b.max.y, lR[2].b.max.y) - 0.2;
  const hips = add("hips", rigRoot, v(0, hipY));
  const waist = add("torso", hips, v(0, hipY + 0.15));
  const neckY = upper.b.max.y;
  const neck = add("head", waist, v(0, neckY));
  attach(hips, lower.m);
  attach(waist, upper.m);
  attach(neck, head.m);

  for (const [s, [hand, fore, up]] of [["L", aL], ["R", aR]]) {
    const shoulder = add("arm" + s, waist, v(up.c.x, up.b.max.y - 0.25));
    const elbow = add("elbow" + s, shoulder, v(fore.c.x, fore.b.max.y - 0.15));
    const wrist = add("wrist" + s, elbow, v(hand.c.x, hand.b.max.y - 0.05));
    attach(shoulder, up.m);
    attach(elbow, fore.m);
    attach(wrist, hand.m);
    add("hand" + s, wrist, v(hand.c.x, hand.c.y)); // prop socket
  }

  const feet = [];
  for (const [s, [foot, shin, thigh]] of [["L", lL], ["R", lR]]) {
    const hip = add("legs" + s, hips, v(thigh.c.x, hipY));
    const knee = add("knee" + s, hip, v(shin.c.x, shin.b.max.y - 0.1));
    const ankle = add("ankle" + s, knee, v(foot.c.x, foot.b.max.y - 0.05));
    attach(hip, thigh.m);
    attach(knee, shin.m);
    attach(ankle, foot.m);
    feet.push(knee, ankle);
  }

  // Accessories: anything centred above the neck follows the head (hair, hats,
  // glasses, moustache). Hanging items follow the hips; the rest follow the chest.
  for (const i of acc) {
    if (i.c.y > neckY - 0.1) attach(neck, i.m);
    else if (i.c.y < hipY) attach(hips, i.m);
    else attach(waist, i.m);
  }
  joints.feet = feet;
  return true;
};
