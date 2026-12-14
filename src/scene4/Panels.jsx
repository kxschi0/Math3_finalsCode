// 2D math graphics for Scene 4. They live in the upper part of the frame, clear of the subtitles.
import React from "react";
import { interpolate, Easing } from "remotion";
import { T } from "./timeline";

const MONO = '"Courier New",Consolas,monospace';
const HAND = '"Segoe Print","Comic Sans MS","Bradley Hand",cursive';

const k = (f, a, d = 10) => interpolate(f, [a, a + d], [0, 1],
  { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
const appear = (f, a) => ({ opacity: k(f, a), transform: `translateY(${(1 - k(f, a)) * 20}px)` });

const Card = ({ frame, from, to, top = 130, children, style }) => {
  if (frame < from || frame >= to) return null;
  const out = interpolate(frame, [to - 6, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top, left: 70, right: 70, opacity: Math.min(k(frame, from, 8), out),
      padding: "24px 30px", borderRadius: 28, background: "rgba(16,12,34,0.82)", color: "#fff",
      border: "3px solid rgba(255,214,140,0.55)", boxShadow: "0 18px 40px rgba(0,0,0,0.4)",
      fontFamily: "Arial, sans-serif", textAlign: "center", ...style }}>
      {children}
    </div>
  );
};

const Line = ({ children, size = 60, color = "#fff", style }) => (
  <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color, whiteSpace: "pre", lineHeight: 1.35, ...style }}>
    {children}
  </div>
);

const Matrix = ({ rows, size = 66 }) => (
  <div style={{ display: "inline-block", padding: "0 30px", borderLeft: "6px solid #fff", borderRight: "6px solid #fff", borderRadius: 24 }}>
    {rows.map((r, i) => <Line key={i} size={size}>{r}</Line>)}
  </div>
);

const Opening = ({ frame }) => (
  <>
    <Line size={62}>x + 2y + 3z = 0</Line>
    <Line size={62}>2x + 5y + 3z = 0</Line>
    <div style={{ height: 96, marginTop: 10, fontSize: 40, fontWeight: 700, color: "#ffd36e" }}>
      {frame < 122 && <div style={appear(frame, 20)}>(x, y, z) = (0, 0, 0){frame >= 86 ? "  → trivial" : ""}</div>}
      {frame >= 122 && frame < 304 && <div style={appear(frame, 122)}>2 equations · 3 unknowns</div>}
      {frame >= 304 && <div style={{ ...appear(frame, 304), color: "#7ff0c0" }}>may nontrivial solution din</div>}
    </div>
  </>
);

