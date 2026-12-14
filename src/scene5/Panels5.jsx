// 2D math graphics for Scene 5. Pure functions of the frame; they live in the top of the portrait frame,
// clear of the dialogue subtitles (bottom) and of the faces (middle).
import React from "react";
import { interpolate, Easing } from "remotion";
import { AT } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';
const C1 = "#6db4ff", C2 = "#6df0a8", C3 = "#ffb15e"; // x1 Uno, x2 Dos, x3 Tres: same colours as the road tags
const clampI = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };

const k = (f, a, d = 10) => interpolate(f, [a, a + d], [0, 1], { ...clampI, easing: Easing.out(Easing.cubic) });
const appear = (f, a) => ({ opacity: k(f, a), transform: `translateY(${(1 - k(f, a)) * 18}px)` });
const pulse = (f, p = 36) => 0.5 + 0.5 * Math.sin((f / p) * Math.PI * 2);

const Card = ({ frame, from, to, top = 110, children, style }) => {
  if (frame < from || frame >= to) return null;
  const out = interpolate(frame, [to - 8, to], [1, 0], clampI);
  return (
    <div style={{ position: "absolute", top, left: 50, right: 50, opacity: Math.min(k(frame, from, 10), out),
      padding: "22px 26px", borderRadius: 28, background: "rgba(10,8,30,0.9)", color: "#fff",
      border: "3px solid rgba(255,214,140,0.6)", boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
      fontFamily: "Arial, sans-serif", textAlign: "center", ...style }}>
      {children}
    </div>
  );
};

const Mono = ({ children, size = 54, color = "#fff", style }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, whiteSpace: "pre", lineHeight: 1.3, ...style }}>{children}</div>
);
const Note = ({ children, size = 30, color = "#cdd3ff", style }) => (
  <div style={{ fontSize: size, fontWeight: 700, color, lineHeight: 1.25, ...style }}>{children}</div>
);
const Title = ({ children }) => <div style={{ fontSize: 36, fontWeight: 900, color: "#ffd36e", marginBottom: 6 }}>{children}</div>;

// ---- junction schematic: three corners A, B, C and the three roads x1, x2, x3 --------------------
const A = [170, 175], B = [570, 75], C = [570, 275];
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

const Arrow = ({ from, to, color, w = 7 }) => {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const hx = (d) => [to[0] - 22 * Math.cos(a - d), to[1] - 22 * Math.sin(a - d)];
  return (
    <g stroke={color} fill={color} strokeWidth={w} strokeLinecap="round">
      <line x1={from[0]} y1={from[1]} x2={to[0] - 14 * Math.cos(a)} y2={to[1] - 14 * Math.sin(a)} />
      <polygon points={`${to[0]},${to[1]} ${hx(0.45)} ${hx(-0.45)}`} stroke="none" />
    </g>
  );
};

