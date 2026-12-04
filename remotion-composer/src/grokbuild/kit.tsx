import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

// Look of the Grok Build explainer: a light "developer desk" world (paper white, soft blue, a faint dot grid,
// floating code glyphs) with bold two-tone kinetic Bangla type that blurs in word by word, app windows,
// chips, and a multiplayer-style mouse cursor whose name tag is the story's protagonist ("Cursor" -> "Grok Build").

export const W = 1080, H = 1920, FPS = 30;
export const C = {
  paper: "#F4F6FB", paper2: "#E6ECF8", ink: "#0F1320", ink2: "#4A5270", mute: "#8A93AD",
  blue: "#2B63FF", blue2: "#6E97FF", blueL: "#DCE6FF", orange: "#FF6B35", green: "#16A34A", greenL: "#DDF5E5",
  red: "#E5484D", yellow: "#FFC531", term: "#0D1117", term2: "#161B24",
  bdGreen: "#006A4E", bdRed: "#F42A41",
};
export const BN = "GBBn", HEAD = "GBHead", MONO = "GBMono";
const BNR = "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8F1";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+FEFF,U+FFFD";
const ff = (fam: string, file: string, w: number, r: string, fmt = "woff2") => `@font-face{font-family:${fam};font-weight:${w};src:url(${staticFile(file)}) format("${fmt}");unicode-range:${r};}`;
export const FONT_CSS = [
  ff(BN, "bw/inter-600-normal.woff2", 600, LAT), ff(BN, "bw/inter-700-normal.woff2", 700, LAT), ff(BN, "bw/inter-tight-latin-800-normal.woff2", 800, LAT),
  ff(BN, "bw/anek-bangla-bengali-600-normal.woff2", 600, BNR), ff(BN, "bw/anek-bangla-bengali-800-normal.woff2", 700, BNR), ff(BN, "bw/anek-bangla-bengali-800-normal.woff2", 800, BNR),
  ff(HEAD, "bw/inter-tight-latin-800-normal.woff2", 800, LAT), ff(HEAD, "bw/anek-bangla-bengali-800-normal.woff2", 800, BNR),
  ff(MONO, "grokbuild/JetBrainsMono-Bold.ttf", 700, LAT, "truetype"), ff(MONO, "bw/anek-bangla-bengali-600-normal.woff2", 700, BNR),
].join("");
export const fontsReady = () => Promise.race([
  Promise.all([document.fonts.load(`800 80px ${HEAD}`, "Grok বদলায়"), document.fonts.load(`600 40px ${BN}`, "a ক"), document.fonts.load(`700 40px ${BN}`, "a ক"),
    document.fonts.load(`800 40px ${BN}`, "A ক"), document.fonts.load(`700 30px ${MONO}`, "$ ls")]),
  new Promise((r) => setTimeout(r, 12000)),
]);

