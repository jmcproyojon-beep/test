import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { CUES } from "./data";
import { clamp, easeOut, lerp, on, spr } from "../parcel/kit";
export { clamp, lerp, ease, easeOut, easeIn, on, spr, pop, rnd, bn, Burst } from "../parcel/kit";

// Look of the MimAI ad "নিখোঁজ সংবাদ" (the client's doc): the announcement as an old black-and-white TV slide in a 4:3
// box (grain, scan lines, flicker, static between slides, Tiro Bangla + a typewriter face), and Sabbir's story as
// bright comic 2D with thick ink outlines (Hind Siliguri). MimAI's own screens use its site's teal and marigold and
// Baloo Da 2.

export const W = 1080, H = 1920, FPS = 30;
export const C = { ink: "#1B1B1E", paper: "#FFFDF7", cream: "#FFF4DC", sky: "#BFE6FF", sun: "#FFD23F", coral: "#FF6B5B", grass: "#7BC96F", grassD: "#4E9E45",
  shirt: "#5DA9E9", tie: "#E63946", skin: "#E0A473", skinD: "#C98B62", hair: "#2A1E18", sari: "#E85D75", sariB: "#FFD166", frock: "#FF9F1C",
  teal: "#0F6B5C", tealD: "#0A4A3F", tealT: "#DCEAE5", marigold: "#E4930C", marigoldT: "#FBEBCE", mPaper: "#EFF2EE",
  bw0: "#0B0B0B", bw1: "#2B2B2B", bw2: "#8C8C8C", bw3: "#D9D9D9", bw4: "#F4F1EA", red: "#D62828", green: "#2A9D8F" };
export const BN = "MABn", OLD = "MAOld", TYPE = "MAType", MIM = "MAMim";
const BNR = "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8F1";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+FEFF,U+FFFD";
const ff = (fam: string, file: string, w: number, r: string) => `@font-face{font-family:${fam};font-weight:${w};src:url(${staticFile(`mimaiad/${file}`)}) format("woff2");unicode-range:${r};}`;
export const FONT_CSS = [
  ff(BN, "hind-siliguri-bengali-700-normal.woff2", 700, BNR), ff(BN, "hind-siliguri-latin-700-normal.woff2", 700, LAT), ff(BN, "hind-siliguri-bengali-500-normal.woff2", 500, BNR),
  ff(OLD, "tiro-bangla-bengali-400-normal.woff2", 400, BNR), ff(OLD, "tiro-bangla-latin-400-normal.woff2", 400, LAT),
  ff(TYPE, "special-elite-latin-400-normal.woff2", 400, LAT), ff(TYPE, "tiro-bangla-bengali-400-normal.woff2", 400, BNR),
  ff(MIM, "baloo-da-2-bengali-800-normal.woff2", 800, BNR), ff(MIM, "baloo-da-2-latin-800-normal.woff2", 800, LAT),
].join("");
export const fontsReady = () => Promise.race([
  Promise.all([document.fonts.load(`700 60px ${BN}`, "নিখোঁজ Rubel"), document.fonts.load(`500 40px ${BN}`, "ক"), document.fonts.load(`400 60px ${OLD}`, "নিখোঁজ সংবাদ"),
    document.fonts.load(`400 50px ${TYPE}`, "CV_final.pdf"), document.fonts.load(`800 60px ${MIM}`, "মিমাই mimai")]),
  new Promise((r) => setTimeout(r, 12000)),
]);

// ------------------------------------------------------------ old TV: static, and the 4:3 slide box
export const Static: React.FC<{ t: number; o?: number }> = ({ t, o = 1 }) => o <= 0 ? null : (
  <AbsoluteFill style={{ opacity: o, background: "#777" }}>
    <svg width={W} height={H}>
      <filter id="snow"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={Math.floor(t * 30) % 97} /><feColorMatrix type="saturate" values="0" /><feComponentTransfer><feFuncR type="discrete" tableValues="0 0.3 0.7 1" /><feFuncG type="discrete" tableValues="0 0.3 0.7 1" /><feFuncB type="discrete" tableValues="0 0.3 0.7 1" /></feComponentTransfer></filter>
      <rect width={W} height={H} filter="url(#snow)" />
    </svg>
    {Array.from({ length: 3 }).map((_, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: ((t * 700 + i * 640) % H), height: 40, background: "rgba(255,255,255,0.25)" }} />)}
  </AbsoluteFill>
);

