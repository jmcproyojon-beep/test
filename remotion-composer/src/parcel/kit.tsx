import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { spring } from "motion";
import { CUES } from "./data";

// Look of "ভুল ঠিকানার পার্সেল": motion graphics and objects (no full characters), in the client's palette:
// tea green, satkora yellow, pickle red, ink, cream; a paper grain over everything; Hind Siliguri for Bangla and
// Bebas Neue for numbers. Every value is a function of time (Motion's spring sampled per frame).

export const W = 1080, H = 1920, FPS = 30;
export const C = { green: "#2E7D32", greenD: "#1B4D1F", greenL: "#DDEFD9", yellow: "#F4C430", yellowL: "#FFF1C2", red: "#C62828", redL: "#F9D9D6",
  ink: "#1B1B1E", ink2: "#4A4744", cream: "#FFF8E7", cream2: "#F3E8CF", blue: "#5B6F86", blueL: "#DCE3EC", night: "#0E1424", kraft: "#C9A070", white: "#FFFFFF" };
export const BN = "PSBn", NUM = "PSNum";
const BNR = "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8F1";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+FEFF,U+FFFD";
const ff = (fam: string, file: string, w: number, r: string) => `@font-face{font-family:${fam};font-weight:${w};src:url(${staticFile(file)}) format("woff2");unicode-range:${r};}`;
export const FONT_CSS = [ff(BN, "parcel/hind-siliguri-bengali-700-normal.woff2", 700, BNR), ff(BN, "parcel/hind-siliguri-latin-700-normal.woff2", 700, LAT),
  ff(BN, "parcel/hind-siliguri-bengali-500-normal.woff2", 500, BNR), ff(NUM, "parcel/bebas-neue-latin-400-normal.woff2", 400, LAT)].join("");
export const fontsReady = () => Promise.race([
  Promise.all([document.fonts.load(`700 60px ${BN}`, "ভুল ঠিকানা Rubel"), document.fonts.load(`500 40px ${BN}`, "ক"), document.fonts.load(`400 80px ${NUM}`, "500")]),
  new Promise((r) => setTimeout(r, 12000)),
]);

// ------------------------------------------------------------ math (frame-pure)
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number) => { const k = clamp(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x: number) => Math.pow(clamp(x), 3);
export const on = (t: number, a: number, d = 0.4) => clamp((t - a) / d);
const SPR = spring({ keyframes: [0, 1], visualDuration: 0.45, bounce: 0.42 });
const SPR_SOFT = spring({ keyframes: [0, 1], visualDuration: 0.6, bounce: 0.18 });
/** Motion spring 0 -> 1 (overshoots), sampled at seconds since start */
export const spr = (t: number, a: number, soft = false) => (t <= a ? 0 : (soft ? SPR_SOFT : SPR).next((t - a) * 1000).value);
export const bn = (s: string | number) => String(s).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** pop in: spring scale + fade, from below */
export const pop = (t: number, a: number, soft = false): React.CSSProperties => {
  const k = spr(t, a, soft);
  return { opacity: clamp((t - a) / 0.15), transform: `translateY(${(1 - Math.min(1, k)) * 40}px) scale(${lerp(0.6, 1, k)})` };
};
/** visible from a to b with fades */
export const win = (t: number, a: number, b: number, f = 0.3) => Math.min(on(t, a - f, f), 1 - on(t, b, f));

// ------------------------------------------------------------ background: a tinted paper
export const Paper: React.FC<{ t: number; tint: string; dark?: number }> = ({ t, tint, dark = 0 }) => (
  <AbsoluteFill style={{ background: tint }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, rgba(255,255,255,0.35), rgba(255,255,255,0) 60%), radial-gradient(ellipse at 50% 110%, rgba(0,0,0,0.18), rgba(0,0,0,0) 60%)" }} />
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: dark ? 0.1 : 0.16, mixBlendMode: "multiply" }}>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={Math.floor(t * 12) % 7} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width={W} height={H} filter="url(#grain)" />
    </svg>
  </AbsoluteFill>
);

// ------------------------------------------------------------ the "fiction" tag, always on
export const FictionTag: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", right: 48, top: 214, padding: "8px 20px", borderRadius: 30, background: dark ? "rgba(255,248,231,0.12)" : "rgba(27,27,30,0.08)",
    fontFamily: BN, fontWeight: 500, fontSize: 26, color: dark ? "rgba(255,248,231,0.75)" : "rgba(27,27,30,0.6)", border: `1.5px solid ${dark ? "rgba(255,248,231,0.25)" : "rgba(27,27,30,0.15)"}` }}>কাল্পনিক গল্প</div>
);