// ------------------------------------------------------------ math
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number) => { const k = clamp(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x: number) => Math.pow(clamp(x), 3);
export const backOut = (x: number, c = 1.7) => { const k = clamp(x); return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const on = (t: number, a: number, d = 0.4) => clamp((t - a) / d);
/** 0 -> 1 -> 0 over [a, b] with f-second ramps */
export const win = (t: number, a: number, b: number, f = 0.35) => Math.min(on(t, a, f), 1 - on(t, b - f, f));
export const bnNum = (s: string | number) => String(s).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** a quick pop-in style: blur + rise + scale */
export const pop = (t: number, a: number, d = 0.45): React.CSSProperties => {
  const k = on(t, a, d);
  return { opacity: clamp(k * 1.6), transform: `translateY(${(1 - easeOut(k)) * 36}px) scale(${lerp(0.92, 1, backOut(k))})`, filter: `blur(${(1 - easeOut(k)) * 12}px)` };
};

// ------------------------------------------------------------ background
const GLYPHS = ["</>", "@", "{ }", "#", ";", "=>", "( )", "$", "git", "AI"];
export const Bg: React.FC<{ t: number; dark?: number }> = ({ t, dark = 0 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 30% 18%, #FFFFFF 0%, ${C.paper} 45%, ${C.paper2} 100%)` }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
      <defs><pattern id="dots" width={44} height={44} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${(t * 14) % 44})`}><circle cx={2} cy={2} r={2} fill="#C9D3EA" /></pattern></defs>
      <rect width={W} height={H} fill="url(#dots)" />
    </svg>
    {/* soft colour blooms */}
    <div style={{ position: "absolute", left: -260, top: 1220 + Math.sin(t * 0.4) * 30, width: 760, height: 760, borderRadius: "50%", background: "radial-gradient(circle, rgba(43,99,255,0.20), rgba(43,99,255,0) 65%)" }} />
    <div style={{ position: "absolute", left: 620, top: 80 + Math.cos(t * 0.35) * 30, width: 640, height: 640, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,107,53,0.13), rgba(255,107,53,0) 65%)" }} />
    {/* floating code glyphs, glossy chips */}
    {GLYPHS.map((g, i) => {
      const x = (rnd(i) * 1000 + t * (8 + rnd(i + 9) * 10)) % 1180 - 60;
      const y = 1500 + rnd(i + 3) * 360 - ((t * (10 + rnd(i + 5) * 14) + rnd(i + 7) * 1900) % 1900) * 0.0 + Math.sin(t * 0.6 + i) * 18;
      const yy = i % 2 ? y : 140 + rnd(i + 11) * 90 + Math.sin(t * 0.5 + i) * 14;
      const s = 0.8 + rnd(i + 2) * 0.6;
      return (
        <div key={i} style={{ position: "absolute", left: x, top: yy, transform: `scale(${s}) rotate(${(rnd(i + 4) - 0.5) * 24}deg)`, padding: "10px 18px", borderRadius: 18,
          background: "linear-gradient(160deg, rgba(255,255,255,0.95), rgba(220,230,255,0.7))", boxShadow: "0 10px 24px rgba(43,99,255,0.12), inset 0 1px 0 #fff",
          fontFamily: MONO, fontWeight: 700, fontSize: 30, color: i % 3 === 0 ? C.blue : i % 3 === 1 ? C.orange : C.ink2, opacity: 0.55 }}>{g}</div>
      );
    })}
    {dark > 0 && <AbsoluteFill style={{ background: C.term, opacity: dark }} />}
  </AbsoluteFill>
);

// ------------------------------------------------------------ presenter badge
export const Badge: React.FC<{ t: number; dark?: boolean }> = ({ t, dark }) => {
  const k = on(t, 0.3, 0.6);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 196, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - easeOut(k)) * -30}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "8px 26px 8px 8px", borderRadius: 50, background: dark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.9)",
        boxShadow: dark ? "none" : "0 8px 24px rgba(15,19,32,0.08)", border: dark ? "1.5px solid rgba(255,255,255,0.18)" : "1.5px solid #E3E8F4" }}>
        <Img src={staticFile("grokbuild/avatar.jpg")} style={{ width: 56, height: 56, borderRadius: 28, objectFit: "cover", border: `3px solid ${C.orange}` }} />
        <span style={{ fontFamily: BN, fontWeight: 700, fontSize: 28, color: dark ? "#fff" : C.ink }}>Rapar Rubel</span>
        <span style={{ width: 6, height: 6, borderRadius: 3, background: C.mute }} />
        <span style={{ fontFamily: BN, fontWeight: 600, fontSize: 28, color: dark ? "#AFC2FF" : C.blue }}>টেক খবর</span>
      </div>
    </div>
  );
};

// ------------------------------------------------------------ kinetic headline
export type Part = { s: string; c?: "blue" | "ink" | "orange" | "green" | "red" | "white" | "sel" };
const col = (c: Part["c"]) => c === "blue" ? undefined : c === "orange" ? C.orange : c === "green" ? C.green : c === "red" ? C.red : c === "white" ? "#fff" : C.ink;
/** small grey line over a big two-tone line; words blur in one after another and blur out at b */
export const Head: React.FC<{ t: number; a: number; b: number; small?: string; big: Part[]; big2?: Part[]; y?: number; size?: number; dark?: boolean }> =
  ({ t, a, b, small, big, big2, y = 330, size = 104, dark }) => {
    if (t < a - 0.1 || t > b + 0.1) return null;
    const out = on(t, b - 0.3, 0.3);
    let n = 0;
    const row = (parts: Part[], fs: number) => (
      <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", columnGap: fs * 0.26, lineHeight: 1.12 }}>
        {parts.flatMap((p) => p.s.split(" ").map((w) => ({ w, c: p.c }))).map(({ w, c }, i) => {
          const k = on(t, a + 0.12 + (n++) * 0.09, 0.42);
          const grad = c === "blue";
          if (c === "sel") {
            // an editor text selection: a box that wipes across, with caret bars at both ends
            const wk = easeOut(on(t, a + 0.1 + (n - 1) * 0.09 + 0.15, 0.45));
            return (
              <span key={i} style={{ position: "relative", display: "inline-block", padding: "0 18px 6px", opacity: clamp(k * 1.5) * (1 - out), filter: `blur(${out * 14}px)` }}>
                <span style={{ position: "absolute", left: 0, top: fs * 0.06, bottom: 0, width: `${wk * 100}%`, background: dark ? "rgba(43,99,255,0.55)" : "rgba(43,99,255,0.18)", border: `3px solid ${C.blue}`, borderRadius: 10 }} />
                <span style={{ position: "absolute", left: -4, top: -6, bottom: -6, width: 8, borderRadius: 4, background: C.blue, opacity: wk }} />
                <span style={{ position: "absolute", left: `calc(${wk * 100}% - 4px)`, top: -6, bottom: -6, width: 8, borderRadius: 4, background: C.orange, opacity: Math.round((t * 2.4) % 1) }} />
                <span style={{ position: "relative", fontFamily: HEAD, fontWeight: 800, fontSize: fs, color: dark ? "#fff" : C.ink }}>{w}</span>
              </span>
            );
          }
          return (
            <span key={i} style={{ display: "inline-block", fontFamily: HEAD, fontWeight: 800, fontSize: fs, color: grad ? "transparent" : (dark && (!c || c === "ink") ? "#fff" : col(c)),
              backgroundImage: grad ? `linear-gradient(180deg, ${C.blue2}, ${C.blue})` : undefined, WebkitBackgroundClip: grad ? "text" : undefined, backgroundClip: grad ? "text" : undefined,
              opacity: clamp(k * 1.5) * (1 - out), filter: `blur(${(1 - easeOut(k)) * 14 + out * 14}px)`, transform: `translateY(${(1 - easeOut(k)) * 30}px)`, paddingBottom: 6 }}>{w}</span>
          );
        })}
      </div>
    );
    const ks = on(t, a, 0.4);
    return (
      <div style={{ position: "absolute", left: 60, right: 60, top: y, textAlign: "center" }}>
        {small && <div style={{ fontFamily: BN, fontWeight: 600, fontSize: 40, color: dark ? "#AAB4D0" : C.ink2, marginBottom: 6, opacity: ks * (1 - out), filter: `blur(${(1 - ks) * 8 + out * 10}px)` }}>{small}</div>}
        {row(big, size)}
        {big2 && row(big2, size)}
      </div>
    );
  };

// ------------------------------------------------------------ the protagonist: a multiplayer cursor with a name tag
export const NameCursor: React.FC<{ x: number; y: number; label: string; color?: string; press?: number; scale?: number; o?: number; tagW?: number; left?: boolean }> =
  ({ x, y, label, color = C.blue, press = 0, scale = 1, o = 1, tagW, left }) => (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${scale * (1 - press * 0.12)})`, transformOrigin: "0 0", opacity: o, zIndex: 50 }}>
      <svg width={64} height={74} viewBox="0 0 32 37" style={{ filter: "drop-shadow(0 6px 10px rgba(15,19,32,0.25))" }}>
        <path d="M2 2 L2 30 L9.5 23.5 L14.5 34.5 L19.5 32.3 L14.6 21.5 L25 21.5 Z" fill={color} stroke="#fff" strokeWidth={2.4} strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", ...(left ? { right: 30 } : { left: 46 }), top: 56, padding: "8px 20px", borderRadius: left ? "22px 6px 22px 22px" : "6px 22px 22px 22px", background: color, color: "#fff", whiteSpace: "nowrap",
        fontFamily: BN, fontWeight: 700, fontSize: 32, boxShadow: "0 8px 18px rgba(15,19,32,0.2)", minWidth: tagW }}>{label}</div>
      {press > 0 && <div style={{ position: "absolute", left: -38, top: -38, width: 80, height: 80, borderRadius: 40, border: `4px solid ${color}`, opacity: 1 - press, transform: `scale(${0.4 + press * 1.4})` }} />}
    </div>
  );

