import React from "react";
import { AbsoluteFill } from "remotion";
import { B, E, S, TOTAL } from "./data";
import { Avatar, BN, Burst, C, Chip, Head, IconK, Jar, NUM, OIcon, Padlock, Parcel, Phone, Stamp, bn, clamp, ease, easeOut, lerp, on, pop, rnd, spr, W } from "./kit";

type P = { t: number };

// ================================================================ 8. the turn: split screen, "500 jars!" (cues 14-15)
export const Turn: React.FC<P> = ({ t }) => {
  const a = B(14);
  const slide = ease(on(t, a, 0.5));
  const wow = S(15) + 0.2;
  return (
    <AbsoluteFill>
      {/* top: Jamal on the phone (warm); bottom: Nusrat (night) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 960, background: C.yellowL, transform: `translateX(${(1 - slide) * -W}px)` }}>
        <div style={{ position: "absolute", left: 80, top: 330 }}><Avatar s={2.2} cloth="#E9DCC0" hair="#9A948A" glasses mustache skin="#B57A52" /></div>
        <div style={{ position: "absolute", left: 420, top: 300, width: 580, padding: "26px 30px", borderRadius: 30, background: "#fff", border: `4px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}`, ...pop(t, S(14) + 0.1) }}>
          <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 48, color: C.ink, lineHeight: 1.3 }}>"এই আচার কে বানিয়েছে?"</div>
          {t > S(15) - 0.1 && <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 52, color: C.red, lineHeight: 1.3, ...pop(t, S(15)) }}>"আমার <span style={{ fontFamily: NUM, fontSize: 70 }}>500</span> বয়াম লাগবে।"</div>}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 960, width: W, height: 960, background: C.night, transform: `translateX(${(1 - slide) * W}px)` }}>
        <div style={{ position: "absolute", left: 640, top: 40 }}><Phone s={0.5} glow={0.5}><div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#2B3A5C,#0E1424)" }} /></Phone></div>
        <div style={{ position: "absolute", left: 140, top: 30, transform: `scale(${t > wow ? 1 + 0.15 * spr(t, wow) - 0.15 : 1})` }}><Avatar s={2.2} cloth={C.green} scarf="#7BC47F" /></div>
        {/* her eyes widen on "500" */}
        {t > wow && <svg width={308} height={308} style={{ position: "absolute", left: 140, top: 30 }} viewBox="0 0 140 140"><circle cx={60} cy={64} r={7} fill="#fff" stroke="#1a1410" strokeWidth={2} /><circle cx={80} cy={64} r={7} fill="#fff" stroke="#1a1410" strokeWidth={2} /><circle cx={60} cy={64} r={3} fill="#1a1410" /><circle cx={80} cy={64} r={3} fill="#1a1410" /><ellipse cx={70} cy={82} rx={6} ry={7} fill="#1a1410" /></svg>}
        {/* the worry bubble pops */}
        {t < wow + 0.1 && <div style={{ position: "absolute", left: 440, top: 300, opacity: 1 - on(t, wow, 0.08), transform: `scale(${1 + on(t, wow - 0.1, 0.1) * 0.3})` }}><Chip bg={C.cream}>অভিযোগ?</Chip></div>}
        <Burst t={t} a={wow} x={540} y={360} r={240} n={16} />
        {t > wow && <div style={{ position: "absolute", left: 0, right: 0, top: 290, textAlign: "center", ...pop(t, wow + 0.1) }}>
          <span style={{ fontFamily: NUM, fontSize: 190, color: C.yellow, lineHeight: 1 }}>500</span><span style={{ fontFamily: BN, fontWeight: 700, fontSize: 90, color: C.cream }}> বয়াম!!</span>
        </div>}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 952, height: 16, background: C.ink, opacity: slide }} />
    </AbsoluteFill>
  );
};