const BOX = { x: 0, y: 470, w: 1080, h: 810 };
export const SLIDE = BOX;
/** a black-and-white TV slide: everything inside is drawn in a 1080x810 box, then greyed, grained, lined and flickered */
export const TVSlide: React.FC<{ t: number; children: React.ReactNode; roll?: number }> = ({ t, children, roll = 0 }) => {
  const flick = 0.94 + 0.06 * Math.sin(t * 47) * Math.sin(t * 13);
  return (
    <AbsoluteFill style={{ background: "#050505" }}>
      {/* the set's glass: a soft bezel glow round the 4:3 picture */}
      <div style={{ position: "absolute", left: BOX.x, top: BOX.y + roll, width: BOX.w, height: BOX.h, overflow: "hidden", filter: `grayscale(1) contrast(1.15) brightness(${flick})`, background: C.bw4 }}>
        {children}
        <svg width={BOX.w} height={BOX.h} style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", opacity: 0.35 }}>
          <filter id="tvgrain"><feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves={2} seed={Math.floor(t * 24) % 50} /><feColorMatrix type="saturate" values="0" /></filter>
          <rect width={BOX.w} height={BOX.h} filter="url(#tvgrain)" />
        </svg>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)" }} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: (t * 260) % (BOX.h + 200) - 100, height: 90, background: "linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.09), rgba(255,255,255,0))" }} />
      </div>
      {/* a channel bug in the corner of the picture (an invented one) */}
      <div style={{ position: "absolute", left: BOX.x + 40, top: BOX.y + 30 + roll, fontFamily: OLD, fontSize: 34, color: "rgba(255,255,255,0.75)", letterSpacing: 1 }}>জাতীয় ঘোষণা · রাত ৮টা</div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------ comic background
export const Comic: React.FC<{ t: number; bg: string; rays?: string }> = ({ t, bg, rays }) => (
  <AbsoluteFill style={{ background: bg }}>
    {rays && (
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.35 }}>
        {Array.from({ length: 18 }).map((_, i) => { const a = (i / 18) * Math.PI * 2 + t * 0.08; return <path key={i} d={`M540 900 L${540 + Math.cos(a) * 1800} ${900 + Math.sin(a) * 1800} L${540 + Math.cos(a + 0.12) * 1800} ${900 + Math.sin(a + 0.12) * 1800} Z`} fill={rays} />; })}
      </svg>
    )}
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.12, mixBlendMode: "multiply" }}>
      <defs><pattern id="dots" width={22} height={22} patternUnits="userSpaceOnUse"><circle cx={4} cy={4} r={3} fill={C.ink} /></pattern></defs>
      <rect width={W} height={H} fill="url(#dots)" />
    </svg>
  </AbsoluteFill>
);

// ------------------------------------------------------------ the fiction tag
export const FictionTag: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", right: 48, top: 214, padding: "8px 20px", borderRadius: 30, background: dark ? "rgba(255,255,255,0.12)" : "rgba(27,27,30,0.08)",
    fontFamily: BN, fontWeight: 500, fontSize: 26, color: dark ? "rgba(255,255,255,0.75)" : "rgba(27,27,30,0.65)", border: `1.5px solid ${dark ? "rgba(255,255,255,0.25)" : "rgba(27,27,30,0.15)"}` }}>কাল্পনিক চরিত্র</div>
);

