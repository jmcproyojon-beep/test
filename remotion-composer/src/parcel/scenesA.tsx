import React from "react";
import { AbsoluteFill } from "remotion";
import { B, E, S } from "./data";
import { Avatar, BN, Burst, C, Chip, Head, Jar, NUM, Padlock, Parcel, Phone, Satkora, bn, clamp, ease, easeIn, easeOut, lerp, on, pop, rnd, spr, W } from "./kit";

type P = { t: number };

// ================================================================ 1. hook: a box at the wrong door, then "500" (cues 1-2)
export const Hook: React.FC<P> = ({ t }) => {
  const drop = easeIn(on(t, 0.0, 0.45)), land = 0.45;
  const bounce = t > land ? Math.abs(Math.sin((t - land) * 9)) * 40 * Math.exp(-(t - land) * 5) : 0;
  const roll = easeOut(on(t, 0.9, 0.9));
  const n500 = S(2) + 0.6;
  const punch = 1 + 0.08 * Math.max(0, 1 - Math.abs(t - n500) * 4);
  return (
    <AbsoluteFill style={{ transform: `scale(${punch})` }}>
      <Head t={t} a={0.05} b={B(3)} parts={[{ s: "ভুল ঠিকানা", c: "box" }]} size={104} y={300} />
      <Head t={t} a={n500 - 0.15} b={B(3)} parts={[{ s: "→", c: "ink" }, { s: "500", c: "num" }, { s: "বয়াম", c: "red" }]} size={100} y={500} />
      {/* the wrong door */}
      <div style={{ position: "absolute", left: 140, top: 700, width: 380, height: 640, background: "#7B4B2A", borderRadius: "16px 16px 0 0", border: `10px solid ${C.ink}`, ...pop(t, 0.05, true) }}>
        <div style={{ position: "absolute", left: 40, top: 40, right: 40, height: 200, border: `6px solid #5B351C`, borderRadius: 8 }} />
        <div style={{ position: "absolute", left: 40, top: 290, right: 40, height: 260, border: `6px solid #5B351C`, borderRadius: 8 }} />
        <div style={{ position: "absolute", right: 30, top: 300, width: 26, height: 26, borderRadius: 13, background: C.yellow }} />
        <div style={{ position: "absolute", left: 90, top: -80, padding: "6px 20px", background: C.cream, border: `4px solid ${C.ink}`, borderRadius: 10, fontFamily: BN, fontWeight: 700, fontSize: 34 }}>বাসা ৭/বি</div>
        <svg width={120} height={120} style={{ position: "absolute", right: -60, top: -70, ...pop(t, 0.6) }}><circle cx={60} cy={60} r={54} fill={C.red} /><path d="M38 38 L82 82 M82 38 L38 82" stroke="#fff" strokeWidth={12} strokeLinecap="round" /></svg>
      </div>
      {/* the parcel drops and bounces, the jar rolls out */}
      <div style={{ position: "absolute", left: 420, top: lerp(-400, 1060, drop) - bounce }}><Parcel s={1.1} lid={on(t, 0.75, 0.3)} label="দ্রুত কুরিয়ার" /></div>
      {t > 0.85 && <div style={{ position: "absolute", left: lerp(560, 680, roll), top: lerp(1040, 1040, roll), transform: `rotate(${roll * 25}deg)`, opacity: on(t, 0.85, 0.15) }}><Jar s={0.6} /></div>}
      <Burst t={t} a={n500} x={540} y={540} r={360} n={18} />
    </AbsoluteFill>
  );
};