// ------------------------------------------------------------ kinetic headline: words spring in one after another
export type Part = { s: string; c?: "ink" | "red" | "green" | "yellow" | "cream" | "box" | "num" };
const colOf = (c: Part["c"], dark?: boolean) => c === "red" ? C.red : c === "green" ? (dark ? "#8FD694" : C.green) : c === "yellow" ? C.yellow : c === "cream" ? C.cream : dark ? C.cream : C.ink;
export const Head: React.FC<{ t: number; a: number; b: number; parts: Part[]; parts2?: Part[]; y?: number; size?: number; dark?: boolean; small?: string }> =
  ({ t, a, b, parts, parts2, y = 330, size = 110, dark, small }) => {
    if (t < a - 0.05 || t > b + 0.3) return null;
    const out = on(t, b, 0.25);
    let n = 0;
    const row = (ps: Part[]) => (
      <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: size * 0.24, rowGap: 6, alignItems: "baseline" }}>
        {ps.flatMap((p) => (p.c === "box" || p.c === "num" ? [{ w: p.s, c: p.c }] : p.s.split(" ").map((w) => ({ w, c: p.c })))).map(({ w, c }, i) => {
          const at = a + 0.08 + (n++) * 0.08, k = spr(t, at);
          const base: React.CSSProperties = { display: "inline-block", opacity: clamp((t - at) / 0.12) * (1 - out), transform: `translateY(${(1 - Math.min(1, k)) * 50 + out * -30}px) scale(${lerp(0.7, 1, k)}) rotate(${(1 - Math.min(1, k)) * (i % 2 ? 4 : -4)}deg)` };
          if (c === "box") return <span key={i} style={{ ...base, fontFamily: BN, fontWeight: 700, fontSize: size, color: C.ink, background: C.yellow, padding: "0 22px", borderRadius: 18, boxShadow: `6px 6px 0 ${C.ink}`, lineHeight: 1.25 }}>{w}</span>;
          if (c === "num") return <span key={i} style={{ ...base, fontFamily: NUM, fontSize: size * 1.35, color: C.red, lineHeight: 1 }}>{w}</span>;
          return <span key={i} style={{ ...base, fontFamily: BN, fontWeight: 700, fontSize: size, color: colOf(c, dark), lineHeight: 1.25 }}>{w}</span>;
        })}
      </div>
    );
    return (
      <div style={{ position: "absolute", left: 50, right: 50, top: y, textAlign: "center" }}>
        {small && <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 42, color: dark ? "rgba(255,248,231,0.75)" : C.ink2, marginBottom: 4, opacity: on(t, a, 0.3) * (1 - out) }}>{small}</div>}
        {row(parts)}
        {parts2 && row(parts2)}
      </div>
    );
  };