// ------------------------------------------------------------ containers
export const Win: React.FC<{ x: number; y: number; w: number; h: number; title?: string; dark?: boolean; style?: React.CSSProperties; children?: React.ReactNode }> =
  ({ x, y, w, h, title, dark, style, children }) => (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 28, overflow: "hidden", background: dark ? C.term : "#fff",
      boxShadow: dark ? "0 30px 70px rgba(5,10,30,0.45)" : "0 30px 70px rgba(30,50,110,0.16), 0 2px 0 #fff inset", border: dark ? "1.5px solid #2A3242" : "1.5px solid #E3E8F4", ...style }}>
      <div style={{ height: 64, display: "flex", alignItems: "center", gap: 12, padding: "0 24px", background: dark ? C.term2 : "#F7F9FD", borderBottom: dark ? "1.5px solid #222A38" : "1.5px solid #EDF0F7" }}>
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
        {title && <span style={{ marginLeft: 16, fontFamily: MONO, fontWeight: 700, fontSize: 24, color: dark ? "#8B96AE" : C.mute }}>{title}</span>}
      </div>
      <div style={{ position: "relative", width: w, height: h - 64 }}>{children}</div>
    </div>
  );

export const Chip: React.FC<{ children: React.ReactNode; color?: string; bg?: string; style?: React.CSSProperties }> = ({ children, color = C.blue, bg = "#fff", style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "14px 26px", borderRadius: 40, background: bg, color, border: `2px solid ${color}33`,
    boxShadow: "0 8px 20px rgba(30,50,110,0.10)", fontFamily: BN, fontWeight: 700, fontSize: 34, whiteSpace: "nowrap", ...style }}>{children}</div>
);