const Junction = ({ frame, ap, hot, unknown }) => {
  const edges = [
    { id: 1, p: A, q: B, color: C1, text: "x₁ · Uno", at: [300, 92] },
    { id: 2, p: A, q: C, color: C2, text: "x₂ · Dos", at: [292, 272] },
    { id: 3, p: B, q: C, color: C3, text: unknown ? "x₃ = ?" : "x₃ · Tres", at: [700, 175] },
  ];
  return (
    <svg viewBox="0 0 880 350" width="100%" style={{ display: "block" }}>
      {edges.map((e, i) => (
        <g key={e.id} opacity={ap[i]}>
          <line x1={e.p[0]} y1={e.p[1]} x2={e.q[0]} y2={e.q[1]} stroke={e.color} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={e.id === 3 ? "18 16" : undefined} opacity={e.id === 3 ? 0.8 : 0.9} />
          {e.id !== 3 && [0, 1, 2, 3].map((j) => {
            const t = (frame * 0.011 + j / 4) % 1;
            const [x, y] = lerp(e.p, e.q, t);
            return <circle key={j} cx={x} cy={y} r="9" fill="#fff" stroke="#0a0820" strokeWidth="3" />;
          })}
          {e.id === 3 && (
            <g>
              <line x1="548" y1="148" x2="592" y2="202" stroke="#ff4d4d" strokeWidth="10" strokeLinecap="round" />
              <line x1="592" y1="148" x2="548" y2="202" stroke="#ff4d4d" strokeWidth="10" strokeLinecap="round" />
            </g>
          )}
          <text x={e.at[0]} y={e.at[1]} textAnchor={e.id === 3 ? "start" : "middle"} fontSize="38" fontWeight="900"
            fontFamily={MONO} fill={e.color} stroke="#0a0820" strokeWidth="6" paintOrder="stroke">{e.text}</text>
        </g>
      ))}
      <g opacity={ap[3]}>
        <Arrow from={[10, 175]} to={[140, 175]} color="#fff" />
        <text x="76" y="150" textAnchor="middle" fontSize="40" fontWeight="900" fontFamily={MONO} fill="#fff">100</text>
        <Arrow from={[600, 75]} to={[780, 75]} color="#fff" />
        <text x="700" y="52" textAnchor="middle" fontSize="40" fontWeight="900" fontFamily={MONO} fill="#fff">40</text>
        <Arrow from={[600, 275]} to={[780, 275]} color="#fff" />
        <text x="700" y="252" textAnchor="middle" fontSize="40" fontWeight="900" fontFamily={MONO} fill="#fff">60</text>
      </g>
      {[[A, "A"], [B, "B"], [C, "C"]].map(([p, name], i) => (
        <g key={name} opacity={ap[3]}>
          {hot === i && <circle cx={p[0]} cy={p[1]} r={44 + 6 * pulse(frame)} fill="none" stroke="#ffd36e" strokeWidth="7" opacity={0.6 + 0.4 * pulse(frame)} />}
          <circle cx={p[0]} cy={p[1]} r="30" fill="#1b1740" stroke={hot === i ? "#ffd36e" : "#fff"} strokeWidth="6" />
          <text x={p[0]} y={p[1] + 13} textAnchor="middle" fontSize="38" fontWeight="900" fontFamily={MONO} fill="#fff">{name}</text>
        </g>
      ))}
    </svg>
  );
};

// ---- augmented matrix -----------------------------------------------------------------------------
const CELL = 106;
const fmt = (n) => (n < 0 ? `−${-n}` : `${n}`);
const Matrix = ({ rows, marks, frame }) => (
  <div style={{ display: "inline-block", position: "relative", padding: "6px 22px", margin: "6px 0" }}>
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 22, borderLeft: "7px solid #fff", borderTop: "7px solid #fff", borderBottom: "7px solid #fff", borderRadius: "18px 0 0 18px" }} />
    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 22, borderRight: "7px solid #fff", borderTop: "7px solid #fff", borderBottom: "7px solid #fff", borderRadius: "0 18px 18px 0" }} />
    {rows.map((r, i) => {
      const m = marks[i];
      const bg = m === "dst" ? "rgba(255,211,110,0.28)" : m === "src" ? "rgba(109,180,255,0.26)"
        : m === "same" ? "rgba(109,240,168,0.24)" : m === "zero" ? `rgba(255,77,77,${0.2 + 0.2 * pulse(frame)})` : "transparent";
      return (
        <div key={i} style={{ display: "flex", alignItems: "center", borderRadius: 14, background: bg, padding: "2px 0" }}>
          <div style={{ width: 70, fontFamily: MONO, fontWeight: 700, fontSize: 36, color: "#b9c1ff", textAlign: "left", paddingLeft: 10 }}>r{["₁", "₂", "₃"][i]}</div>
          {r.map((v, j) => (
            <React.Fragment key={j}>
              {j === 3 && <div style={{ width: 6, height: 66, background: "#fff", margin: "0 12px", borderRadius: 3 }} />}
              <div style={{ width: CELL, textAlign: "right", fontFamily: MONO, fontWeight: 700, fontSize: 64, color: "#fff", paddingRight: 10 }}>{fmt(v)}</div>
            </React.Fragment>
          ))}
        </div>
      );
    })}
  </div>
);

// Frames at which each row operation lands on the matrix.
const A1 = AT.op1[0] + 110, A2 = AT.op2[0] + 40, A3 = AT.op3[0] + 60;
const rowsAt = (f) => [
  [1, 1, 0, 100],
  f >= A2 ? [0, 1, 1, 60] : f >= A1 ? [0, -1, -1, -60] : [1, 0, -1, 40],
  f >= A3 ? [0, 0, 0, 0] : [0, 1, 1, 60],
];