// ------------------------------------------------------------ captions from the SRT, key words highlighted (the doc's list)
const KEYS = ["ভুল ঠিকানা", "৫০০ বয়াম", "সাতকরার", "লেবেল", "স্যাম্পল", "রাত ১১টা", "অর্ধেক টাকা", "অগ্রিম", "তিন সপ্তাহ", "নাম আর ফোন নম্বর", "Rapar Rubel", "rubelpublic.github.io"];
const mark = (s: string) => {
  const re = new RegExp(`(${KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return s.split(re).map((p, i) => (KEYS.includes(p) ? <span key={i} style={{ color: C.ink, background: C.yellow, borderRadius: 8, padding: "0 8px" }}>{p}</span> : <span key={i}>{p}</span>));
};
export const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CUES.find((q) => t >= q.s - 0.08 && t < q.e + 0.25);
  if (!c) return null;
  const k = on(t, c.s - 0.08, 0.18), out = on(t, c.e + 0.1, 0.15);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1430, display: "flex", justifyContent: "center", opacity: k * (1 - out), transform: `translateY(${(1 - easeOut(k)) * 14}px)` }}>
      <div style={{ padding: "16px 30px", borderRadius: 22, background: "rgba(27,27,30,0.82)", textAlign: "center", fontFamily: BN, fontWeight: 700, fontSize: 44, lineHeight: 1.45, color: C.cream, maxWidth: 940 }}>
        {c.lines.map((l, i) => <div key={i}>{mark(l)}</div>)}
      </div>
    </div>
  );
};

// ------------------------------------------------------------ objects
/** the glass pickle jar: red cloth lid tied with string, a handwritten paper label */
export const Jar: React.FC<{ s?: number; label?: "lines" | "blur" | "name" | "none"; glow?: number; lock?: number; tilt?: number }> = ({ s = 1, label = "lines", glow = 0, lock = 0, tilt = 0 }) => (
  <div style={{ position: "relative", width: 300 * s, height: 400 * s, transform: `rotate(${tilt}deg)` }}>
    <svg width={300 * s} height={400 * s} viewBox="0 0 300 400" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <ellipse cx={150} cy={392} rx={120} ry={10} fill="rgba(0,0,0,0.15)" />
      <rect x={40} y={90} width={220} height={300} rx={50} fill="#E7A93A" />
      <rect x={40} y={90} width={220} height={300} rx={50} fill="url(#jarG)" />
      <defs><linearGradient id="jarG" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.35} /><stop offset="0.25" stopColor="#fff" stopOpacity={0.05} /><stop offset="0.8" stopColor="#000" stopOpacity={0.05} /><stop offset="1" stopColor="#000" stopOpacity={0.18} /></linearGradient></defs>
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={80 + (i * 37) % 150} cy={200 + ((i * 53) % 150)} r={14 + (i % 3) * 5} fill="#C98420" opacity={0.6} />)}
      <rect x={60} y={58} width={180} height={44} rx={10} fill="#D9D3C4" />
      <path d="M50 70 Q150 20 250 70 L262 108 Q150 82 38 108 Z" fill={C.red} />
      <path d="M38 104 Q150 80 262 104" stroke="#7A1616" strokeWidth={6} fill="none" />
      <path d="M150 92 q-30 30 -18 46 M150 92 q26 28 14 48" stroke="#7A1616" strokeWidth={5} fill="none" strokeLinecap="round" />
      <rect x={52} y={110} width={16} height={240} rx={8} fill="#fff" opacity={0.35} />
    </svg>
    {label !== "none" && (
      <div style={{ position: "absolute", left: 70 * s, top: 190 * s, width: 160 * s, height: 120 * s, background: C.cream, borderRadius: 8 * s, transform: "rotate(-2deg)",
        boxShadow: glow ? `0 0 ${60 * glow * s}px ${C.yellow}` : "0 4px 8px rgba(0,0,0,0.15)", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 6 * s, padding: 8 * s,
        filter: label === "blur" ? `blur(${7 * s}px)` : undefined }}>
        {label === "name" ? (
          <>
            <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 34 * s, color: C.ink, lineHeight: 1.1 }}>নুসরাত</div>
            <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 21 * s, color: C.ink2, whiteSpace: "nowrap" }}>০১XXX-XXXXXX</div>
          </>
        ) : [0.9, 0.7, 0.8].map((w, i) => <div key={i} style={{ height: 7 * s, width: `${w * 100}%`, background: C.ink2, borderRadius: 4, opacity: 0.7, transform: `rotate(${i % 2 ? 1.5 : -1}deg)` }} />)}
      </div>
    )}
    {lock > 0 && <Padlock s={s} o={lock} />}
  </div>
);

export const Padlock: React.FC<{ s?: number; o?: number; open?: number; x?: number; y?: number }> = ({ s = 1, o = 1, open = 0, x = 110, y = 150 }) => (
  <svg width={110 * s} height={140 * s} viewBox="0 0 110 140" style={{ position: "absolute", left: x * s, top: y * s, opacity: o, overflow: "visible" }}>
    <path d={`M28 64 V40 a27 27 0 0 1 54 0 V${64 - open * 26}`} stroke="#8A7A5A" strokeWidth={12} fill="none" strokeLinecap="round" transform={`translate(${open * 18} ${-open * 18})`} />
    <rect x={10} y={60} width={90} height={74} rx={14} fill={C.yellow} stroke={C.ink} strokeWidth={4} />
    <circle cx={55} cy={92} r={9} fill={C.ink} /><rect x={51} y={96} width={8} height={20} rx={3} fill={C.ink} />
  </svg>
);

/** a cardboard parcel with a shipping label */
export const Parcel: React.FC<{ s?: number; label?: string; sub?: string; lid?: number }> = ({ s = 1, label, sub, lid = 0 }) => (
  <div style={{ position: "relative", width: 360 * s, height: 300 * s }}>
    <svg width={360 * s} height={300 * s} viewBox="0 0 360 300" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <ellipse cx={180} cy={292} rx={160} ry={10} fill="rgba(0,0,0,0.15)" />
      <rect x={20} y={70} width={320} height={220} rx={10} fill={C.kraft} />
      <rect x={160} y={70} width={40} height={220} fill="#B98C5C" />
      <g transform={`rotate(${-lid * 70} 20 70)`}><rect x={20} y={40} width={160} height={36} rx={6} fill="#D7B184" /></g>
      <g transform={`rotate(${lid * 70} 340 70)`}><rect x={180} y={40} width={160} height={36} rx={6} fill="#D7B184" /></g>
    </svg>
    {label && (
      <div style={{ position: "absolute", left: 60 * s, top: 150 * s, width: 240 * s, padding: `${10 * s}px ${14 * s}px`, background: "#fff", borderRadius: 8 * s, border: `${2 * s}px solid ${C.ink}`, boxShadow: "0 4px 10px rgba(0,0,0,0.15)" }}>
        <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 30 * s, color: C.ink, lineHeight: 1.2 }}>{label}</div>
        {sub && <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 22 * s, color: C.ink2 }}>{sub}</div>}
      </div>
    )}
  </div>
);

export const Phone: React.FC<{ s?: number; glow?: number; children?: React.ReactNode; rot?: number }> = ({ s = 1, glow = 0, children, rot = 0 }) => (
  <div style={{ position: "relative", width: 300 * s, height: 580 * s, borderRadius: 48 * s, background: "#15161A", border: `${10 * s}px solid #2A2C33`,
    boxShadow: `0 30px 60px rgba(0,0,0,0.45), 0 0 ${120 * glow}px rgba(244,196,48,${0.55 * glow})`, transform: `rotate(${rot}deg)`, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: "50%", top: 14 * s, width: 90 * s, height: 22 * s, marginLeft: -45 * s, borderRadius: 12 * s, background: "#000" }} />
    {children}
  </div>
);

