import React from "react";
import { C, OLD, TYPE } from "./kit";

// The ad's cast, drawn as comic SVG with thick ink outlines. People share one rig (head, torso, two arms at an angle,
// legs) with a costume per character and an expression; the CV is a paper page with a PDF cap and stick limbs.

export type Expr = "panic" | "sad" | "happy" | "idea" | "talk" | "cry" | "calm" | "wow";
type Who = "sabbir" | "ma" | "tuli" | "rubel";
const INK = C.ink, SW = 6;

const Face: React.FC<{ expr: Expr; look?: number; blink?: boolean; talk?: number; who: Who }> = ({ expr, look = 0, blink, talk = 0, who }) => {
  const eyeY = 140, lx = 122 + look * 6, rx = 178 + look * 6;
  const big = expr === "panic" || expr === "wow";
  const brow = expr === "panic" ? -18 : expr === "sad" || expr === "cry" ? 16 : expr === "idea" || expr === "wow" ? -10 : 0;
  return (
    <g>
      {/* brows */}
      <path d={`M${104} ${112 - (brow < 0 ? 6 : 0)} L${136} ${112 + brow * 0.5}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d={`M${164} ${112 + brow * 0.5} L${196} ${112 - (brow < 0 ? 6 : 0)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      {/* eyes */}
      {blink ? <g stroke={INK} strokeWidth={5} strokeLinecap="round"><path d="M110 142 h26" /><path d="M164 142 h26" /></g> : (
        <g>
          <ellipse cx={123} cy={eyeY} rx={big ? 17 : 13} ry={big ? 19 : 15} fill="#fff" stroke={INK} strokeWidth={4} />
          <ellipse cx={177} cy={eyeY} rx={big ? 17 : 13} ry={big ? 19 : 15} fill="#fff" stroke={INK} strokeWidth={4} />
          <circle cx={lx} cy={eyeY + 2} r={big ? 5 : 7} fill={INK} /><circle cx={rx} cy={eyeY + 2} r={big ? 5 : 7} fill={INK} />
        </g>
      )}
      {/* mouth */}
      {expr === "panic" && <ellipse cx={150} cy={190} rx={16} ry={14 + talk * 6} fill="#5A1A1A" stroke={INK} strokeWidth={4} />}
      {expr === "wow" && <ellipse cx={150} cy={190} rx={14} ry={16} fill="#5A1A1A" stroke={INK} strokeWidth={4} />}
      {(expr === "happy" || expr === "idea") && <path d={`M124 180 Q150 ${208 + talk * 8} 176 180 Z`} fill="#5A1A1A" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
      {expr === "talk" && <ellipse cx={150} cy={188} rx={14} ry={4 + talk * 10} fill="#5A1A1A" stroke={INK} strokeWidth={4} />}
      {expr === "calm" && <path d="M130 186 Q150 198 170 186" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
      {(expr === "sad" || expr === "cry") && <path d="M130 196 Q150 180 170 196" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />}
      {who !== "rubel" && <g opacity={0.35}><circle cx={104} cy={170} r={10} fill={C.coral} /><circle cx={196} cy={170} r={10} fill={C.coral} /></g>}
    </g>
  );
};

/** a person; arms are angles in degrees from hanging straight down (positive = outward / up) */
export const Person: React.FC<{ who: Who; x: number; y: number; s?: number; expr?: Expr; armL?: number; armR?: number; look?: number; blink?: boolean; talk?: number;
  sweat?: number; tears?: number; bob?: number; flip?: boolean; phone?: boolean }> =
  ({ who, x, y, s = 1, expr = "calm", armL = 8, armR = 8, look = 0, blink, talk = 0, sweat = 0, tears = 0, bob = 0, flip, phone }) => {
    const top = who === "rubel" ? "#1E1E22" : who === "ma" ? C.sari : who === "tuli" ? C.frock : C.shirt;
    const legs = who === "tuli" ? "#3A3A44" : who === "rubel" ? "#2B2B33" : "#33405A";
    const tall = who === "tuli" ? 0.78 : 1;
    const arm = (side: -1 | 1, ang: number) => {
      const sx = 150 + side * 58, sy = 262;
      const a = (side * ang * Math.PI) / 180, len = 150;
      const ex = sx + Math.sin(a) * len * (side === 1 ? 1 : 1), ey = sy + Math.cos(a) * len;
      return (
        <g>
          <path d={`M${sx} ${sy} L${ex} ${ey}`} stroke={INK} strokeWidth={36} strokeLinecap="round" />
          <path d={`M${sx} ${sy} L${ex} ${ey}`} stroke={top} strokeWidth={26} strokeLinecap="round" />
          <circle cx={ex} cy={ey} r={17} fill={C.skin} stroke={INK} strokeWidth={5} />
        </g>
      );
    };
    return (
      <svg width={300 * s} height={640 * s} viewBox="0 0 300 640" style={{ position: "absolute", left: x - 150 * s, top: y - 640 * s + bob, overflow: "visible", transform: flip ? "scaleX(-1)" : undefined }}>
        <g transform={`translate(150 640) scale(${tall}) translate(-150 -640)`}>
          <ellipse cx={150} cy={632} rx={95} ry={12} fill="rgba(0,0,0,0.18)" />
          {/* legs / skirt */}
          {who === "ma" ? (
            <path d="M92 400 L70 618 H230 L208 400 Z" fill={C.sari} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          ) : who === "tuli" ? (
            <g><path d="M120 470 V610 M180 470 V610" stroke={INK} strokeWidth={30} strokeLinecap="round" /><path d="M120 470 V610 M180 470 V610" stroke={C.skin} strokeWidth={20} strokeLinecap="round" /></g>
          ) : (
            <g><path d="M118 410 L112 612 M182 410 L188 612" stroke={INK} strokeWidth={46} strokeLinecap="round" /><path d="M118 410 L112 612 M182 410 L188 612" stroke={legs} strokeWidth={34} strokeLinecap="round" /></g>
          )}
          <ellipse cx={108} cy={620} rx={30} ry={12} fill={INK} /><ellipse cx={192} cy={620} rx={30} ry={12} fill={INK} />
          {/* arms behind for the far side */}
          {arm(-1, armL)}
          {/* torso */}
          {who === "tuli"
            ? <path d="M96 240 Q150 222 204 240 L236 480 H64 Z" fill={C.frock} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            : <rect x={88} y={236} width={124} height={190} rx={36} fill={top} stroke={INK} strokeWidth={SW} />}
          {who === "sabbir" && <g><path d="M136 240 L150 262 L164 240" fill="#fff" stroke={INK} strokeWidth={4} /><path d="M150 258 L140 300 L150 360 L160 300 Z" fill={C.tie} stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>}
          {who === "ma" && <path d="M88 260 Q160 300 212 420 L212 300 Q190 250 150 240 Z" fill={C.sariB} stroke={INK} strokeWidth={4} opacity={0.95} />}
          {arm(1, armR)}
          {phone && <rect x={150 + 58 + Math.sin((armR * Math.PI) / 180) * 150 - 20} y={262 + Math.cos((armR * Math.PI) / 180) * 150 - 60} width={40} height={70} rx={8} fill="#222" stroke={INK} strokeWidth={4} />}
          {/* neck and head */}
          <rect x={132} y={196} width={36} height={50} fill={C.skin} stroke={INK} strokeWidth={5} />
          {who === "ma" && <path d="M64 150 C64 40 236 40 236 150 L246 250 C200 222 100 222 54 250 Z" fill={C.sari} stroke={INK} strokeWidth={SW} />}
          <circle cx={150} cy={140} r={74} fill={C.skin} stroke={INK} strokeWidth={SW} />
          {/* hair / hat */}
          {who === "sabbir" && <path d="M78 130 C70 60 130 40 170 52 C210 58 232 90 224 134 C210 100 180 92 150 98 C120 92 96 104 78 130 Z" fill={C.hair} stroke={INK} strokeWidth={5} />}
          {who === "tuli" && <g><path d="M78 132 C70 66 230 66 222 132 C200 100 100 100 78 132 Z" fill={C.hair} stroke={INK} strokeWidth={5} /><circle cx={70} cy={130} r={24} fill={C.hair} stroke={INK} strokeWidth={5} /><circle cx={230} cy={130} r={24} fill={C.hair} stroke={INK} strokeWidth={5} /><circle cx={78} cy={112} r={8} fill={C.coral} /><circle cx={222} cy={112} r={8} fill={C.coral} /></g>}
          {who === "ma" && <path d="M92 112 C110 78 190 78 208 112 C190 100 110 100 92 112 Z" fill={C.hair} />}
          {who === "rubel" && <g><path d="M74 122 C70 40 230 40 226 122 C200 104 100 104 74 122 Z" fill="#8A8A90" stroke={INK} strokeWidth={5} />{Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M${96 + i * 18} 70 V112`} stroke="#6F6F76" strokeWidth={4} />)}
            <path d="M96 176 C100 222 200 222 204 176 C196 200 104 200 96 176 Z" fill="#2A2420" /><path d="M126 176 Q150 168 174 176" stroke="#2A2420" strokeWidth={8} fill="none" /></g>}
          <Face expr={expr} look={look} blink={blink} talk={talk} who={who} />
          {/* sweat and tears */}
          {sweat > 0 && <g opacity={sweat}><path d="M226 92 q14 22 0 30 q-14 -8 0 -30 Z" fill="#8FD3FF" stroke={INK} strokeWidth={3} /><path d="M70 110 q12 18 0 26 q-12 -8 0 -26 Z" fill="#8FD3FF" stroke={INK} strokeWidth={3} /></g>}
          {tears > 0 && <g opacity={tears}><path d={`M116 158 q-4 ${20 + tears * 30} 4 ${30 + tears * 30}`} stroke="#8FD3FF" strokeWidth={8} fill="none" strokeLinecap="round" /><path d={`M184 158 q4 ${20 + tears * 30} -4 ${30 + tears * 30}`} stroke="#8FD3FF" strokeWidth={8} fill="none" strokeLinecap="round" /></g>}
        </g>
      </svg>
    );
  };

/** the CV: a sheet of paper with big eyes, a little PDF cap and stick limbs */
export const CVChar: React.FC<{ x: number; y: number; s?: number; expr?: Expr; run?: number; wave?: number; hug?: number; blink?: boolean; look?: number; bw?: boolean; armsUp?: number }> =
  ({ x, y, s = 1, expr = "calm", run, wave = 0, hug = 0, blink, look = 0, bw, armsUp = 0 }) => {
    const leg = run !== undefined ? Math.sin(run * Math.PI * 2) * 30 : 0;
    const armA = run !== undefined ? -Math.sin(run * Math.PI * 2) * 40 : 20 + armsUp * 120;
    const ink = INK, page = bw ? "#F4F1EA" : "#FFFFFF";
    return (
      <svg width={260 * s} height={420 * s} viewBox="0 0 260 420" style={{ position: "absolute", left: x - 130 * s, top: y - 420 * s, overflow: "visible" }}>
        <ellipse cx={130} cy={414} rx={80} ry={10} fill="rgba(0,0,0,0.18)" />
        {/* legs */}
        <path d={`M100 340 L${96 - leg} 400 M160 340 L${164 + leg} 400`} stroke={ink} strokeWidth={9} strokeLinecap="round" />
        <ellipse cx={92 - leg} cy={404} rx={18} ry={8} fill={ink} /><ellipse cx={168 + leg} cy={404} rx={18} ry={8} fill={ink} />
        {/* arms */}
        {(() => {
          const lA = hug ? 70 + hug * 20 : armA, rA = hug ? 70 + hug * 20 : wave ? 140 + Math.sin(wave * Math.PI * 2) * 25 : -armA + (run !== undefined ? 0 : 40) + armsUp * 80;
          const p = (sx: number, ang: number, side: number) => { const a = (ang * Math.PI) / 180; return `M${sx} 200 L${sx + side * Math.sin(a) * 80} ${200 + Math.cos(a) * 80}`; };
          return <g stroke={ink} strokeWidth={9} strokeLinecap="round" fill="none"><path d={p(46, lA, -1)} /><path d={p(214, rA, 1)} /></g>;
        })()}
        {/* the page */}
        <path d="M46 60 H180 L214 94 V346 H46 Z" fill={page} stroke={ink} strokeWidth={7} strokeLinejoin="round" />
        <path d="M180 60 V94 H214" fill="#E8E4DA" stroke={ink} strokeWidth={6} strokeLinejoin="round" />
        {[250, 274, 298, 322].map((yy, i) => <path key={i} d={`M74 ${yy} H${i % 2 ? 160 : 186}`} stroke="#BDB6A8" strokeWidth={8} strokeLinecap="round" />)}
        {/* the PDF cap */}
        <path d="M70 62 Q130 10 190 62 Z" fill={bw ? "#555" : "#D62828"} stroke={ink} strokeWidth={6} strokeLinejoin="round" />
        <path d="M60 64 H204" stroke={ink} strokeWidth={8} strokeLinecap="round" />
        <text x={130} y={52} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={24} fill="#fff">PDF</text>
        {/* face */}
        {blink ? <g stroke={ink} strokeWidth={6} strokeLinecap="round"><path d="M80 146 h34" /><path d="M146 146 h34" /></g> : (
          <g>
            <circle cx={97} cy={146} r={26} fill="#fff" stroke={ink} strokeWidth={6} /><circle cx={163} cy={146} r={26} fill="#fff" stroke={ink} strokeWidth={6} />
            <circle cx={99 + look * 9} cy={150} r={expr === "wow" || expr === "panic" ? 7 : 11} fill={ink} /><circle cx={165 + look * 9} cy={150} r={expr === "wow" || expr === "panic" ? 7 : 11} fill={ink} />
            <circle cx={103 + look * 9} cy={144} r={3.5} fill="#fff" /><circle cx={169 + look * 9} cy={144} r={3.5} fill="#fff" />
          </g>
        )}
        {expr === "happy" && <path d="M106 196 Q130 222 154 196 Z" fill="#5A1A1A" stroke={ink} strokeWidth={5} strokeLinejoin="round" />}
        {expr === "calm" && <path d="M112 200 Q130 210 148 200" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />}
        {(expr === "sad" || expr === "cry") && <path d="M112 210 Q130 196 148 210" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />}
        {(expr === "panic" || expr === "wow") && <ellipse cx={130} cy={204} rx={12} ry={14} fill="#5A1A1A" stroke={ink} strokeWidth={5} />}
        {expr === "cry" && <g stroke="#8FD3FF" strokeWidth={7} strokeLinecap="round"><path d="M86 172 v26" /><path d="M174 172 v26" /></g>}
      </svg>
    );
  };

/** a long name tag on a string */
export const NameTag: React.FC<{ text: string; shown: number; s?: number }> = ({ text, shown, s = 1 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 0, height: 90 * s }}>
    <svg width={60 * s} height={90 * s} viewBox="0 0 60 90"><path d="M0 45 L40 10 H60 V80 H40 Z" fill="#F4F1EA" stroke={C.ink} strokeWidth={5} /><circle cx={30} cy={45} r={7} fill={C.ink} /></svg>
    <div style={{ height: 70 * s, display: "flex", alignItems: "center", padding: `0 ${20 * s}px`, background: "#F4F1EA", borderTop: `${5 * s}px solid ${C.ink}`, borderBottom: `${5 * s}px solid ${C.ink}`, borderRight: `${5 * s}px solid ${C.ink}`,
      fontFamily: TYPE, fontSize: 50 * s, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", maxWidth: 4000 }}>{text.slice(0, Math.round(text.length * shown))}</div>
  </div>
);