// ================================================================ 2. the open loop: a blurred label, padlocked (cue 3)
export const Lock: React.FC<P> = ({ t }) => {
  const a = B(3);
  const sweep = ((t - a) * 0.6) % 1;
  return (
    <AbsoluteFill>
      <Head t={t} a={S(3)} b={B(4)} small="বয়ামের গায়ে লেখা ছোট্ট একটা জিনিস" parts={[{ s: "শেষে", c: "cream" }, { s: "বলছি…", c: "yellow" }]} size={110} dark y={300} />
      <div style={{ position: "absolute", left: 330, top: 640, width: 420, height: 560, transform: `scale(${lerp(1.3, 1.42, on(t, a, 5))})`, transformOrigin: "50% 45%", ...pop(t, a + 0.1, true) }}>
        <div style={{ position: "relative", width: 420, height: 560 }}>
          <Jar s={1.4} label="blur" />
          <div style={{ position: "absolute", left: 98, top: 266, transformOrigin: "50% 0", transform: `rotate(${Math.sin((t - a) * 2.2) * 8}deg)` }}><Padlock s={1.4} x={0} y={0} /></div>
          {/* a spotlight sweeping across the label */}
          <div style={{ position: "absolute", left: 60, top: 240, width: 300, height: 200, overflow: "hidden", borderRadius: 12, mixBlendMode: "screen" }}>
            <div style={{ position: "absolute", left: lerp(-200, 360, sweep), top: -40, width: 90, height: 300, transform: "rotate(18deg)", background: "linear-gradient(90deg, rgba(255,241,194,0), rgba(255,241,194,0.7), rgba(255,241,194,0))" }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 3. Moulvibazar: Nusrat, her mother's recipe, 3,000 taka (cues 4-5)
export const Moulvi: React.FC<P> = ({ t }) => {
  const a = B(4);
  const taka = Math.round(lerp(0, 3000, easeOut(on(t, S(5) + 0.6, 1.2))));
  return (
    <AbsoluteFill>
      {/* tea-garden hills */}
      <svg width={W} height={760} style={{ position: "absolute", left: 0, top: 560, transform: `translateY(${lerp(80, 0, ease(on(t, a, 2)))}px)` }}>
        <path d="M0 300 Q200 120 420 260 T860 220 T1080 260 V760 H0 Z" fill="#4E9A52" />
        <path d="M0 420 Q260 280 520 400 T1080 360 V760 H0 Z" fill={C.green} />
        {Array.from({ length: 9 }).map((_, r) => <path key={r} d={`M-40 ${450 + r * 34} Q300 ${410 + r * 34} 560 ${450 + r * 34} T1120 ${430 + r * 34}`} stroke="#1F6A24" strokeWidth={9} fill="none" strokeDasharray="22 14" opacity={0.7} />)}
      </svg>
      <Head t={t} a={S(4)} b={E(4) + 0.1} small="মায়ের রেসিপিতে সাতকরার আচার" parts={[{ s: "মৌলভীবাজারের", c: "cream" }, { s: "নুসরাত", c: "yellow" }]} size={100} dark y={300} />
      <Head t={t} a={S(5)} b={B(6)} small="পুঁজি মাত্র" parts={[{ s: "৳", c: "cream" }, { s: taka.toLocaleString("en-IN"), c: "num" }]} size={120} dark y={300} />
      {/* Nusrat and her mother as tokens, the recipe card, satkora */}
      <div style={{ position: "absolute", left: 120, top: 640, ...pop(t, S(4) + 0.3) }}><Avatar s={1.5} cloth={C.green} scarf="#7BC47F" /></div>
      <div style={{ position: "absolute", left: 120, top: 860, ...pop(t, S(4) + 0.4) }}><Chip>নুসরাত</Chip></div>
      <div style={{ position: "absolute", left: 760, top: 650, ...pop(t, S(4) + 1.4) }}><Avatar s={1.2} cloth="#fff" scarf={C.red} skin="#B97C55" /></div>
      <div style={{ position: "absolute", left: 790, top: 830, ...pop(t, S(4) + 1.5) }}><Chip style={{ fontSize: 32 }}>মা</Chip></div>
      <div style={{ position: "absolute", left: 340, top: 690, width: 400, padding: 26, borderRadius: 16, background: C.cream, border: `4px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}`, transform: `rotate(-3deg)`, ...pop(t, S(4) + 1.1) }}>
        <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 40, color: C.red }}>মায়ের রেসিপি</div>
        {["সাতকরা", "সরিষার তেল", "মরিচ, লবণ", "রোদে তিন দিন"].map((x, i) => <div key={x} style={{ fontFamily: BN, fontWeight: 500, fontSize: 32, color: C.ink, opacity: on(t, S(4) + 1.5 + i * 0.25, 0.2) }}>• {x}</div>)}
      </div>
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 250 + i * 220, top: 1150 + (i % 2) * 40, ...pop(t, S(4) + 2.2 + i * 0.2) }}><Satkora s={1.1} cut={i === 1} /></div>)}
      {t > S(5) && <div style={{ position: "absolute", left: 380, top: 1100, ...pop(t, S(5) + 0.2) }}><Jar s={0.75} /></div>}
    </AbsoluteFill>
  );
};