/** a satkora citrus (round, bumpy, yellow-green) */
export const Satkora: React.FC<{ s?: number; cut?: boolean }> = ({ s = 1, cut }) => (
  <svg width={160 * s} height={160 * s} viewBox="0 0 160 160">
    {cut ? (
      <g><circle cx={80} cy={80} r={68} fill="#9BBF3A" /><circle cx={80} cy={80} r={58} fill="#F6E7A0" />
        {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M80 80 L${80 + Math.cos(i * 0.628) * 54} ${80 + Math.sin(i * 0.628) * 54}`} stroke="#E8C858" strokeWidth={4} />)}
        <circle cx={80} cy={80} r={8} fill="#E8C858" /></g>
    ) : (
      <g><circle cx={80} cy={84} r={66} fill="#A8C43C" /><circle cx={60} cy={62} r={20} fill="#fff" opacity={0.25} />
        {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={30 + rnd(i) * 100} cy={36 + rnd(i + 9) * 100} r={3} fill="#7F9A28" />)}
        <path d="M80 20 q10 -14 26 -12 q-8 14 -26 12" fill={C.green} /></g>
    )}
  </svg>
);

/** a burst of sparks / fireworks */
export const Burst: React.FC<{ t: number; a: number; x: number; y: number; r?: number; n?: number; colors?: string[] }> = ({ t, a, x, y, r = 260, n = 14, colors = [C.yellow, C.red, C.green, C.cream] }) => {
  const k = t - a;
  if (k < 0 || k > 1.2) return null;
  const p = easeOut(k / 0.9);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const ang = (i / n) * Math.PI * 2 + rnd(i) * 0.3, rr = r * (0.7 + rnd(i + 3) * 0.5) * p;
        return <line key={i} x1={x + Math.cos(ang) * rr * 0.55} y1={y + Math.sin(ang) * rr * 0.55} x2={x + Math.cos(ang) * rr} y2={y + Math.sin(ang) * rr}
          stroke={colors[i % colors.length]} strokeWidth={10} strokeLinecap="round" opacity={1 - on(k, 0.6, 0.6)} />;
      })}
    </svg>
  );
};

/** small round person token (no face detail beyond eyes and a smile) */
export const Avatar: React.FC<{ s?: number; skin?: string; hair?: string; cloth?: string; scarf?: string; glasses?: boolean; mustache?: boolean; cap?: string }> =
  ({ s = 1, skin = "#C98B62", hair = "#2A1E18", cloth = C.green, scarf, glasses, mustache, cap }) => (
    <svg width={140 * s} height={140 * s} viewBox="0 0 140 140">
      <circle cx={70} cy={70} r={68} fill={C.cream2} />
      <clipPath id={`av${cloth.slice(1)}${hair.slice(1)}`}><circle cx={70} cy={70} r={68} /></clipPath>
      <g clipPath={`url(#av${cloth.slice(1)}${hair.slice(1)})`}>
        <path d="M18 140 C20 104 44 92 70 92 C96 92 120 104 122 140 Z" fill={cloth} />
        {scarf && <path d="M30 62 C30 20 110 20 110 62 L116 110 C100 96 40 96 24 110 Z" fill={scarf} />}
        <circle cx={70} cy={62} r={30} fill={skin} />
        {!scarf && <path d="M40 58 C40 28 100 28 100 58 C92 44 48 44 40 58 Z" fill={hair} />}
        {cap && <path d="M38 50 C40 22 100 22 102 50 Z M96 48 h22 v6 h-24 Z" fill={cap} />}
        <circle cx={60} cy={64} r={3.2} fill="#1a1410" /><circle cx={80} cy={64} r={3.2} fill="#1a1410" />
        {glasses && <g fill="none" stroke="#1a1410" strokeWidth={2.5}><circle cx={60} cy={64} r={8} /><circle cx={80} cy={64} r={8} /><path d="M68 64 h4" /></g>}
        {mustache && <path d="M58 76 q12 -6 24 0 q-12 4 -24 0" fill="#D8D2C8" />}
        <path d="M62 78 Q70 85 78 78" stroke="#1a1410" strokeWidth={2.5} fill="none" strokeLinecap="round" opacity={mustache ? 0 : 1} />
      </g>
    </svg>
  );

/** a rubber stamp that slams down */
export const Stamp: React.FC<{ t: number; a: number; text: string; color?: string; x: number; y: number; rot?: number; size?: number }> = ({ t, a, text, color = C.green, x, y, rot = -10, size = 70 }) => {
  if (t < a) return null;
  const k = on(t, a, 0.2);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(2.2, 1, easeIn(k))})`, opacity: clamp(k * 3),
      padding: "8px 28px", border: `7px solid ${color}`, borderRadius: 14, color, fontFamily: BN, fontWeight: 700, fontSize: size, whiteSpace: "nowrap", background: "rgba(255,248,231,0.6)" }}>{text}</div>
  );
};

/** a chip of text */
export const Chip: React.FC<{ children: React.ReactNode; bg?: string; color?: string; style?: React.CSSProperties }> = ({ children, bg = C.cream, color = C.ink, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "12px 26px", borderRadius: 40, background: bg, color, fontFamily: BN, fontWeight: 700, fontSize: 38,
    boxShadow: `4px 4px 0 ${C.ink}`, border: `3px solid ${C.ink}`, whiteSpace: "nowrap", ...style }}>{children}</div>
);

/** line icons for the outro (cream on ink) */
export type IconK = "bag" | "bubble" | "plane" | "key" | "code" | "aa";
export const OIcon: React.FC<{ k: IconK; s?: number; c?: string }> = ({ k, s = 120, c = C.cream }) => (
  <svg width={s} height={s} viewBox="0 0 64 64" fill="none" stroke={c} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    {k === "bag" && <g><path d="M12 22 h40 l-4 34 H16 Z" /><path d="M24 22 v-6 a8 8 0 0 1 16 0 v6" /></g>}
    {k === "bubble" && <g><path d="M10 14 h44 a4 4 0 0 1 4 4 v22 a4 4 0 0 1 -4 4 H30 l-12 10 v-10 h-8 a4 4 0 0 1 -4 -4 V18 a4 4 0 0 1 4 -4 Z" /><path d="M20 28 h24 M20 34 h14" /></g>}
    {k === "plane" && <path d="M8 34 L56 12 L44 54 L32 38 Z M32 38 L56 12 M32 38 v14 l6 -8" />}
    {k === "key" && <g><circle cx={20} cy={32} r={11} /><path d="M31 32 H58 M50 32 V42 M42 32 V39" /></g>}
    {k === "code" && <g><rect x={6} y={10} width={52} height={44} rx={5} /><path d="M6 20 H58 M24 32 L18 38 L24 44 M40 32 L46 38 L40 44 M34 30 L30 46" /></g>}
    {k === "aa" && <g><path d="M8 12 h48 a4 4 0 0 1 4 4 v24 a4 4 0 0 1 -4 4 H28 l-12 10 v-10 h-8 a4 4 0 0 1 -4 -4 V16 a4 4 0 0 1 4 -4 Z" /></g>}
  </svg>
);
