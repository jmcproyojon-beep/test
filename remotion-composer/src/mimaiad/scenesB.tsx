import React from "react";
import { AbsoluteFill } from "remotion";
import { B, E, S, TOTAL } from "./data";
import { CVChar, Person } from "./chars";
import { BN, Burst, C, Chip, Comic, Head, MIM, OLD, SLIDE, Static, Stamp, TVSlide, TYPE, clamp, ease, easeIn, easeOut, lerp, on, pop, rnd, spr } from "./kit";

type P = { t: number };
const blinkAt = (t: number, seed = 0) => ((t + seed) % 3.1) < 0.12;
const SW = SLIDE.w;
/** "আর তারপর…" ends here; the doc's half second of silence, then the reunion */
export const PAUSE_A = () => S(15) + 0.52, PAUSE_B = () => S(15) + 0.96;

// ================================================================ 8. Ma: the melodrama (cue 12)
export const Ma: React.FC<P> = ({ t }) => {
  const a = B(12);
  const pat = Math.sin((t - a) * 5) * 10;
  return (
    <AbsoluteFill>
      <Comic t={t} bg="#FFD9E2" />
      {/* soft-focus "old Bangla film" glow */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,255,255,0.85), rgba(255,217,226,0) 60%)" }} />
      {Array.from({ length: 14 }).map((_, i) => { const ph = ((t - a) * 0.25 + rnd(i)) % 1; return <div key={i} style={{ position: "absolute", left: 80 + rnd(i + 2) * 920, top: 1500 - ph * 1100, width: 40 + rnd(i + 4) * 50, height: 40 + rnd(i + 4) * 50, borderRadius: "50%", background: "rgba(255,255,255,0.5)", filter: "blur(6px)", opacity: Math.sin(ph * Math.PI) }} />; })}
      <Head t={t} a={S(12)} b={B(13)} small="মা:" parts={[{ s: "\"চিন্তা করিস না বাবা,", c: "ink" }]} parts2={[{ s: "ফিরে আসবে।\"", c: "red" }]} size={84} y={290} />
      <div style={{ position: "absolute", inset: 0, filter: "blur(0.6px)" }}>
        <Person who="sabbir" x={420} y={1390} s={1.2} expr="cry" tears={on(t, a + 0.4, 0.8)} armL={10} armR={10} blink={false} look={0.5} />
        <Person who="ma" x={720} y={1400} s={1.25} expr="calm" armL={133 + pat} armR={10} look={-0.6} blink={blinkAt(t)} />
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 9. Tuli: the idea (cue 13)
export const Tuli: React.FC<P> = ({ t }) => {
  const a = B(13), jump = spr(t, a + 0.15);
  const bulb = S(13) + 0.6;
  const hop = Math.abs(Math.sin((t - a) * 6)) * 30 * Math.exp(-(t - a) * 1.5);
  return (
    <AbsoluteFill>
      <Comic t={t} bg="#D8F3DC" rays={t > bulb ? "#FFF3B0" : undefined} />
      <Head t={t} a={S(13)} b={B(14)} small="তুলি: ভাইয়া," parts={[{ s: "মিমাইকে বল না!", c: "box" }]} size={92} y={290} />
      <Person who="sabbir" x={330} y={1390} s={1.1} expr={t > bulb + 0.6 ? "wow" : "sad"} armL={10} armR={10} look={1} blink={blinkAt(t, 1)} />
      <Person who="tuli" x={lerp(1300, 740, Math.min(1.05, jump))} y={1400 - hop} s={1.25} expr="idea" armL={30} armR={160} look={-1} talk={t > S(13) ? Math.abs(Math.sin(t * 10)) : 0} />
      {/* the light bulb */}
      {t > bulb - 0.2 && <div style={{ position: "absolute", left: 670, top: 540, ...pop(t, bulb - 0.2) }}>
        <svg width={150} height={200} viewBox="0 0 60 80">
          {t > bulb && Array.from({ length: 8 }).map((_, i) => { const ang = (i / 8) * Math.PI * 2; return <path key={i} d={`M${30 + Math.cos(ang) * 30} ${28 + Math.sin(ang) * 30} L${30 + Math.cos(ang) * 38} ${28 + Math.sin(ang) * 38}`} stroke={C.sun} strokeWidth={4} strokeLinecap="round" />; })}
          <circle cx={30} cy={28} r={22} fill={t > bulb ? C.sun : "#EEE"} stroke={C.ink} strokeWidth={3} />
          <rect x={20} y={48} width={20} height={16} rx={3} fill="#AAB" stroke={C.ink} strokeWidth={3} />
        </svg>
      </div>}
    </AbsoluteFill>
  );
};

// ================================================================ 10. MimAI: "amar cv ta dao" (cue 14), a mock of the app's chat as its site shows it
const Bubble: React.FC<{ out?: boolean; children: React.ReactNode; time: string; style?: React.CSSProperties }> = ({ out, children, time, style }) => (
  <div style={{ alignSelf: out ? "flex-end" : "flex-start", maxWidth: 520, padding: "16px 20px 10px", borderRadius: out ? "22px 22px 6px 22px" : "22px 22px 22px 6px", background: out ? C.teal : "#fff",
    color: out ? "#F3FBF8" : "#15211C", boxShadow: "0 6px 18px rgba(16,60,48,0.16)", fontFamily: BN, fontWeight: 700, fontSize: 34, ...style }}>
    {children}<div style={{ fontFamily: BN, fontWeight: 500, fontSize: 20, opacity: 0.6, textAlign: "right", marginTop: 4 }}>{time}</div>
  </div>
);
export const App: React.FC<P> = ({ t }) => {
  const a = B(14), said = S(14) + 0.7, reply = S(14) + 1.15;
  const rec = t > S(14) - 0.2 && t < E(14);
  return (
    <AbsoluteFill>
      <Comic t={t} bg={C.tealT} />
      <div style={{ position: "absolute", left: 240, top: 420, width: 600, height: 1000, borderRadius: 64, background: "#15161A", border: "12px solid #2A2C33", boxShadow: "0 40px 80px rgba(10,40,32,0.35)", overflow: "hidden", ...pop(t, a + 0.05, true) }}>
        <div style={{ position: "absolute", inset: 0, background: C.mPaper, display: "flex", flexDirection: "column" }}>
          {/* header */}
          <div style={{ height: 120, background: C.teal, display: "flex", alignItems: "center", gap: 16, padding: "30px 26px 0" }}>
            <div style={{ width: 64, height: 64, borderRadius: 32, background: C.marigold, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MIM, fontWeight: 800, fontSize: 38, color: "#fff" }}>ম</div>
            <div><div style={{ fontFamily: MIM, fontWeight: 800, fontSize: 38, color: "#fff", lineHeight: 1 }}>মিমাই</div><div style={{ fontFamily: BN, fontWeight: 500, fontSize: 22, color: "#BFE9DD" }}>online</div></div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18, padding: 22, justifyContent: "flex-end" }}>
            {t > said && <div style={pop(t, said)}><Bubble out time="9:41 AM">🎤 amar cv ta dao</Bubble></div>}
            {t > reply && <div style={pop(t, reply)}>
              <Bubble time="9:41 AM">📁 পেয়েছি!
                <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 14, background: C.tealT, display: "flex", gap: 12, alignItems: "center" }}>
                  <span style={{ fontSize: 40 }}>📄</span>
                  <div><div style={{ fontFamily: TYPE, fontSize: 24, color: "#15211C" }}>CV_final_final_NEW_v3.pdf</div><div style={{ fontFamily: BN, fontWeight: 500, fontSize: 20, color: "#4C5B54" }}>PDF · ২ বছর আগে</div></div>
                </div>
                <div style={{ marginTop: 10, fontSize: 28, color: C.teal }}>🔗 Drive-এ খুলুন</div>
              </Bubble>
            </div>}
          </div>
          {/* the input bar with the mic */}
          <div style={{ height: 120, display: "flex", alignItems: "center", gap: 16, padding: "0 22px 22px" }}>
            <div style={{ flex: 1, height: 74, borderRadius: 37, background: "#fff", border: "2px solid #DCE4DE", display: "flex", alignItems: "center", padding: "0 24px", gap: 6 }}>
              {rec ? Array.from({ length: 22 }).map((_, i) => <div key={i} style={{ width: 8, borderRadius: 4, background: C.teal, height: 10 + Math.abs(Math.sin(t * 14 + i * 0.7)) * 40 }} />)
                : <span style={{ fontFamily: BN, fontWeight: 500, fontSize: 26, color: "#7C8A82" }}>Paloan AI-কে লিখুন বা বলুন…</span>}
            </div>
            <div style={{ width: 74, height: 74, borderRadius: 37, background: rec ? C.marigold : C.teal, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, transform: `scale(${rec ? 1 + 0.08 * Math.sin(t * 12) : 1})` }}>🎤</div>
          </div>
        </div>
      </div>
      <Head t={t} a={S(14)} b={PAUSE_A()} parts={[{ s: "\"amar cv ta dao\"", c: "teal" }]} size={84} y={290} mim />
      <Person who="sabbir" x={180} y={1480} s={0.75} expr="talk" talk={rec ? Math.abs(Math.sin(t * 12)) : 0} armL={10} armR={120} look={1} />
      {/* "আর তারপর…" */}
      {t > S(15) + 0.15 && <AbsoluteFill style={{ background: "rgba(10,20,16,0.82)", opacity: on(t, S(15) + 0.15, 0.2) }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", fontFamily: OLD, fontSize: 110, color: "#fff", opacity: on(t, S(15) + 0.2, 0.15) }}>আর তারপর…</div>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

// ================================================================ 11. the reunion, in slow motion (cue 15 second half)
export const Reunion: React.FC<P> = ({ t }) => {
  const a = PAUSE_B(), hug = a + 1.35;
  const run = on(t, a, hug - a);
  const cvX = lerp(980, 640, easeOut(run)), cvS = lerp(0.45, 1.05, easeOut(run));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #FFD98A 0%, #FFE9B8 40%, #BFE6A8 60%, #7BC96F 100%)" }} />
      <div style={{ position: "absolute", left: 540 - 220, top: 520, width: 440, height: 440, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,250,220,1), rgba(255,220,140,0))" }} />
      <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 960 }}><path d="M0 120 Q300 40 600 110 T1080 80 V700 H0 Z" fill={C.grass} /><path d="M0 260 Q400 180 1080 240 V700 H0 Z" fill={C.grassD} opacity={0.6} /></svg>
      {/* petals in the air */}
      {Array.from({ length: 22 }).map((_, i) => { const ph = ((t - a) * 0.18 + rnd(i)) % 1; return <div key={i} style={{ position: "absolute", left: rnd(i + 1) * 1080 + Math.sin(t + i) * 30, top: 300 + ph * 1300, width: 18, height: 12, borderRadius: "50%", background: i % 2 ? "#FF8FAB" : "#FFF", transform: `rotate(${t * 90 + i * 30}deg)`, opacity: 0.9 }} />; })}
      {/* the family behind, wiping tears */}
      <Person who="ma" x={180} y={1260} s={0.7} expr="cry" tears={0.8} armL={10} armR={150} />
      <Person who="tuli" x={920} y={1260} s={0.7} expr="cry" tears={0.8} armL={150} armR={10} />
      <Person who="sabbir" x={420} y={1450} s={1.15} expr={t > hug ? "happy" : "wow"} armL={t > hug ? 70 : 30} armR={t > hug ? 70 : 120} look={1} tears={0.5} />
      <CVChar x={t > hug ? 560 : cvX} y={t > hug ? 1380 : lerp(1180, 1400, easeOut(run))} s={t > hug ? 1.05 : cvS} run={t < hug ? (t - a) * 1.1 : undefined} hug={t > hug ? 1 : 0} expr="happy" blink={false} look={-1} />
      {t > hug && Array.from({ length: 6 }).map((_, i) => { const ph = ((t - hug) * 0.6 + i / 6) % 1; return <div key={i} style={{ position: "absolute", left: 470 + (i - 2.5) * 40, top: 640 - ph * 200, fontSize: 50, opacity: 1 - ph }}>❤</div>; })}
      <Head t={t} a={S(15) + 1.0} b={B(16)} parts={[{ s: "সিভি ফিরে এলো", c: "ink" }, { s: "বাড়িতে!", c: "red" }]} size={96} y={290} />
    </AbsoluteFill>
  );
};