// ================================================================ 4. courier: the labels swap (cues 6-7)
export const Courier: React.FC<P> = ({ t }) => {
  const swapA = S(7) + 0.5, slow = 1.2;
  // slow motion, then fast: the labels fly up, cross, and land on the wrong boxes
  const k = t < swapA ? 0 : t < swapA + slow ? 0.6 * ((t - swapA) / slow) : 0.6 + 0.4 * easeOut((t - swapA - slow) / 0.25);
  const arc = Math.sin(Math.PI * clamp(k)) * 260;
  const L = { x: lerp(170, 650, k), y: 1130 - arc }, R = { x: lerp(650, 170, k), y: 1130 - arc * 0.8 };
  return (
    <AbsoluteFill>
      <Head t={t} a={S(6)} b={E(6) + 0.1} small="ঢাকায় ভাইয়ের জন্য" parts={[{ s: "এক বয়াম", c: "ink" }, { s: "পাঠাল", c: "green" }]} size={104} y={300} />
      <Head t={t} a={S(7)} b={B(8)} small="কিন্তু কুরিয়ারে…" parts={[{ s: "লেবেল বদল!", c: "box" }]} size={110} y={300} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 600, display: "flex", justifyContent: "center", ...pop(t, S(6) + 0.1) }}>
        <Chip bg={C.red} color="#fff">🛵 দ্রুত কুরিয়ার</Chip>
      </div>
      <div style={{ position: "absolute", left: 90, top: 1000, ...pop(t, S(6) + 0.3) }}><Parcel s={1} /></div>
      <div style={{ position: "absolute", left: 570, top: 1000, ...pop(t, S(6) + 0.6) }}><Parcel s={1} /></div>
      {/* the two labels */}
      {[{ p: L, txt: "মিরপুর", sub: "ভাইয়ের জন্য · আচার", c: C.green }, { p: R, txt: "ধানমন্ডি", sub: "জামাল'স কিচেন", c: C.red }].map((l, i) => (
        <div key={i} style={{ position: "absolute", left: l.p.x, top: l.p.y, width: 260, padding: "10px 16px", background: "#fff", border: `3px solid ${C.ink}`, borderRadius: 10,
          transform: `rotate(${Math.sin(k * Math.PI) * (i ? -20 : 20)}deg)`, boxShadow: "0 6px 14px rgba(0,0,0,0.2)", ...pop(t, S(6) + 0.5 + i * 0.3) }}>
          <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 36, color: l.c }}>{l.txt}</div>
          <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 24, color: C.ink2 }}>{l.sub}</div>
        </div>
      ))}
      {/* the jar is in the left box */}
      <div style={{ position: "absolute", left: 210, top: 870, opacity: on(t, S(6) + 0.8, 0.3) * (1 - on(t, S(7), 0.3)) }}><Jar s={0.5} /></div>
      {t > swapA + slow + 0.2 && <div style={{ position: "absolute", left: 380, top: 1380, ...pop(t, swapA + slow + 0.2) }}><Chip bg={C.yellow}>উপস!</Chip></div>}
    </AbsoluteFill>
  );
};

