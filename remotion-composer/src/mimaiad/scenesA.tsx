import React from "react";
import { AbsoluteFill } from "remotion";
import { B, E, S } from "./data";
import { CVChar, NameTag, Person } from "./chars";
import { BN, C, Chip, Comic, Head, OLD, SLIDE, Static, Stamp, TVSlide, TYPE, bn, clamp, ease, easeIn, easeOut, lerp, on, pop, rnd, spr } from "./kit";

type P = { t: number };
const blinkAt = (t: number, seed = 0) => ((t + seed) % 3.1) < 0.12;
const SW = SLIDE.w, SH = SLIDE.h;

// ================================================================ 1. static, then the notice (cue 1)
export const Open: React.FC<P> = ({ t }) => {
  const clear = 0.55;
  return (
    <AbsoluteFill>
      <TVSlide t={t} roll={t < clear + 0.3 ? (1 - on(t, clear, 0.3)) * -60 : 0}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 60, textAlign: "center", fontFamily: OLD, fontSize: 120, color: C.bw0 }}>নিখোঁজ সংবাদ</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 220, height: 6, margin: "0 120px", background: C.bw0 }} />
        {/* the passport photo */}
        <div style={{ position: "absolute", left: SW / 2 - 170, top: 270, width: 340, height: 420, background: "#E9E6DF", border: `10px solid ${C.bw1}`, boxShadow: "8px 8px 0 rgba(0,0,0,0.4)" }}>
          <CVChar x={170} y={420} s={0.92} bw blink={blinkAt(t)} expr="calm" />
        </div>
      </TVSlide>
      <Static t={t} o={1 - on(t, clear, 0.15)} />
    </AbsoluteFill>
  );
};