// ================================================================ 12. the notice again: found (cues 16-18)
export const Found: React.FC<P> = ({ t }) => {
  const a = B(16), stamp = S(16) + 1.6, finder = S(17), free = S(18) + 1.7;
  return (
    <AbsoluteFill>
      <TVSlide t={t}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 40, textAlign: "center", fontFamily: OLD, fontSize: 90, color: C.bw0 }}>নিখোঁজ সিভি</div>
        <div style={{ position: "absolute", left: 60, top: 190, width: 300, height: 380, background: "#E9E6DF", border: `8px solid ${C.bw1}` }}><CVChar x={150} y={380} s={0.82} bw expr="happy" blink={blinkAt(t)} /></div>
        <div style={{ position: "absolute", left: 410, top: 230, display: "flex", flexDirection: "column", gap: 30, fontFamily: OLD, fontSize: 58, color: C.bw0 }}>
          <div style={{ opacity: on(t, S(16) + 0.3, 0.01) }}>অবস্থা: সুস্থ</div>
          <div style={{ opacity: on(t, finder, 0.01) }}>সন্ধানদাতা: <b style={{ fontFamily: MIM, fontWeight: 800 }}>মিমাই</b></div>
          <div style={{ opacity: on(t, S(18), 0.01) }}>পুরস্কার: লাগবে না</div>
        </div>
        <Stamp t={t} a={stamp} text="পাওয়া গেছে ✓" x={SW / 2 + 40} y={680} color={C.bw0} size={90} old />
      </TVSlide>
      {t > free && <div style={{ position: "absolute", left: 0, right: 0, top: 1310, display: "flex", justifyContent: "center", ...pop(t, free) }}>
        <Chip bg={C.marigold} style={{ fontFamily: MIM, fontWeight: 800, fontSize: 56 }}>মিমাই ফ্রি · ৳০</Chip>
      </div>}
      <Head t={t} a={S(16)} b={B(19)} parts={[{ s: "পাওয়া", c: "white" }, { s: "গেছে!", c: "yellow" }]} dark size={100} y={290} />
      <Static t={t} o={1 - on(t, a, 0.15)} />
    </AbsoluteFill>
  );
};