// ================================================================ 5. the route bends to Dhanmondi, Jamal's Kitchen (cues 8-9)
export const Route: React.FC<P> = ({ t }) => {
  const a = B(8);
  const draw = ease(on(t, S(8) + 0.2, 1.6));
  // a schematic map: Mirpur up top, Dhanmondi lower; the route starts for Mirpur and bends away
  const path = "M540 1450 C540 1300 560 1200 600 1100 C640 1000 640 900 560 820 L520 780 C470 840 380 900 330 1000";
  const ok = S(8) + 1.4;
  const zoom = lerp(1, 1.0, 0);
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
      <Head t={t} a={S(8)} b={E(8) + 0.1} small="পার্সেল পৌঁছাল" parts={[{ s: "ধানমন্ডির", c: "red" }, { s: "রেস্টুরেন্টে", c: "ink" }]} size={100} y={300} />
      <Head t={t} a={S(9)} b={B(10)} small="মালিক জামাল চাচা ভাবলেন" parts={[{ s: "কেউ", c: "ink" }, { s: "স্যাম্পল", c: "box" }, { s: "পাঠিয়েছে?", c: "ink" }]} size={96} y={300} />
      {t < S(9) + 0.3 && (
        <svg width={W} height={1920} style={{ position: "absolute", inset: 0, opacity: 1 - on(t, S(9), 0.3) }}>
          {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M0 ${640 + i * 110} L1080 ${600 + i * 120}`} stroke="#C3CCD8" strokeWidth={i % 3 ? 8 : 18} />)}
          {Array.from({ length: 7 }).map((_, i) => <path key={`v${i}`} d={`M${80 + i * 160} 600 L${40 + i * 170} 1600`} stroke="#C3CCD8" strokeWidth={i % 3 ? 8 : 18} />)}
          <path d="M760 620 C820 900 700 1200 820 1600" stroke="#9DB4CC" strokeWidth={40} fill="none" opacity={0.6} />
          <path d={path} stroke={C.red} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray="2000" strokeDashoffset={2000 * (1 - draw)} />
          <g transform="translate(560 740)" opacity={on(t, S(8), 0.3)}><circle r={22} fill={C.green} /><text y={-40} textAnchor="middle" fontFamily={BN} fontWeight={700} fontSize={40} fill={C.ink}>মিরপুর</text></g>
          <g transform="translate(330 1000)" opacity={on(t, S(8) + 0.3, 0.3)}><circle r={22} fill={C.red} /><text y={70} textAnchor="middle" fontFamily={BN} fontWeight={700} fontSize={40} fill={C.ink}>ধানমন্ডি</text></g>
          {t > ok && <g transform="translate(640 700)" opacity={on(t, ok, 0.2)}><circle r={34} fill={C.red} /><path d="M-14 -14 L14 14 M14 -14 L-14 14" stroke="#fff" strokeWidth={8} strokeLinecap="round" /></g>}
          {t > ok + 0.3 && <g transform="translate(240 950)" opacity={on(t, ok + 0.3, 0.2)}><circle r={34} fill={C.green} /><path d="M-14 0 L-4 12 L16 -12" stroke="#fff" strokeWidth={8} strokeLinecap="round" fill="none" /></g>}
          {/* the ping */}
          {t > S(8) + 1.8 && <circle cx={330} cy={1000} r={22 + ((t - S(8) - 1.8) % 1) * 80} fill="none" stroke={C.red} strokeWidth={5} opacity={1 - ((t - S(8) - 1.8) % 1)} />}
        </svg>
      )}
      {/* Jamal's Kitchen: the box opens, the jar comes out */}
      {t > S(9) - 0.2 && (
        <AbsoluteFill style={{ opacity: on(t, S(9) - 0.2, 0.3) }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 620, display: "flex", justifyContent: "center", ...pop(t, S(9)) }}>
            <div style={{ padding: "14px 40px", background: C.red, color: C.cream, fontFamily: BN, fontWeight: 700, fontSize: 52, borderRadius: 14, border: `5px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}` }}>জামাল'স কিচেন</div>
          </div>
          <div style={{ position: "absolute", left: 90, top: 820, ...pop(t, S(9) + 0.3) }}><Avatar s={2} cloth="#E9DCC0" hair="#9A948A" glasses mustache skin="#B57A52" /></div>
          <div style={{ position: "absolute", left: 120, top: 1110, ...pop(t, S(9) + 0.5) }}><Chip>জামাল চাচা</Chip></div>
          <div style={{ position: "absolute", left: 560, top: 980 }}><Parcel s={1} lid={on(t, S(9) + 0.8, 0.4)} /></div>
          {t > S(9) + 1.1 && <div style={{ position: "absolute", left: 650, top: lerp(1000, 760, easeOut(on(t, S(9) + 1.1, 0.6))) }}><Jar s={0.6} /></div>}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ 6. the taste: one spoon, a full stop, then another (cues 10-11)
export const Taste: React.FC<P> = ({ t }) => {
  const a = B(10);
  const freeze = S(10) + 1.3;                     // after "এক চামচ মুখে দিলেন" the picture and the sound stop
  const frozen = t > freeze && t < S(11);
  const spoon = (st: number) => { const k = on(t, st, 0.7); return Math.sin(Math.PI * k); };
  const s1 = spoon(S(10) + 0.1), s2 = spoon(S(11) + 0.3);
  const lift = Math.max(s1 * (t < freeze ? 1 : 0), s2);
  return (
    <AbsoluteFill style={{ filter: frozen ? "saturate(0.15) contrast(1.05)" : undefined }}>
      <Head t={t} a={S(10)} b={freeze + 0.2} small="এক চামচ মুখে দিলেন" parts={[{ s: "…", c: "ink" }]} size={160} y={300} />
      <Head t={t} a={freeze + 0.3} b={S(11) - 0.05} parts={[{ s: "থেমে গেলেন।", c: "ink" }]} size={110} y={330} />
      <Head t={t} a={S(11)} b={B(12)} small="তারপর" parts={[{ s: "আরেক চামচ!", c: "box" }]} size={110} y={300} />
      <div style={{ position: "absolute", left: 260, top: 640, width: 560, height: 560, ...pop(t, a + 0.1, true) }}>
        <div style={{ position: "relative", width: 560, height: 560 }}>
          {/* a plate and Jamal's face as a big token */}
          <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${frozen ? 1.08 : 1})`, transformOrigin: "50% 50%" }}><Avatar s={4} cloth="#E9DCC0" hair="#9A948A" glasses mustache skin="#B57A52" /></div>
          {/* big eyes while frozen */}
          {frozen && <svg width={560} height={560} style={{ position: "absolute", inset: 0 }}><circle cx={240} cy={256} r={26} fill="#fff" stroke={C.ink} strokeWidth={5} /><circle cx={320} cy={256} r={26} fill="#fff" stroke={C.ink} strokeWidth={5} /><circle cx={240} cy={256} r={10} fill={C.ink} /><circle cx={320} cy={256} r={10} fill={C.ink} /></svg>}
          {/* the spoon */}
          <svg width={300} height={300} style={{ position: "absolute", left: 300, top: lerp(470, 300, lift), transform: `rotate(${lerp(10, -35, lift)}deg)` }} viewBox="0 0 300 300">
            <path d="M40 260 L200 100" stroke="#B8BCC4" strokeWidth={18} strokeLinecap="round" />
            <ellipse cx={226} cy={74} rx={46} ry={30} transform="rotate(-45 226 74)" fill="#D3D7DD" />
            <ellipse cx={226} cy={74} rx={30} ry={18} transform="rotate(-45 226 74)" fill="#E7A93A" />
          </svg>
        </div>
      </div>
      <div style={{ position: "absolute", left: 80, top: 1150, ...pop(t, a + 0.3) }}><Jar s={0.7} /></div>
      <Burst t={t} a={S(11) + 0.6} x={540} y={850} r={420} n={20} />
      <Burst t={t} a={S(11) + 0.85} x={300} y={760} r={220} n={12} />
      <Burst t={t} a={S(11) + 1.0} x={800} y={780} r={240} n={12} />
    </AbsoluteFill>
  );
};