export const StepPill: React.FC<{ n: number; t: number; a: number }> = ({ n, t, a }) => (
  <div style={{ display: "inline-block", padding: "10px 26px", borderRadius: 30, background: `linear-gradient(180deg, ${C.blue2}, ${C.blue})`, color: "#fff", fontFamily: BN, fontWeight: 800, fontSize: 30, letterSpacing: 3,
    boxShadow: "0 10px 24px rgba(43,99,255,0.35)", ...pop(t, a) }}>STEP 0{n}</div>
);

/** a rubber stamp that thumps down */
export const Stamp: React.FC<{ t: number; a: number; text: string; color?: string; x: number; y: number; rot?: number; size?: number; dark?: boolean }> = ({ t, a, text, color = C.red, x, y, rot = -12, size = 64, dark }) => {
  if (t < a) return null;
  const k = on(t, a, 0.22);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(2.4, 1, easeIn(k))})`, opacity: clamp(k * 3),
      width: "max-content", padding: "10px 30px", border: `7px solid ${color}`, borderRadius: 16, color, fontFamily: HEAD, fontWeight: 800, fontSize: size, letterSpacing: 4, whiteSpace: "nowrap",
      background: dark ? "rgba(7,11,24,0.55)" : "rgba(255,255,255,0.4)", mixBlendMode: dark ? "normal" : "multiply", boxShadow: dark ? `0 0 40px ${color}66` : undefined }}>{text}</div>
  );
};

// ------------------------------------------------------------ icons (line style)
export type IconK = "chat" | "code" | "bot" | "check" | "x" | "rocket" | "git" | "key" | "mega" | "user" | "chip" | "cal" | "logo" | "folder" | "brain" | "tag" | "search" | "bolt";
export const Icon: React.FC<{ k: IconK; s?: number; c?: string; w?: number }> = ({ k, s = 64, c = C.ink, w = 3.6 }) => (
  <svg width={s} height={s} viewBox="0 0 64 64" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    {k === "chat" && <g><path d="M10 14 h44 a4 4 0 0 1 4 4 v24 a4 4 0 0 1 -4 4 H28 l-12 10 v-10 h-6 a4 4 0 0 1 -4 -4 V18 a4 4 0 0 1 4 -4 Z" /><path d="M20 30 h0.1 M32 30 h0.1 M44 30 h0.1" strokeWidth={6} /></g>}
    {k === "code" && <g><path d="M22 18 L8 32 L22 46 M42 18 L56 32 L42 46 M36 12 L28 52" /></g>}
    {k === "bot" && <g><rect x={12} y={20} width={40} height={30} rx={8} /><path d="M32 20 v-8 M28 10 h8 M6 32 v8 M58 32 v8" /><circle cx={24} cy={35} r={3} fill={c} /><circle cx={40} cy={35} r={3} fill={c} /><path d="M26 43 h12" /></g>}
    {k === "check" && <path d="M14 33 L27 46 L51 20" strokeWidth={6} />}
    {k === "x" && <path d="M18 18 L46 46 M46 18 L18 46" strokeWidth={6} />}
    {k === "rocket" && <g><path d="M32 6 C44 14 48 28 44 44 H20 C16 28 20 14 32 6 Z" /><circle cx={32} cy={26} r={5} /><path d="M20 36 L10 46 L20 46 M44 36 L54 46 L44 46 M26 50 L32 60 L38 50" /></g>}
    {k === "git" && <g><circle cx={18} cy={14} r={5} /><circle cx={18} cy={50} r={5} /><circle cx={46} cy={26} r={5} /><path d="M18 19 V45 M46 31 C46 42 30 40 20 46" /></g>}
    {k === "key" && <g><circle cx={20} cy={32} r={11} /><path d="M31 32 H58 M50 32 V42 M42 32 V39" /></g>}
    {k === "mega" && <g><path d="M8 26 v12 h10 l22 12 V14 L18 26 Z M18 38 l4 14 h6 l-3 -12 M48 24 c4 3 4 13 0 16" /></g>}
    {k === "user" && <g><circle cx={32} cy={22} r={10} /><path d="M12 54 c2 -12 10 -18 20 -18 s18 6 20 18" /></g>}
    {k === "chip" && <g><rect x={16} y={16} width={32} height={32} rx={4} /><rect x={25} y={25} width={14} height={14} rx={2} /><path d="M24 16 V8 M32 16 V8 M40 16 V8 M24 56 V48 M32 56 V48 M40 56 V48 M16 24 H8 M16 32 H8 M16 40 H8 M56 24 H48 M56 32 H48 M56 40 H48" /></g>}
    {k === "cal" && <g><rect x={8} y={12} width={48} height={44} rx={6} /><path d="M8 24 H56 M20 6 V16 M44 6 V16" /></g>}
    {k === "logo" && <g><rect x={10} y={10} width={44} height={44} rx={12} /><path d="M24 24 L40 32 L24 40 Z" /></g>}
    {k === "folder" && <g><path d="M6 18 a4 4 0 0 1 4 -4 h14 l6 6 h24 a4 4 0 0 1 4 4 v24 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 Z" /></g>}
    {k === "brain" && <g><path d="M24 10 a8 8 0 0 0 -8 8 a8 8 0 0 0 -6 12 a8 8 0 0 0 4 12 a8 8 0 0 0 10 10 a6 6 0 0 0 8 -2 V12 a6 6 0 0 0 -8 -2 Z M40 10 a8 8 0 0 1 8 8 a8 8 0 0 1 6 12 a8 8 0 0 1 -4 12 a8 8 0 0 1 -10 10 a6 6 0 0 1 -8 -2" /></g>}
    {k === "tag" && <g><path d="M8 30 V10 h20 l28 28 l-20 20 Z" /><circle cx={19} cy={21} r={4} /></g>}
    {k === "search" && <g><circle cx={27} cy={27} r={16} /><path d="M39 39 L56 56" strokeWidth={6} /></g>}
    {k === "bolt" && <path d="M36 4 L12 36 H30 L26 60 L52 26 H34 Z" fill={c} stroke="none" />}
  </svg>
);

/** a simple flat person (shopkeeper / team members), head + body, no face detail */
export const Person: React.FC<{ x: number; y: number; s?: number; shirt?: string; skin?: string; hair?: string; wave?: number }> = ({ x, y, s = 1, shirt = C.blue, skin = "#C98B62", hair = "#2A1E18", wave = 0 }) => (
  <svg width={160 * s} height={240 * s} viewBox="0 0 160 240" style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <path d="M30 240 C30 170 50 140 80 140 C110 140 130 170 130 240 Z" fill={shirt} />
    <path d={`M120 170 Q150 ${150 - wave * 50} ${142 + wave * 6} ${120 - wave * 40}`} stroke={shirt} strokeWidth={22} strokeLinecap="round" fill="none" />
    <rect x={68} y={118} width={24} height={26} rx={8} fill={skin} />
    <circle cx={80} cy={88} r={40} fill={skin} />
    <path d="M40 84 C40 50 120 46 120 84 C112 66 50 66 40 84 Z" fill={hair} />
    <circle cx={66} cy={92} r={4} fill="#1a1410" /><circle cx={94} cy={92} r={4} fill="#1a1410" />
    <path d="M68 108 Q80 118 92 108" stroke="#1a1410" strokeWidth={4} fill="none" strokeLinecap="round" />
  </svg>
);

// ------------------------------------------------------------ dark mesh (the second reference's light/dark flips)
export const DarkBg: React.FC<{ t: number; o: number }> = ({ t, o }) => o <= 0 ? null : (
  <AbsoluteFill style={{ opacity: o, background: "#070B18" }}>
    <div style={{ position: "absolute", left: -300 + Math.sin(t * 0.3) * 60, top: -200, width: 1200, height: 1200, borderRadius: "50%", background: "radial-gradient(circle, rgba(43,99,255,0.55), rgba(43,99,255,0) 62%)", filter: "blur(30px)" }} />
    <div style={{ position: "absolute", left: 300 + Math.cos(t * 0.25) * 80, top: 1050, width: 1100, height: 1100, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,107,53,0.32), rgba(255,107,53,0) 62%)", filter: "blur(30px)" }} />
    <div style={{ position: "absolute", left: 640, top: 520 + Math.sin(t * 0.4) * 50, width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(110,151,255,0.25), rgba(110,151,255,0) 62%)", filter: "blur(30px)" }} />
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.18 }}>
      <defs><pattern id="dg" width={60} height={60} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${(t * 18) % 60})`}><path d="M60 0 H0 V60" fill="none" stroke="#8FA8FF" strokeWidth={1} /></pattern></defs>
      <rect width={W} height={H} fill="url(#dg)" />
    </svg>
  </AbsoluteFill>
);