// ================================================================ 2. "the finder: ???" (cue 2)
export const Finder: React.FC<P> = ({ t }) => {
  const a = B(2), z = lerp(1, 1.18, ease(on(t, a, B(3) - a)));
  return (
    <AbsoluteFill>
      <TVSlide t={t}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${z})` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", fontFamily: OLD, fontSize: 96, color: C.bw0, opacity: on(t, a + 0.1, 0.01) }}>সন্ধানদাতা:</div>
          <div style={{ position: "absolute", left: SW / 2, top: 270, transformOrigin: "50% 0", transform: `translateX(-50%) rotate(${Math.sin((t - a) * 2.6) * 14}deg)`, fontFamily: OLD, fontSize: 300, color: C.bw0, lineHeight: 1, opacity: on(t, a + 0.5, 0.01) }}>???</div>
        </div>
      </TVSlide>
      <Head t={t} a={S(2)} b={B(3)} small="শেষ পর্যন্ত দেখুন" parts={[{ s: "চমকে", c: "yellow" }, { s: "যাবেন!", c: "white" }]} dark size={90} y={270} />
      <Static t={t} o={1 - on(t, a, 0.12)} />
    </AbsoluteFill>
  );
};

// ================================================================ 3. the profile, typed (cues 3-4)
const Typed: React.FC<{ t: number; a: number; text: string; size?: number; cps?: number }> = ({ t, a, text, size = 64, cps = 16 }) => {
  const n = Math.max(0, Math.min(text.length, Math.floor((t - a) * cps)));
  if (t < a) return null;
  const chars = Array.from(text);
  return <span style={{ fontFamily: TYPE, fontSize: size, color: C.bw0 }}>{chars.slice(0, Math.round((n / text.length) * chars.length)).join("")}{n < text.length && Math.round(t * 4) % 2 ? "▌" : ""}</span>;
};
export const Profile: React.FC<P> = ({ t }) => {
  const a = B(3);
  return (
    <AbsoluteFill>
      <TVSlide t={t}>
        <div style={{ position: "absolute", left: 60, top: 140, width: 330, height: 420, background: "#E9E6DF", border: `8px solid ${C.bw1}` }}>
          <CVChar x={165} y={420} s={0.9} bw blink={blinkAt(t, 1)} look={Math.sin(t * 1.3) * 0.6} expr="sad" />
        </div>
        <div style={{ position: "absolute", left: 440, top: 170, display: "flex", flexDirection: "column", gap: 40 }}>
          <div><Typed t={t} a={S(3)} text="নাম: সিভি" size={70} /></div>
          <div><Typed t={t} a={S(3) + 0.6} text="বয়স: ২ বছর" size={70} /></div>
          <div><Typed t={t} a={S(4) + 0.2} text="গায়ের রং: PDF-সাদা" size={58} /></div>
        </div>
      </TVSlide>
      <Static t={t} o={1 - on(t, a, 0.12)} />
    </AbsoluteFill>
  );
};

// ================================================================ 4. the name it wore: a tag longer than the screen (cue 5)
export const Tag: React.FC<P> = ({ t }) => {
  const a = B(5), unroll = on(t, S(5) + 0.9, 2.6);
  const pan = lerp(0, -560, ease(on(t, S(5) + 1.4, 2.4)));
  return (
    <AbsoluteFill>
      <TVSlide t={t}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 60, textAlign: "center", fontFamily: OLD, fontSize: 80, color: C.bw0 }}>পরনে ছিল নাম —</div>
        <div style={{ position: "absolute", left: 0, top: 0, width: 2000, height: SH, transform: `translateX(${pan}px)` }}>
          <CVChar x={220} y={700} s={1.25} bw blink={blinkAt(t, 2)} expr="sad" />
          <div style={{ position: "absolute", left: 330, top: 400 }}><NameTag text="CV_final_final_NEW_v3.pdf" shown={unroll} s={1.05} /></div>
        </div>
        {/* a comic drip off the end of the name */}
        {t > S(5) + 3.4 && <div style={{ position: "absolute", left: 880, top: lerp(500, 760, easeIn(on(t, S(5) + 3.4, 0.5))), width: 22, height: 30, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: C.bw1, opacity: 1 - on(t, S(5) + 3.85, 0.1) }} />}
      </TVSlide>
      <Static t={t} o={1 - on(t, a, 0.12)} />
    </AbsoluteFill>
  );
};

// ================================================================ 5. last seen: Downloads, under 1,400 screenshots (cues 6-7)
export const Downloads: React.FC<P> = ({ t }) => {
  const a = B(6), dive = lerp(1, 1.35, ease(on(t, S(7), 3.5)));
  const count = Math.round(lerp(0, 1400, easeOut(on(t, S(7) + 0.2, 2.0))));
  return (
    <AbsoluteFill>
      <TVSlide t={t}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${dive})`, transformOrigin: "50% 75%" }}>
          {/* a folder window */}
          <div style={{ position: "absolute", left: 60, top: 40, right: 60, height: 70, background: C.bw2, border: `5px solid ${C.bw0}`, display: "flex", alignItems: "center", padding: "0 24px", fontFamily: TYPE, fontSize: 40, color: C.bw0 }}>📁 Downloads</div>
          <div style={{ position: "absolute", left: 60, top: 110, right: 60, bottom: 30, background: "#EDEBE5", border: `5px solid ${C.bw0}`, overflow: "hidden" }}>
            {/* the pile of screenshots */}
            {Array.from({ length: 70 }).map((_, i) => {
              const at = S(6) + 0.2 + i * 0.035, k = spr(t, at);
              const col = i % 10, row = Math.floor(i / 10);
              const x = 40 + col * 90 + rnd(i) * 30 - 15, y = 560 - row * 70 - Math.abs(col - 4.5) * 14 * (row > 2 ? 1 : 0) + rnd(i + 3) * 20;
              return t > at ? <div key={i} style={{ position: "absolute", left: x, top: y - (1 - Math.min(1, k)) * 300, width: 110, height: 80, background: i % 3 ? "#CFCBC2" : "#B9B4AA", border: `3px solid ${C.bw0}`, transform: `rotate(${(rnd(i + 7) - 0.5) * 30}deg)` }}>
                <div style={{ margin: 8, height: 30, background: "#9A958C" }} /><div style={{ margin: "0 8px", height: 8, width: 50, background: "#7D786F" }} />
              </div> : null;
            })}
            {/* the CV's feet sticking out of the pile, wiggling */}
            {t > S(6) + 1.2 && <svg width={160} height={110} style={{ position: "absolute", left: 420, top: 600 }} viewBox="0 0 160 110">
              <g transform={`rotate(${Math.sin(t * 9) * 12} 50 10)`}><path d="M50 0 V70" stroke={C.ink} strokeWidth={9} strokeLinecap="round" /><ellipse cx={40} cy={78} rx={24} ry={10} fill={C.ink} /></g>
              <g transform={`rotate(${-Math.sin(t * 9 + 1) * 12} 110 10)`}><path d="M110 0 V70" stroke={C.ink} strokeWidth={9} strokeLinecap="round" /><ellipse cx={120} cy={78} rx={24} ry={10} fill={C.ink} /></g>
            </svg>}
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 140, textAlign: "center", fontFamily: OLD, fontSize: 60, color: C.bw0, background: "rgba(244,241,234,0.85)", padding: "6px 0", opacity: on(t, S(6), 0.01) }}>শেষ দেখা: Downloads</div>
        {t > S(7) && <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center" }}><span style={{ fontFamily: TYPE, fontSize: 90, color: C.bw0, background: C.bw4, padding: "0 20px", border: `5px solid ${C.bw0}` }}>{bn(count)}টা স্ক্রিনশট</span></div>}
      </TVSlide>
      <Static t={t} o={1 - on(t, a, 0.12)} />
    </AbsoluteFill>
  );
};