// Kiko's page. Rows are written left to right; when `wrong` is set the backwards staircase is traced.
const ROWS = [["1", "2", "0"], ["0", "0", "1"], ["0", "1", "0"]];
const LEAD = [0, 2, 1]; // column of each row's leading 1
const Paper = ({ frame, wrong }) => {
  const W = 620, CW = 150, RH = 130, X0 = 85, Y0 = 40;
  const trace = k(frame, T.pia2[0] + 8, 30);
  const centre = (i) => [X0 + CW * LEAD[i] + CW / 2, Y0 + RH * i + RH / 2];
  const path = [0, 1, 2].map((i) => centre(i).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${W} 470`} width="100%" height="100%">
      {[0, 1, 2, 3].map((i) => <line key={i} x1="10" x2={W - 10} y1={Y0 + RH * i} y2={Y0 + RH * i} stroke="#b9cdea" strokeWidth="3" />)}
      <path d={`M60 40 Q10 235 60 430 M560 40 Q610 235 560 430`} fill="none" stroke="#1c2a55" strokeWidth="8" />
      {ROWS.map((row, i) => {
        const [a, b] = T.rows[i];
        return row.map((v, j) => {
          const p = interpolate(frame, [a + ((b - a) * j) / 3, a + ((b - a) * (j + 1)) / 3], [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <g key={`${i}${j}`} opacity={p}>
              {wrong && j === LEAD[i] && <rect x={X0 + CW * j + 22} y={Y0 + RH * i + 12} width={CW - 44} height={RH - 24}
                rx="16" fill="rgba(235,60,60,0.18)" stroke="#d51f2f" strokeWidth="7" />}
              <text x={X0 + CW * j + CW / 2} y={Y0 + RH * i + RH / 2 + 30} textAnchor="middle" fontFamily={HAND}
                fontSize="88" fontWeight="700" fill="#1c2a55">{v}</text>
            </g>
          );
        });
      })}
      {wrong && (
        <g>
          <polyline points={path} fill="none" stroke="#d51f2f" strokeWidth="10" strokeLinejoin="round"
            strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - trace} />
          {trace > 0.9 && <path d={`M${centre(2)[0] + 8} ${centre(2)[1] - 46} L${centre(2)[0]} ${centre(2)[1]} L${centre(2)[0] + 48} ${centre(2)[1] - 12}`}
            fill="none" stroke="#d51f2f" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      )}
    </svg>
  );
};

const CONDITIONS = [
  [562, "Zero rows belong at the bottom."],
  [610, "Each nonzero row starts with a leading 1."],
  [660, "Each leading 1 is to the right of the one above it."],
];

export const Panels = ({ frame }) => (
  <>
    {/* 1. opening system (hidden while the camera is on the pedestal) */}
    {(frame < 276 || frame >= 308) && <Card frame={frame} from={0} to={336}><Opening frame={frame} /></Card>}

    {/* 2. Kiko writes; the page leaves the screen while Pia notices */}
    <Card frame={frame} from={342} to={430} top={420}
      style={{ background: "#fbf6e6", border: "none", borderLeft: "10px solid #d85a5a", color: "#1c2a55" }}>
      <div style={{ height: 640, rotate: "-1.5deg" }}><Paper frame={frame} /></div>
    </Card>
    <Card frame={frame} from={T.pia2[0]} to={T.conditions[0]} top={120}
      style={{ background: "#fbf6e6", left: 230, right: 230, padding: 16 }}>
      <div style={{ height: 400 }}><Paper frame={frame} wrong /></div>
      <div style={{ ...appear(frame, 512), color: "#d51f2f", fontSize: 40, fontWeight: 900 }}>HINDI REF ✗</div>
    </Card>

    {/* 3. REF conditions, then REF and RREF */}
    <Card frame={frame} from={T.conditions[0]} to={T.conditions[1]} style={{ textAlign: "left" }}>
      <div style={{ fontSize: 44, fontWeight: 900, color: "#ffd36e", textAlign: "center" }}>Row Echelon Form (REF)</div>
      {CONDITIONS.map(([at, text], i) => (
        <div key={i} style={{ ...appear(frame, at), display: "flex", gap: 18, marginTop: 18, fontSize: 38, fontWeight: 700 }}>
          <span style={{ color: "#7ff0c0" }}>✓</span><span>{text}</span>
        </div>
      ))}
    </Card>
    <Card frame={frame} from={T.ref} to={T.rref}>
      <div style={{ fontSize: 46, fontWeight: 900, color: "#ffd36e", marginBottom: 10 }}>REF</div>
      <Matrix rows={["1  2   3 | 0", "0  1  -3 | 0"]} />
    </Card>
    <Card frame={frame} from={T.rref} to={T.solution[0]}>
      <div style={{ fontSize: 46, fontWeight: 900, color: "#7ff0c0", marginBottom: 10 }}>RREF</div>
      <Matrix rows={["1  0   9 | 0", "0  1  -3 | 0"]} />
    </Card>

    {/* 4. solution */}
    <Card frame={frame} from={T.solution[0]} to={T.solution[1] + 2}>
      <Line size={56} color="#ffd36e">(x, y, z) = s(-9, 3, 1)</Line>
      <Line size={46} style={{ ...appear(frame, 858), marginTop: 14 }}>s = 0 → (0, 0, 0)    trivial</Line>
      <Line size={46} style={appear(frame, 888)} color="#7ff0c0">s = 1 → (-9, 3, 1)   nontrivial</Line>
      <Line size={46} style={appear(frame, 912)} color="#c9c4e8">s = 2 → (-18, 6, 2)  …</Line>
      <div style={{ ...appear(frame, 930), fontSize: 42, fontWeight: 900, marginTop: 14 }}>
        ∞ solutions: 2 equations cannot name one suspect
      </div>
    </Card>
  </>
);