// ------------------------------------------------------------ kinetic headline (old = typewriter-slide style, otherwise comic)
export type Part = { s: string; c?: "ink" | "red" | "teal" | "yellow" | "white" | "box" | "mint" };
export const Head: React.FC<{ t: number; a: number; b: number; parts: Part[]; parts2?: Part[]; y?: number; size?: number; old?: boolean; dark?: boolean; small?: string; mim?: boolean }> =
  ({ t, a, b, parts, parts2, y = 300, size = 104, old, dark, small, mim }) => {
    if (t < a - 0.05 || t > b + 0.3) return null;
    const out = on(t, b, 0.25);
    let n = 0;
    const fam = old ? OLD : mim ? MIM : BN, weight = old ? 400 : mim ? 800 : 700;
    const col = (c: Part["c"]) => c === "red" ? C.red : c === "teal" ? C.teal : c === "yellow" ? C.sun : c === "white" ? "#fff" : c === "mint" ? "#36C6A7" : dark ? "#fff" : C.ink;
    const row = (ps: Part[]) => (
      <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: size * 0.24, rowGap: 4, alignItems: "baseline" }}>
        {ps.flatMap((p) => (p.c === "box" ? [{ w: p.s, c: p.c }] : p.s.split(" ").map((w) => ({ w, c: p.c })))).map(({ w, c }, i) => {
          const at = a + 0.08 + (n++) * (old ? 0.14 : 0.08), k = spr(t, at);
          const base: React.CSSProperties = old
            ? { display: "inline-block", opacity: (t > at ? 1 : 0) * (1 - out) }                                   // a slide: words just appear, like a typed card
            : { display: "inline-block", opacity: clamp((t - at) / 0.12) * (1 - out), transform: `translateY(${(1 - Math.min(1, k)) * 50}px) scale(${lerp(0.7, 1, k)}) rotate(${(1 - Math.min(1, k)) * (i % 2 ? 5 : -5)}deg)` };
          if (c === "box") return <span key={i} style={{ ...base, fontFamily: fam, fontWeight: weight, fontSize: size, color: C.ink, background: mim ? C.marigold : C.sun, padding: "0 22px", borderRadius: 16, boxShadow: `6px 6px 0 ${C.ink}`, lineHeight: 1.25 }}>{w}</span>;
          return <span key={i} style={{ ...base, fontFamily: fam, fontWeight: weight, fontSize: size, color: col(c), lineHeight: 1.25, WebkitTextStroke: !old && !dark && c !== "white" ? undefined : undefined, textShadow: !old && dark ? "0 4px 0 rgba(0,0,0,0.35)" : undefined }}>{w}</span>;
        })}
      </div>
    );
    return (
      <div style={{ position: "absolute", left: 50, right: 50, top: y, textAlign: "center" }}>
        {small && <div style={{ fontFamily: old ? OLD : BN, fontWeight: old ? 400 : 500, fontSize: 42, color: dark ? "rgba(255,255,255,0.8)" : "#4A4744", marginBottom: 4, opacity: on(t, a, 0.25) * (1 - out) }}>{small}</div>}
        {row(parts)}
        {parts2 && row(parts2)}
      </div>
    );
  };

// ------------------------------------------------------------ captions: the SRT, key words highlighted
const KEYS = ["নিখোঁজ সংবাদ", "সিভি", "CV_final_final_NEW_v3.pdf", "ডাউনলোডস", "সাব্বির", "এক ঘণ্টা", "মিমাই", "মিমাইকে", "amar cv ta dao.", "গুগল ড্রাইভে", "Rapar Rubel", "mimai.onrender.com", "ঠিকানা"];
const mark = (s: string) => {
  const re = new RegExp(`(${[...KEYS].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return s.split(re).map((p, i) => (KEYS.includes(p) ? <span key={i} style={{ color: C.ink, background: C.sun, borderRadius: 8, padding: "0 8px" }}>{p}</span> : <span key={i}>{p}</span>));
};
export const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CUES.find((q) => t >= q.s - 0.08 && t < q.e + 0.25);
  if (!c) return null;
  const k = on(t, c.s - 0.08, 0.18), out = on(t, c.e + 0.1, 0.15);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1430, display: "flex", justifyContent: "center", opacity: k * (1 - out), transform: `translateY(${(1 - easeOut(k)) * 14}px)` }}>
      <div style={{ padding: "16px 30px", borderRadius: 22, background: "rgba(20,20,22,0.85)", textAlign: "center", fontFamily: BN, fontWeight: 700, fontSize: 44, lineHeight: 1.45, color: "#FFF8E7", maxWidth: 960, wordBreak: "break-word" }}>
        {c.lines.map((l, i) => <div key={i}>{mark(l)}</div>)}
      </div>
    </div>
  );
};

/** a rubber stamp that slams down */
export const Stamp: React.FC<{ t: number; a: number; text: string; color?: string; x: number; y: number; rot?: number; size?: number; old?: boolean }> = ({ t, a, text, color = C.red, x, y, rot = -10, size = 80, old }) => {
  if (t < a) return null;
  const k = on(t, a, 0.18);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(2.2, 1, Math.pow(k, 3))})`, opacity: clamp(k * 3),
      padding: "8px 30px", border: `8px solid ${color}`, borderRadius: 14, color, fontFamily: old ? OLD : BN, fontWeight: old ? 400 : 700, fontSize: size, whiteSpace: "nowrap", background: "rgba(255,255,255,0.35)" }}>{text}</div>
  );
};

export const Chip: React.FC<{ children: React.ReactNode; bg?: string; color?: string; style?: React.CSSProperties }> = ({ children, bg = "#fff", color = C.ink, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "12px 26px", borderRadius: 40, background: bg, color, fontFamily: BN, fontWeight: 700, fontSize: 38,
    boxShadow: `5px 5px 0 ${C.ink}`, border: `4px solid ${C.ink}`, whiteSpace: "nowrap", ...style }}>{children}</div>
);