const MatrixCard = ({ frame }) => {
  const rows = rowsAt(frame);
  const marks = ["", "", ""];
  let label = "", calc = "", note = "", noteColor = "#7ff0c0";
  const inOp = (id, from = 0) => frame >= AT[id][0] + from && frame < AT[id][1];
  if (inOp("op1", 30)) { marks[0] = "src"; marks[1] = "dst"; }
  if (inOp("op2", 20)) marks[1] = "dst";
  if (frame >= AT.op2[0] + 90 && frame < AT.op3[0] + 30) { marks[2] = "same"; marks[1] = "same"; }
  if (inOp("op3", 30)) { marks[1] = "src"; marks[2] = "dst"; }
  if (frame >= AT.result[0] + 14) marks[2] = "zero";

  if (frame < AT.op1[0]) { label = "Augmented matrix"; calc = frame >= AT.augmented[0] + 120 ? "Row reduce tayo" : ""; }
  else if (frame < AT.op2[0]) {
    label = "−r₁ + r₂ → r₂";
    if (frame >= AT.op1[0] + 60) calc = "(1, 0, −1, 40) − (1, 1, 0, 100) = (0, −1, −1, −60)";
  } else if (frame < AT.op3[0]) {
    label = "(−1) · r₂ → r₂";
    if (frame >= AT.op2[0] + 8) calc = "(0, −1, −1, −60) × (−1) = (0, 1, 1, 60)";
    if (frame >= AT.op2[0] + 90) note = "Pareho na ang Row 2 at Row 3!";
  } else if (frame < AT.result[0]) {
    label = "−r₂ + r₃ → r₃";
    if (frame >= AT.op3[0] + 24) calc = "(0, 1, 1, 60) − (0, 1, 1, 60) = (0, 0, 0, 0)";
  } else {
    label = "Zero row:  0 = 0";
    calc = "3 variable, 2 pivot  →  1 free variable";
    if (frame >= AT.kiko[0]) { note = "Zero row  ⇒  infinitely many solutions"; noteColor = "#ffd36e"; }
  }

  const sys = ["x₁ + x₂ = 100", "x₁ − x₃ = 40", "x₂ + x₃ = 60"];
  return (
    <>
      <div style={{ display: "flex", justifyContent: "center", gap: 34, marginBottom: 4 }}>
        {sys.map((t, i) => <Mono key={i} size={32} color="#b9c1ff">{t}</Mono>)}
      </div>
      <Matrix rows={rows} marks={marks} frame={frame} />
      <div style={{ minHeight: 190 }}>
        <Mono size={46} color="#ffd36e" style={{ opacity: label ? 1 : 0 }}>{label}</Mono>
        {calc && <Mono size={31} color="#fff" style={{ marginTop: 4 }}>{calc}</Mono>}
        {note && <Note size={36} color={noteColor} style={{ marginTop: 8 }}>{note}</Note>}
      </div>
    </>
  );
};