// ================================================================ 9. the challenge: 500 jars vs a small kitchen, then half in advance (cues 16-17)
const JarIcon: React.FC<{ s?: number; full?: boolean }> = ({ s = 1, full }) => (
  <svg width={30 * s} height={40 * s} viewBox="0 0 30 40"><rect x={3} y={8} width={24} height={30} rx={6} fill={full ? "#E7A93A" : "rgba(255,255,255,0.65)"} stroke={C.ink} strokeWidth={2} /><rect x={5} y={3} width={20} height={7} rx={2} fill={C.red} /></svg>
);
export const Challenge: React.FC<P> = ({ t }) => {
  const a = B(16), deal = S(17);
  const flash = t > S(16) + 1.6 && t < deal ? Math.round((t * 3) % 1) : 0;
  const shake = on(t, deal + 0.5, 0.4) * Math.sin(Math.PI * on(t, deal + 0.5, 0.4));
  return (
    <AbsoluteFill>
      <Head t={t} a={S(16)} b={E(16) + 0.1} small="ছোট্ট রান্নাঘর, তিন হাজার টাকা" parts={[{ s: "কিন্তু", c: "ink" }, { s: "500", c: "num" }, { s: "বয়াম?", c: "ink" }]} size={104} y={300} />
      <Head t={t} a={deal} b={B(18)} small="সাহস করে চাইল" parts={[{ s: "অর্ধেক টাকা অগ্রিম", c: "box" }]} size={92} y={300} />
      {/* a wall of 500 jars (20 x 25) */}
      <div style={{ position: "absolute", left: 412, top: 640, width: 625, display: "flex", flexWrap: "wrap", gap: 1, opacity: t < deal + 0.2 ? 1 : 1 - on(t, deal + 0.2, 0.3) }}>
        {Array.from({ length: 500 }).map((_, i) => { const at = a + 0.2 + (i / 500) * 1.4; return t > at ? <div key={i} style={{ transform: `scale(${Math.min(1.15, spr(t, at))})` }}><JarIcon s={0.8} /></div> : <div key={i} style={{ width: 24, height: 32 }} />; })}
      </div>
      {/* the tiny kitchen */}
      <div style={{ position: "absolute", left: 60, top: 1120, opacity: t < deal + 0.2 ? 1 : 1 - on(t, deal + 0.2, 0.3), ...pop(t, a + 0.4) }}>
        <svg width={300} height={240} viewBox="0 0 300 240"><path d="M30 110 L150 30 L270 110 V230 H30 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} /><rect x={120} y={150} width={60} height={80} fill={C.kraft} stroke={C.ink} strokeWidth={5} /></svg>
        <div style={{ textAlign: "center", fontFamily: BN, fontWeight: 700, fontSize: 36, color: C.ink, marginTop: 4 }}>ছোট্ট রান্নাঘর</div>
      </div>
      {/* the calculator, blinking red */}
      {t < deal + 0.3 && <div style={{ position: "absolute", left: 60, top: 680, width: 300, padding: 22, borderRadius: 26, background: "#2A2C33", border: `5px solid ${C.ink}`, opacity: 1 - on(t, deal, 0.3), ...pop(t, S(16) + 1.2) }}>
        <div style={{ padding: "14px 18px", borderRadius: 12, background: flash ? C.red : "#C9D7B8", fontFamily: NUM, fontSize: 80, color: flash ? "#fff" : C.ink, textAlign: "right" }}>৳3,000</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 16 }}>{Array.from({ length: 9 }).map((_, i) => <div key={i} style={{ height: 40, borderRadius: 8, background: i === 8 ? C.yellow : "#4A4D57" }} />)}</div>
      </div>}
      {/* the deal: two hands, the stamp */}
      {t > deal && (
        <AbsoluteFill style={{ opacity: on(t, deal, 0.3) }}>
          <svg width={W} height={500} style={{ position: "absolute", left: 0, top: 760 }} viewBox="0 0 1080 500">
            <g transform={`translate(${lerp(-200, 0, easeOut(on(t, deal, 0.5)))} ${shake * 20})`}><path d="M80 250 H430 a40 40 0 0 1 40 40 v0 a40 40 0 0 1 -40 40 H80 Z" fill={C.green} /><path d="M380 210 a50 50 0 0 1 120 30 v70 a40 40 0 0 1 -40 40 h-80 Z" fill="#C98B62" /></g>
            <g transform={`translate(${lerp(200, 0, easeOut(on(t, deal, 0.5)))} ${-shake * 20})`}><path d="M1000 250 H650 a40 40 0 0 0 -40 40 v0 a40 40 0 0 0 40 40 H1000 Z" fill="#E9DCC0" stroke={C.ink} strokeWidth={4} /><path d="M700 220 a50 50 0 0 0 -120 30 v70 a40 40 0 0 0 40 40 h80 Z" fill="#B57A52" /></g>
          </svg>
          <Stamp t={t} a={deal + 1.0} text="৫০% অগ্রিম ✓" x={540} y={1290} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 650, display: "flex", justifyContent: "center", ...pop(t, deal + 1.6) }}><Chip bg={C.yellow}>চাচা রাজি!</Chip></div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ 10. everyone together: 3 weeks, 0 -> 500 (cues 18-19)