/** glowing light streaks that sweep across at a section change */
export const Streak: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const k = (t - a + 0.35) / 0.7;
  if (k <= 0 || k >= 1) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 80 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ position: "absolute", left: lerp(-700, 1400, easeOut(k - i * 0.06)), top: 300 + i * 520, width: 520, height: 26 - i * 6, borderRadius: 20, transform: "rotate(-24deg)",
          background: `linear-gradient(90deg, rgba(255,255,255,0), ${i === 1 ? C.orange : C.blue2}, rgba(255,255,255,0))`, boxShadow: `0 0 40px ${i === 1 ? C.orange : C.blue2}`, opacity: 0.9 }} />
      ))}
      <AbsoluteFill style={{ background: "#fff", opacity: Math.max(0, 0.5 - Math.abs(k - 0.5)) * 0.9 }} />
    </AbsoluteFill>
  );
};

/** a notification toast that slides in */
export const Toast: React.FC<{ t: number; a: number; x: number; y: number; app: string; text: string; color?: string; w?: number; rot?: number }> = ({ t, a, x, y, app, text, color = C.blue, w = 700, rot = 0 }) => {
  if (t < a) return null;
  const k = backOut(on(t, a, 0.5));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `translateX(${(1 - k) * 900}px) rotate(${rot}deg)`, display: "flex", gap: 20, alignItems: "center", padding: "20px 26px",
      borderRadius: 26, background: "rgba(255,255,255,0.96)", boxShadow: "0 18px 40px rgba(10,20,60,0.22)", border: "1.5px solid #E3E8F4" }}>
      <div style={{ width: 64, height: 64, borderRadius: 18, background: color, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: HEAD, fontWeight: 800, fontSize: 32, flexShrink: 0 }}>{app[0]}</div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 26, color: C.mute }}>{app}</div>
        <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 32, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{text}</div>
      </div>
    </div>
  );
};