// ---- all graphics -----------------------------------------------------------------------------------
export const Panels5 = ({ frame }) => {
  const V = AT.vars[0];
  const ap = [k(frame, V + 44, 14), k(frame, V + 112, 14), k(frame, V + 180, 14), k(frame, V + 30, 18)];
  const hot = frame >= AT.eq1[0] && frame < AT.eq1[1] ? 0 : frame >= AT.eq2[0] && frame < AT.eq2[1] ? 1 : frame >= AT.eq3[0] && frame < AT.eq3[1] ? 2 : -1;
  const F = AT.free[0], S = AT.solution[0];

  return (
    <>
      {/* 1. the junction and the three equations */}
      <Card frame={frame} from={V + 20} to={AT.augmented[0] + 6}>
        <Title>Bilang ng sasakyan kada oras</Title>
        <Junction frame={frame} ap={ap} hot={hot} />
        <div style={{ minHeight: 215, marginTop: 4 }}>
          {[["x₁ + x₂ = 100", "A: 100 ang pumapasok, hati sa Uno at Dos", AT.eq1[0] + 14],
            ["x₁ − x₃ = 40", "B: 40 ang lumalabas, x₁ = 40 + x₃", AT.eq2[0] + 14],
            ["x₂ + x₃ = 60", "C: 60 ang lumalabas, galing sa Dos at Tres", AT.eq3[0] + 14]].map(([eq, why, at], i) => frame >= at && (
            <div key={i} style={{ ...appear(frame, at), display: "flex", alignItems: "baseline", justifyContent: "center", gap: 22 }}>
              <Mono size={50} color={hot === i ? "#ffd36e" : "#fff"}>{eq}</Mono>
              <Note size={25}>{why}</Note>
            </div>
          ))}
        </div>
      </Card>

      {/* 2. augmented matrix, the three row operations and the zero row */}
      <Card frame={frame} from={AT.augmented[0]} to={AT.tres[0] + 6}>
        <MatrixCard frame={frame} />
      </Card>

      {/* 3. Kalye Tres is closed, so x3 was never counted */}
      <Card frame={frame} from={AT.tres[0]} to={F + 6}>
        <Title>Kalye Tres — sarado, ginagawa pa</Title>
        <Junction frame={frame} ap={[1, 1, 1, 1]} hot={-1} unknown />
        <Note size={36} color={C3} style={{ ...appear(frame, AT.tres[0] + 40), marginTop: 6 }}>Hindi pa nabibilang ang x₃</Note>
        <Note size={30} style={{ ...appear(frame, AT.tres[0] + 110), marginTop: 6 }}>Kaya x₃ ang free variable</Note>
      </Card>

      {/* 4. back-substitution and the general solution */}
      <Card frame={frame} from={F} to={AT.settle[1]}>
        <div style={{ textAlign: "left", paddingLeft: 10 }}>
          <div style={appear(frame, F + 16)}><Mono size={44} color={C3}>Hayaan  x₃ = s</Mono></div>
          <div style={{ ...appear(frame, F + 112), marginTop: 10 }}>
            <Note size={26} color="#b9c1ff">Row 2:  x₂ + x₃ = 60</Note>
            <Mono size={44} color={C2}>x₂ = 60 − s</Mono>
          </div>
          <div style={{ ...appear(frame, F + 216), marginTop: 10 }}>
            <Note size={26} color="#b9c1ff">Row 1:  x₁ + x₂ = 100</Note>
            <Mono size={40} color={C1}>x₁ = 100 − (60 − s) = 40 + s</Mono>
          </div>
        </div>
        {frame >= S && (
          <div style={{ ...appear(frame, S + 12), marginTop: 18, padding: "12px 10px", borderRadius: 20, border: "5px solid #ffd36e", background: "rgba(255,211,110,0.12)" }}>
            <Mono size={43} color="#ffd36e">(x₁, x₂, x₃) = (40 + s, 60 − s, s)</Mono>
          </div>
        )}
        {frame >= S + 90 && (
          <div style={appear(frame, S + 90)}>
            <Note size={28} style={{ marginTop: 12 }}>s = 0 → (40, 60, 0)      s = 10 → (50, 50, 10)</Note>
          </div>
        )}
        {frame >= S + 150 && <Note size={30} color="#7ff0c0" style={{ ...appear(frame, S + 150), marginTop: 8 }}>Hindi pa matutukoy ang s hangga't sarado ang Kalye Tres</Note>}
      </Card>

      {/* 5. the alibi equation: a small, easy-to-miss caption */}
      {frame >= AT.alibi3[0] + 40 && frame < AT.quiet[1] && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 410, display: "flex", justifyContent: "center",
          opacity: Math.min(k(frame, AT.alibi3[0] + 40, 16), 1 - k(frame, AT.quiet[1] - 14, 14)) * 0.92 }}>
          <div style={{ padding: "8px 24px", borderRadius: 14, background: "rgba(10,8,30,0.78)", border: "2px solid rgba(255,255,255,0.4)" }}>
            <Mono size={38} color="#ffffff">2x − y + z = 3</Mono>
          </div>
        </div>
      )}

      {/* 6. the crossing time, kept small */}
      {frame >= AT.dust1[0] + 16 && frame < AT.dust2[0] + 20 && (
        <div style={{ position: "absolute", left: 70, top: 130, ...appear(frame, AT.dust1[0] + 16), opacity: Math.min(k(frame, AT.dust1[0] + 16, 14), 1 - k(frame, AT.dust2[0] + 6, 14)) }}>
          <div style={{ padding: "6px 20px", borderRadius: 12, background: "rgba(10,8,30,0.7)", border: "2px solid rgba(255,255,255,0.35)" }}>
            <Mono size={40} color="#e9eeff">11:55</Mono>
          </div>
        </div>
      )}
    </>
  );
};