// ================================================================ 7. 11 pm: an unknown number, a racing heart (cues 12-13), dark
export const Night: React.FC<P> = ({ t }) => {
  const a = B(12);
  const ring = t > S(12) + 0.6;
  const shake = ring ? Math.sin(t * 70) * 6 * (0.5 + 0.5 * Math.abs(Math.sin(t * 3))) : 0;
  const ecgX = ((t - a) * 420) % 1100;
  return (
    <AbsoluteFill style={{ transform: `translate(${shake * 0.4}px, ${shake * 0.3}px)` }}>
      <Head t={t} a={S(12)} b={E(12) + 0.1} parts={[{ s: "রাত", c: "cream" }, { s: "১১:০০", c: "yellow" }]} small="অচেনা নম্বর" size={120} dark y={300} />
      <Head t={t} a={S(13)} b={B(14)} small="বুক ধড়ফড় —" parts={[{ s: "নিশ্চয়ই", c: "cream" }, { s: "অভিযোগ!", c: "red" }]} size={110} dark y={300} />
      <div style={{ position: "absolute", left: 390, top: 640, transform: `translateX(${shake}px)`, ...pop(t, a + 0.2, true) }}>
        <Phone glow={ring ? 0.6 + 0.4 * Math.abs(Math.sin(t * 8)) : 0}>
          <div style={{ position: "absolute", inset: 0, background: ring ? "linear-gradient(180deg, #2B3A5C, #0E1424)" : "#000", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 110, gap: 14 }}>
            {ring && <>
              <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 26, color: "#AFC0E0" }}>ইনকামিং কল</div>
              <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 34, color: "#fff" }}>অচেনা নম্বর</div>
              <div style={{ fontFamily: BN, fontWeight: 500, fontSize: 26, color: "#C9D3EA" }}>০১XXX-XXXXXX</div>
              <div style={{ marginTop: 230, display: "flex", gap: 70 }}>
                <div style={{ width: 70, height: 70, borderRadius: 35, background: C.red }} /><div style={{ width: 70, height: 70, borderRadius: 35, background: "#2EB35A", transform: `scale(${1 + 0.1 * Math.abs(Math.sin(t * 6))})` }} />
              </div>
            </>}
          </div>
        </Phone>
      </div>
      {/* the clock */}
      <div style={{ position: "absolute", left: 90, top: 700, ...pop(t, a + 0.1) }}>
        <svg width={220} height={220} viewBox="0 0 100 100"><circle cx={50} cy={50} r={44} fill={C.cream} stroke={C.ink} strokeWidth={5} /><path d="M50 50 V20 M50 50 L32 42" stroke={C.ink} strokeWidth={5} strokeLinecap="round" /></svg>
      </div>
      {/* the thought bubble: an angry customer */}
      {t > S(13) - 0.1 && (
        <div style={{ position: "absolute", left: 60, top: 1000, ...pop(t, S(13)) }}>
          <svg width={330} height={260} viewBox="0 0 330 260"><ellipse cx={170} cy={110} rx={150} ry={100} fill={C.cream} stroke={C.ink} strokeWidth={5} /><circle cx={300} cy={220} r={16} fill={C.cream} stroke={C.ink} strokeWidth={4} /><circle cx={320} cy={250} r={8} fill={C.cream} stroke={C.ink} strokeWidth={3} /></svg>
          <div style={{ position: "absolute", left: 80, top: 30, transform: `rotate(${Math.sin(t * 12) * 6}deg)` }}><Avatar s={1.3} cloth={C.red} /></div>
          <svg width={80} height={60} style={{ position: "absolute", left: 120, top: 70 }}><path d="M8 8 L34 22 M72 8 L46 22" stroke={C.ink} strokeWidth={6} strokeLinecap="round" /></svg>
        </div>
      )}
      {/* a heartbeat line */}
      <svg width={W} height={160} style={{ position: "absolute", left: 0, top: 1240, opacity: on(t, S(12) + 0.6, 0.4) }}>
        <path d={Array.from({ length: 24 }).map((_, i) => { const x = i * 50; const beat = i % 6 === 3; return `${i ? "L" : "M"}${x} ${beat ? 20 : i % 6 === 4 ? 140 : 80}`; }).join(" ")} stroke={C.red} strokeWidth={6} fill="none" strokeLinejoin="round"
          strokeDasharray="1300" strokeDashoffset={1300 - ecgX * 1.2} />
      </svg>
    </AbsoluteFill>
  );
};

export { rnd, bn, NUM };