/** a glossy 3D-ish code-file tile (.ts, .py ...) */
export const FileTile: React.FC<{ x: number; y: number; ext: string; color: string; s?: number; rot?: number; o?: number }> = ({ x, y, ext, color, s = 1, rot = 0, o = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 130 * s, height: 160 * s, transform: `rotate(${rot}deg)`, opacity: o, borderRadius: 22 * s,
    background: `linear-gradient(160deg, ${color}, ${color}CC)`, boxShadow: `0 ${18 * s}px ${30 * s}px rgba(10,20,60,0.28), inset 0 ${3 * s}px 0 rgba(255,255,255,0.45), inset 0 -${8 * s}px 0 rgba(0,0,0,0.18)` }}>
    <div style={{ position: "absolute", right: 0, top: 0, width: 40 * s, height: 40 * s, borderRadius: `0 ${22 * s}px 0 ${12 * s}px`, background: "rgba(255,255,255,0.45)" }} />
    {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 22 * s, top: (50 + i * 18) * s, width: (60 - i * 14) * s, height: 7 * s, borderRadius: 4, background: "rgba(255,255,255,0.6)" }} />)}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 16 * s, textAlign: "center", fontFamily: MONO, fontWeight: 700, fontSize: 30 * s, color: "#fff" }}>{ext}</div>
  </div>
);