// ================================================================ 6. colour: Sabbir, an hour to the interview (cues 8-9)
export const Clock: React.FC<P> = ({ t }) => {
  const a = B(8), grey = 1 - on(t, a + 0.2, 0.9);
  const tick = t * (t > S(9) ? 8 : 2);
  const shake = t > S(9) ? Math.sin(t * 50) * 4 : 0;
  return (
    <AbsoluteFill style={{ filter: `grayscale(${grey})` }}>
      <Comic t={t} bg="#FFE8A3" rays="#FFD46B" />
      <Head t={t} a={S(8)} b={E(8) + 0.15} small="মালিক" parts={[{ s: "সাব্বির", c: "box" }]} size={110} y={290} />
      <Head t={t} a={S(9)} b={B(10)} small="ইন্টারভিউ আর মাত্র" parts={[{ s: "১ ঘণ্টা", c: "red" }, { s: "⏰", c: "ink" }]} size={120} y={290} />
      {/* the wall clock */}
      <div style={{ position: "absolute", left: 640, top: 560, transform: `translate(${shake}px, 0)`, ...pop(t, a + 0.3) }}>
        <svg width={340} height={340} viewBox="0 0 100 100">
          <circle cx={50} cy={50} r={46} fill="#fff" stroke={C.ink} strokeWidth={5} />
          {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${50 + Math.sin(i * 0.5236) * 38} ${50 - Math.cos(i * 0.5236) * 38} L${50 + Math.sin(i * 0.5236) * 42} ${50 - Math.cos(i * 0.5236) * 42}`} stroke={C.ink} strokeWidth={3} />)}
          <path d={`M50 50 L${50 + Math.sin(tick * 0.4) * 24} ${50 - Math.cos(tick * 0.4) * 24}`} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
          <path d={`M50 50 L${50 + Math.sin(tick * 3) * 36} ${50 - Math.cos(tick * 3) * 36}`} stroke={C.red} strokeWidth={3} strokeLinecap="round" />
        </svg>
      </div>
      <Person who="sabbir" x={330} y={1380} s={1.35} expr="panic" look={0.8} armL={20} armR={150 + Math.sin(t * 6) * 10} sweat={on(t, S(9), 0.4)} blink={blinkAt(t, 0.5)} bob={Math.sin(t * 7) * 6} talk={Math.abs(Math.sin(t * 9))} />
      {t > S(9) && Array.from({ length: 4 }).map((_, i) => { const ph = ((t - S(9)) * 1.4 + i / 4) % 1; return <div key={i} style={{ position: "absolute", left: 330 + (i % 2 ? 1 : -1) * (110 + ph * 160), top: 680 - ph * 120 + ph * ph * 400, width: 22, height: 30, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: "#8FD3FF", border: `3px solid ${C.ink}`, opacity: 1 - ph }} />; })}
    </AbsoluteFill>
  );
};

// ================================================================ 7. the search: everywhere, nothing (cues 10-11)
const PLACES = [
  { k: "chat", label: "হোয়াটসঅ্যাপ", at: () => S(10) + 0.1 }, { k: "mail", label: "ইমেইল", at: () => S(10) + 1.5 },
  { k: "laptop", label: "পুরোনো ল্যাপটপ", at: () => S(10) + 2.9 }, { k: "usb", label: "মামার পেনড্রাইভ", at: () => S(11) + 0.6 },
];
const PlaceIcon: React.FC<{ k: string }> = ({ k }) => (
  <svg width={300} height={300} viewBox="0 0 100 100">
    {k === "chat" && <g><path d="M14 20 h72 a8 8 0 0 1 8 8 v36 a8 8 0 0 1 -8 8 H40 l-18 16 v-16 h-8 a8 8 0 0 1 -8 -8 V28 a8 8 0 0 1 8 -8 Z" fill="#3DBE6A" stroke={C.ink} strokeWidth={4} /><path d="M24 38 h48 M24 52 h30" stroke="#fff" strokeWidth={5} strokeLinecap="round" /></g>}
    {k === "mail" && <g><rect x={10} y={24} width={80} height={56} rx={6} fill="#fff" stroke={C.ink} strokeWidth={4} /><path d="M12 28 L50 56 L88 28" stroke={C.ink} strokeWidth={4} fill="none" /></g>}
    {k === "laptop" && <g><rect x={18} y={20} width={64} height={44} rx={4} fill="#9AA3AE" stroke={C.ink} strokeWidth={4} /><rect x={24} y={26} width={52} height={32} fill="#3A4452" /><path d="M8 72 H92 L84 64 H16 Z" fill="#C7CDD4" stroke={C.ink} strokeWidth={4} strokeLinejoin="round" /><path d="M30 40 L44 36 M50 48 L62 42" stroke="#59606B" strokeWidth={2} /></g>}
    {k === "usb" && <g><rect x={30} y={30} width={40} height={56} rx={6} fill="#5B6CFF" stroke={C.ink} strokeWidth={4} /><rect x={38} y={12} width={24} height={20} fill="#D5D9E0" stroke={C.ink} strokeWidth={4} /><rect x={43} y={18} width={5} height={5} fill={C.ink} /><rect x={52} y={18} width={5} height={5} fill={C.ink} /><path d="M40 52 h20" stroke="#fff" strokeWidth={4} /></g>}
  </svg>
);
export const Search: React.FC<P> = ({ t }) => {
  const a = B(10), none = S(11) + 2.1;
  const cur = PLACES.reduce((acc, p, i) => (t >= p.at() ? i : acc), 0);
  return (
    <AbsoluteFill>
      <Comic t={t} bg={["#B8E1FF", "#FFD6E0", "#E3F5C8", "#FFE3B8"][cur]} />
      {t < none && (() => {
        const p = PLACES[cur], at = p.at();
        return (
          <div key={cur} style={{ position: "absolute", left: 0, right: 0, top: 520, display: "flex", flexDirection: "column", alignItems: "center", ...pop(t, at) }}>
            <div style={{ position: "relative" }}><PlaceIcon k={p.k} /><Stamp t={t} a={at + 0.55} text="✕" color={C.red} x={150} y={150} size={200} rot={-6} /></div>
            <Chip style={{ fontSize: 50, marginTop: 10 }}>{p.label}</Chip>
          </div>
        );
      })()}
      {/* everything at once: nowhere */}
      {t > none - 0.1 && (
        <AbsoluteFill style={{ opacity: on(t, none - 0.1, 0.2) }}>
          <div style={{ position: "absolute", left: 90, right: 90, top: 520, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {PLACES.map((p, i) => <div key={p.k} style={{ position: "relative", height: 260, display: "flex", justifyContent: "center", transform: "scale(0.8)", ...pop(t, none + i * 0.06) }}><PlaceIcon k={p.k} /><div style={{ position: "absolute", top: 40, fontFamily: BN, fontWeight: 700, fontSize: 200, color: C.red, lineHeight: 1 }}>✕</div></div>)}
          </div>
          <Head t={t} a={none} b={B(12)} parts={[{ s: "কোথাও", c: "ink" }, { s: "নেই।", c: "red" }]} size={130} y={300} />
        </AbsoluteFill>
      )}
      {t < none && <Person who="sabbir" x={860} y={1400} s={0.8} expr="panic" armL={40} armR={150} sweat={1} bob={Math.sin(t * 10) * 5} blink={blinkAt(t, 0.3)} look={-0.8} />}
    </AbsoluteFill>
  );
};

export { clamp };