const TEAM = [
  { n: "মা", cloth: "#fff", scarf: C.red, skin: "#B97C55" }, { n: "খালা", cloth: "#8E5BB5", scarf: "#C9A3E6", skin: "#C48A5E" },
  { n: "", cloth: "#2E86C1", scarf: "#85C1E9", skin: "#C98B62" }, { n: "", cloth: "#D35400", scarf: "#F5B041", skin: "#B57A52" }, { n: "", cloth: "#17A589", scarf: "#76D7C4", skin: "#C98B62" },
  { n: "", cloth: "#CB4335", scarf: "#F1948A", skin: "#A86D48" }, { n: "", cloth: "#7D6608", scarf: "#F4D03F", skin: "#C48A5E" },
];
export const Team: React.FC<P> = ({ t }) => {
  const a = B(18), run = S(19);
  const p = easeOut(on(t, run, Math.max(1, E(19) - run - 0.3)));
  const count = Math.round(500 * p);
  const days = (t - run) * 3;   // the sky turns: sun and moon
  const night = run < t ? 0.5 - 0.5 * Math.cos(days * Math.PI * 2) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "#1B2440", opacity: night * 0.7 }} />
      <Head t={t} a={S(18)} b={E(18) + 0.1} small="সবাই মিলে" parts={[{ s: "মা, খালা,", c: "ink" }, { s: "পাশের বাড়ির পাঁচজন", c: "green" }]} size={88} y={300} />
      <Head t={t} a={run} b={B(20)} small="তিন সপ্তাহ দিনরাত" parts={[{ s: bn(count), c: "num" }, { s: "বয়াম", c: count === 500 ? "green" : "ink" }, ...(count === 500 ? [{ s: "রেডি ✓", c: "green" as const }] : [])]} size={104} y={300} />
      {/* sun and moon on an arc */}
      {t > run && [0, 1].map((m) => { const ang = days * Math.PI * 2 + m * Math.PI; const x = 540 + Math.cos(ang) * 420, y = 760 - Math.sin(ang) * 160; return y < 780 ? <div key={m} style={{ position: "absolute", left: x - 50, top: y - 50, width: 100, height: 100, borderRadius: 50, background: m ? "#E8ECF5" : C.yellow, boxShadow: m ? "inset -22px -6px 0 #B9C2D6" : `0 0 40px ${C.yellow}` }} /> : null; })}
      {/* the team */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 14, padding: "0 80px" }}>
        {TEAM.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `translateY(${t > run ? Math.sin(t * 8 + i) * 6 : 0}px)`, ...pop(t, S(18) + 0.2 + i * 0.25) }}>
            <Avatar s={i < 2 ? 1.25 : 1.05} cloth={m.cloth} scarf={m.scarf} skin={m.skin} />
            {m.n && <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 32, color: night > 0.5 ? C.cream : C.ink }}>{m.n}</div>}
          </div>
        ))}
      </div>
      {/* jars filling: 50 icons, each = 10 jars */}
      <div style={{ position: "absolute", left: 140, top: 1150, width: 800, display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center", opacity: on(t, run - 0.2, 0.3) }}>
        {Array.from({ length: 50 }).map((_, i) => <JarIcon key={i} s={1.25} full={i < Math.round(p * 50)} />)}
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 11. the restaurant: "where can we get this?" (cue 20)
export const Customers: React.FC<P> = ({ t }) => {
  const a = B(20);
  const pan = lerp(0, -40, ease(on(t, a, 5)));
  const TABLES = [{ x: 90, y: 700 }, { x: 580, y: 820 }, { x: 140, y: 1110 }, { x: 600, y: 1180 }];
  return (
    <AbsoluteFill style={{ transform: `translateX(${pan}px)` }}>
      <Head t={t} a={S(20)} b={B(21)} small="রেস্টুরেন্টে কাস্টমাররা জিজ্ঞেস করতে লাগল" parts={[{ s: "এই আচার", c: "ink" }, { s: "কোথায় পাব?", c: "red" }]} size={100} y={300} />
      {TABLES.map((tb, i) => {
        const at = S(20) + 0.3 + i * 0.6;
        return (
          <div key={i} style={{ position: "absolute", left: tb.x, top: tb.y, width: 400, height: 260, ...pop(t, at) }}>
            <div style={{ position: "absolute", left: 20, top: 150, width: 360, height: 70, borderRadius: 16, background: C.kraft, border: `4px solid ${C.ink}` }} />
            <div style={{ position: "absolute", left: 10, top: 30 }}><Avatar s={0.9} cloth={["#2E86C1", "#CB4335", "#17A589", "#8E5BB5"][i]} hair="#2A1E18" skin={["#C98B62", "#B57A52", "#C48A5E", "#A86D48"][i]} /></div>
            <div style={{ position: "absolute", left: 270, top: 30 }}><Avatar s={0.9} cloth={["#D35400", "#7D6608", "#2E7D32", "#C62828"][i]} scarf={i % 2 ? "#F5B041" : undefined} /></div>
            <div style={{ position: "absolute", left: 160, top: lerp(90, 20, easeOut(on(t, at + 0.4, 0.5))) }}><Jar s={0.3} /></div>
            <div style={{ position: "absolute", left: 300, top: -50, fontFamily: BN, fontWeight: 700, fontSize: 80, color: C.red, ...pop(t, at + 0.6) }}>?</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ================================================================ 12. the answer: the padlock opens, the label reads (cues 21-22)
export const Reveal: React.FC<P> = ({ t }) => {
  const a = B(21), open = S(22) - 0.1;
  const o = on(t, open, 0.35);
  const fall = on(t, open + 0.35, 0.7);
  return (
    <AbsoluteFill>
      <Head t={t} a={S(21)} b={E(21) + 0.1} parts={[{ s: "আর সেই", c: "cream" }, { s: "ছোট্ট জিনিস?", c: "yellow" }]} size={110} dark y={300} />
      <Head t={t} a={S(22)} b={B(23)} small="বয়ামের গায়ে হাতে লেখা" parts={[{ s: "নাম আর ফোন নম্বর", c: "box" }]} size={92} dark y={300} />
      <div style={{ position: "absolute", left: 330, top: 620, width: 420, height: 560, transform: `scale(${lerp(1.3, 1.5, ease(on(t, open, 1.6)))})`, transformOrigin: "50% 45%", ...pop(t, a + 0.05, true) }}>
        <div style={{ position: "relative", width: 420, height: 560 }}>
          <Jar s={1.4} label={t < open + 0.3 ? "blur" : "name"} glow={on(t, open + 0.4, 0.6)} />
          {t < open + 1.2 && <div style={{ position: "absolute", left: 98, top: 266 + easeOut(fall) * 600, transform: `rotate(${fall * 60}deg)`, opacity: 1 - on(t, open + 0.9, 0.3) }}><Padlock s={1.4} x={0} y={0} open={o} /></div>}
        </div>
      </div>
      <Burst t={t} a={open + 0.35} x={540} y={900} r={380} n={16} colors={[C.yellow, C.cream]} />
    </AbsoluteFill>
  );
};

// ================================================================ 13. the lesson, and one year later (cues 23-24)
export const Lesson: React.FC<P> = ({ t }) => {
  const a = B(23), yr = S(24);
  const van = easeOut(on(t, yr + 1.0, 2.6));
  return (
    <AbsoluteFill>
      <Head t={t} a={S(23)} b={E(23) + 0.1} small="ভুলটা" parts={[{ s: "কুরিয়ারের", c: "red" }, { s: "ছিল", c: "ink" }]} size={110} y={300} />
      <Head t={t} a={yr} b={B(25)} small="কিন্তু সুযোগ ধরা গেল, কারণ" parts={[{ s: "পণ্যে", c: "ink" }, { s: "তার পরিচয়", c: "box" }, { s: "ছিল", c: "ink" }]} size={90} y={300} />
      {/* the courier's mistake: the two labels again, crossed */}
      {t < yr + 0.3 && <div style={{ position: "absolute", left: 0, right: 0, top: 740, display: "flex", justifyContent: "center", gap: 40, opacity: 1 - on(t, yr, 0.3) }}>
        <div style={pop(t, a + 0.2)}><Parcel s={0.9} label="মিরপুর" /></div>
        <svg width={120} height={120} style={{ alignSelf: "center", ...pop(t, a + 0.6) }}><path d="M20 60 H100 M70 30 L100 60 L70 90" stroke={C.red} strokeWidth={12} fill="none" strokeLinecap="round" /></svg>
        <div style={pop(t, a + 0.4)}><Parcel s={0.9} label="ধানমন্ডি" /></div>
      </div>}
      {/* one year later: Satkora Bari, 12 women, parcels across the country */}
      {t > yr && (
        <AbsoluteFill style={{ opacity: on(t, yr, 0.35) }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", ...pop(t, yr + 0.2) }}><Chip bg={C.ink} color={C.cream} style={{ fontSize: 32 }}>১ বছর পর</Chip></div>
          <div style={{ position: "absolute", left: 190, top: 740, width: 700, padding: "20px 0", textAlign: "center", background: C.green, border: `8px solid ${C.ink}`, borderRadius: 16, boxShadow: `10px 10px 0 ${C.ink}`, ...pop(t, yr + 0.5) }}>
            <span style={{ fontFamily: BN, fontWeight: 700, fontSize: 84, color: C.yellow }}>সাতকরা বাড়ি</span>
          </div>
          <div style={{ position: "absolute", left: 90, right: 90, top: 940, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
            {Array.from({ length: 12 }).map((_, i) => <div key={i} style={pop(t, yr + 0.9 + i * 0.08)}><Avatar s={0.85} cloth={["#2E7D32", "#C62828", "#8E5BB5", "#2E86C1", "#D35400", "#17A589"][i % 6]} scarf={["#7BC47F", "#F1948A", "#C9A3E6", "#85C1E9", "#F5B041", "#76D7C4"][i % 6]} skin={["#C98B62", "#B57A52", "#C48A5E", "#A86D48"][i % 4]} /></div>)}
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1200, textAlign: "center", fontFamily: BN, fontWeight: 700, fontSize: 40, color: C.ink, ...pop(t, yr + 1.8) }}>গ্রামের ১২ জন নারী · সারা দেশে ডেলিভারি</div>
          {/* the van drives across with parcels */}
          <div style={{ position: "absolute", left: lerp(-360, 1100, van), top: 1280 }}>
            <svg width={340} height={150} viewBox="0 0 340 150"><rect x={10} y={20} width={210} height={90} rx={10} fill={C.cream} stroke={C.ink} strokeWidth={5} /><path d="M220 50 H290 L325 85 V110 H220 Z" fill={C.green} stroke={C.ink} strokeWidth={5} /><circle cx={70} cy={115} r={22} fill={C.ink} /><circle cx={270} cy={115} r={22} fill={C.ink} /><text x={115} y={75} textAnchor="middle" fontFamily={BN} fontWeight={700} fontSize={30} fill={C.green}>সাতকরা বাড়ি</text></svg>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ 14. Rapar Rubel: the same idea, six industries, one system (cues 25-34), ink
const WORK: { k: IconK; w: string; n: number }[] = [
  { k: "bag", w: "রিটেইল", n: 26 }, { k: "bubble", w: "ব্র্যান্ড", n: 27 }, { k: "plane", w: "ভ্রমণ", n: 28 },
  { k: "key", w: "জমি-বাড়ি", n: 29 }, { k: "code", w: "সফটওয়্যার", n: 30 }, { k: "aa", w: "AI", n: 31 },
];
export const Outro: React.FC<P> = ({ t }) => {
  const a = B(25), link = S(32), card = S(34);
  const morph = ease(on(t, a + 0.2, 0.9));
  const cur = WORK.reduce((acc, w, i) => (t >= S(w.n) - 0.1 ? i : acc), -1);
  // icon positions on a hexagon; they gather into a tighter ring when they connect
  const ring = lerp(300, 250, ease(on(t, link, 1.0)));
  const pos = (i: number) => { const ang = -Math.PI / 2 + (i / 6) * Math.PI * 2; return { x: 540 + Math.cos(ang) * ring, y: 1020 + Math.sin(ang) * ring }; };
  const cardK = on(t, card - 0.1, 0.5);
  return (
    <AbsoluteFill>
      {/* the jar label spins into the rr monogram */}
      <div style={{ position: "absolute", left: 540, top: lerp(1000, t < card ? 1020 : lerp(1020, 640, ease(cardK)), morph), transform: `translate(-50%,-50%) rotateY(${morph * 360}deg) scale(${lerp(1, 1, morph)})`, opacity: 1 }}>
        {morph < 0.5
          ? <div style={{ width: 240, height: 180, background: C.cream, borderRadius: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}><div style={{ fontFamily: BN, fontWeight: 700, fontSize: 50, color: C.ink }}>নুসরাত</div><div style={{ fontFamily: BN, fontWeight: 500, fontSize: 28, color: C.ink2 }}>০১XXX-XXXXXX</div></div>
          : <div style={{ width: 230, height: 230, borderRadius: 115, border: `4px solid ${C.cream}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 120, color: C.cream, letterSpacing: -6, fontStyle: "italic" }}>rr</div>}
      </div>
      <Head t={t} a={S(25)} b={E(25) + 0.1} small="আমি" parts={[{ s: "Rapar Rubel।", c: "yellow" }]} parts2={[{ s: "আমার কাজও ঠিক এটাই।", c: "cream" }]} size={84} dark y={300} />
      {/* the six industries */}
      {t < card + 0.3 && WORK.map((w, i) => {
        const at = S(w.n) - 0.05, p = pos(i), active = i === cur && t < link;
        return (
          <div key={w.k} style={{ position: "absolute", left: p.x - 80, top: p.y - 80, width: 160, height: 160, borderRadius: 40, display: "flex", alignItems: "center", justifyContent: "center",
            background: active ? C.yellow : "rgba(255,248,231,0.08)", border: `3px solid ${active ? C.yellow : "rgba(255,248,231,0.4)"}`, opacity: 1 - on(t, card, 0.3), ...pop(t, at) }}>
            <OIcon k={w.k} s={96} c={active ? C.ink : C.cream} />
            {w.k === "aa" && <span style={{ position: "absolute", top: 46, fontFamily: BN, fontWeight: 700, fontSize: 34, color: active ? C.ink : C.cream }}>অ/A</span>}
          </div>
        );
      })}
      {/* one line per industry, its key word big */}
      {WORK.map((w, i) => <Head key={w.k} t={t} a={S(w.n)} b={E(w.n) + 0.05} parts={[{ s: w.w, c: "yellow" }]} small={(["যেখানে পণ্য থেমে থাকে না", "যা মানুষের নিজের ভাষায় কথা বলে", "যে গল্প মানুষ মনে রাখে", "যে সিদ্ধান্তে ক্রেতা ভরসা পায়", "যা ঝামেলা কমায়", "যা বোঝে বাংলা, বাংলিশ আর ইংরেজি"])[i]} size={118} dark y={300} />)}
      {/* they connect into one system */}
      {t > link - 0.1 && t < card + 0.3 && (
        <svg width={W} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - on(t, card, 0.3) }}>
          {WORK.map((_, i) => { const p = pos(i), q = pos((i + 1) % 6); const k = on(t, link + i * 0.18, 0.4); return <line key={i} x1={p.x} y1={p.y} x2={lerp(p.x, q.x, k)} y2={lerp(p.y, q.y, k)} stroke={C.yellow} strokeWidth={5} strokeLinecap="round" />; })}
          {WORK.map((_, i) => { const p = pos(i); const k = on(t, link + 1.2 + i * 0.1, 0.4); return <line key={`c${i}`} x1={540} y1={1020} x2={lerp(540, p.x, k)} y2={lerp(1020, p.y, k)} stroke={C.yellow} strokeWidth={3} strokeDasharray="10 10" opacity={0.7} />; })}
        </svg>
      )}
      <Head t={t} a={link} b={E(32) + 0.05} small="ইন্ডাস্ট্রি আলাদা" parts={[{ s: "ভাবনা", c: "cream" }, { s: "একটাই", c: "yellow" }]} size={110} dark y={300} />
      <Head t={t} a={S(33)} b={card - 0.1} small="আগে দরকারটা বুঝি" parts={[{ s: "তারপর", c: "cream" }, { s: "সিস্টেম বানাই", c: "box" }]} size={96} dark y={300} />
      {/* the end card */}
      {t > card - 0.1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 830, textAlign: "center", opacity: cardK }}>
          <div style={{ fontFamily: NUM, fontSize: 150, color: C.cream, letterSpacing: 8, lineHeight: 1, ...pop(t, card) }}>RAPAR RUBEL</div>
          <div style={{ fontFamily: NUM, fontSize: 54, color: C.yellow, letterSpacing: 6, marginTop: 14, ...pop(t, card + 0.25) }}>INDEPENDENT BUSINESS ARCHITECT</div>
          <div style={{ display: "inline-block", marginTop: 50, padding: "18px 40px", borderRadius: 50, background: C.yellow, color: C.ink, fontFamily: BN, fontWeight: 700, fontSize: 48, ...pop(t, card + 0.6) }}>rubelpublic.github.io</div>
          <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 42, color: C.cream, marginTop: 30, ...pop(t, card + 1.0) }}>পোর্টফোলিও · লিংক বায়োতে</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export { rnd, TOTAL, clamp };