// ================================================================ 13. what MimAI does (cues 19-20), in MimAI's colours
export const Features: React.FC<P> = ({ t }) => {
  const a = B(19);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: C.mPaper }} />
      <Head t={t} a={S(19)} b={E(19) + 0.1} small="নাম মনে না থাকলেও" parts={[{ s: "বলুন কী খুঁজছেন", c: "box" }]} size={88} y={290} mim />
      <Head t={t} a={S(20)} b={B(21)} small="ফাইল থাকে" parts={[{ s: "আপনার নিজের", c: "ink" }, { s: "গুগল ড্রাইভে", c: "teal" }]} size={88} y={290} mim />
      {/* speech: you say it */}
      <div style={{ position: "absolute", left: 120, top: 620, width: 840, padding: "30px 34px", borderRadius: 34, background: "#fff", boxShadow: "0 18px 40px rgba(16,60,48,0.16)", display: "flex", alignItems: "center", gap: 24, ...pop(t, S(19) + 0.2) }}>
        <div style={{ width: 110, height: 110, borderRadius: 55, background: C.teal, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, flexShrink: 0 }}>🎤</div>
        <div><div style={{ fontFamily: BN, fontWeight: 500, fontSize: 30, color: "#4C5B54" }}>মুখে বলুন, মিমাই খুঁজবে</div><div style={{ fontFamily: BN, fontWeight: 700, fontSize: 46, color: "#15211C" }}>"amar cv ta dao"</div></div>
      </div>
      {/* your own Drive */}
      <div style={{ position: "absolute", left: 120, top: 920, width: 840, padding: "30px 34px", borderRadius: 34, background: "#fff", boxShadow: "0 18px 40px rgba(16,60,48,0.16)", display: "flex", alignItems: "center", gap: 24, ...pop(t, S(20) + 0.2) }}>
        <svg width={110} height={110} viewBox="0 0 64 64" style={{ flexShrink: 0 }}><path d="M6 18 a5 5 0 0 1 5 -5 h14 l6 6 h22 a5 5 0 0 1 5 5 v26 a5 5 0 0 1 -5 5 H11 a5 5 0 0 1 -5 -5 Z" fill={C.marigold} /><path d="M20 40 a8 8 0 0 1 2 -15 a10 10 0 0 1 19 3 a7 7 0 0 1 1 13 Z" fill="#fff" /></svg>
        <div><div style={{ fontFamily: BN, fontWeight: 500, fontSize: 30, color: "#4C5B54" }}>সব জমা থাকে</div><div style={{ fontFamily: BN, fontWeight: 700, fontSize: 46, color: "#15211C" }}>আপনার নিজের Google Drive-এ</div></div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1230, display: "flex", justifyContent: "center", gap: 20, ...pop(t, S(20) + 0.9) }}>
        {["📱 Android", "🍎 iPhone", "🪟 Windows", "🌐 ব্রাউজার"].map((x) => <div key={x} style={{ padding: "10px 20px", borderRadius: 30, background: C.tealT, color: C.tealD, fontFamily: BN, fontWeight: 700, fontSize: 28 }}>{x}</div>)}
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 14. Rubel, the line, the download (cues 21-24)
export const Outro: React.FC<P> = ({ t }) => {
  const a = B(21), card = S(24) - 0.1;
  const pull = ease(on(t, card - 0.2, 0.8));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.teal} 0%, ${C.tealD} 100%)` }} />
      <AbsoluteFill style={{ opacity: 1 - pull, transform: `scale(${lerp(1, 0.7, pull)})`, transformOrigin: "50% 70%" }}>
        <Person who="sabbir" x={210} y={1330} s={0.8} expr="happy" armL={10} armR={150 + Math.sin(t * 6) * 20} look={0.5} blink={blinkAt(t, 2)} />
        <CVChar x={880} y={1320} s={0.85} expr="happy" wave={t * 1.4} blink={blinkAt(t, 1)} look={-0.5} />
        <Person who="rubel" x={540} y={1400} s={1.25} expr={t > S(21) && t < E(23) ? "talk" : "happy"} talk={Math.abs(Math.sin(t * 9)) * (t < E(23) ? 1 : 0)} armL={20} armR={t > S(22) && t < E(22) ? 100 : 25} blink={blinkAt(t, 0.7)} />
      </AbsoluteFill>
      <Head t={t} a={S(21)} b={E(21) + 0.1} small="আমি রুবেল মিয়া —" parts={[{ s: "Rapar Rubel", c: "yellow" }]} dark size={100} y={290} />
      <Head t={t} a={S(22)} b={E(22) + 0.1} small="ফাইল হারায় না —" parts={[{ s: "হারায় তার", c: "white" }, { s: "ঠিকানা", c: "box" }]} dark size={92} y={290} mim />
      <Head t={t} a={S(23)} b={card - 0.1} small="ঠিকানা রাখার দায়িত্ব" parts={[{ s: "মিমাই-এর", c: "box" }]} dark size={100} y={290} mim />
      {/* end card */}
      {t > card - 0.2 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center", opacity: on(t, card - 0.2, 0.4) }}>
          <div style={{ display: "inline-flex", width: 200, height: 200, borderRadius: 100, border: "5px solid #F3FBF8", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontSize: 110, color: "#F3FBF8", letterSpacing: -6, ...pop(t, card) }}>rr</div>
          <div style={{ fontFamily: MIM, fontWeight: 800, fontSize: 150, color: "#fff", lineHeight: 1.1, marginTop: 30, ...pop(t, card + 0.25) }}>মিমাই</div>
          <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 44, color: "#BFE9DD", ...pop(t, card + 0.4) }}>আপনার সব ফাইলের এক ঠিকানা</div>
          <div style={{ display: "inline-block", marginTop: 40, padding: "20px 44px", borderRadius: 50, background: C.marigold, color: C.ink, fontFamily: MIM, fontWeight: 800, fontSize: 52, boxShadow: `6px 6px 0 ${C.ink}`, ...pop(t, card + 0.6) }}>📱 ফ্রি ডাউনলোড</div>
          <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 50, color: "#fff", marginTop: 26, ...pop(t, card + 0.8) }}>mimai.onrender.com</div>
          <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 32, color: "#BFE9DD", marginTop: 18, ...pop(t, card + 1.0) }}>রুবেল মিয়া · Rapar Rubel</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export { TOTAL, clamp, easeIn, Burst, rnd };
