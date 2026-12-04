import React from "react";
import { AbsoluteFill } from "remotion";
import { B, Le, Ls, Wf, Wk } from "./data";
import { BN, C, Chip, FileTile, HEAD, Head, Icon, MONO, NameCursor, Person, Stamp, W, Win, backOut, bnNum, clamp, ease, easeIn, easeOut, lerp, on, pop } from "./kit";

type S = { t: number };

// ================================================================ A. the shop whose signboard changes (lines 0-2)
const Signboard: React.FC<{ t: number; flipAt: number; a: string; b: string; w?: number; colA?: string; colB?: string }> = ({ t, flipAt, a, b, w = 760, colA = C.red, colB = C.bdGreen }) => {
  const k = ease(on(t, flipAt, 0.7));
  const ang = k * 180, front = ang < 90;
  return (
    <div style={{ width: w, height: 150, perspective: 1400 }}>
      <div style={{ width: w, height: 150, transform: `rotateX(${ang}deg)`, transformStyle: "preserve-3d", position: "relative" }}>
        {[0, 1].map((side) => (
          <div key={side} style={{ position: "absolute", inset: 0, borderRadius: 14, backfaceVisibility: "hidden", transform: side ? "rotateX(180deg)" : undefined,
            background: side ? colB : colA, border: "8px solid #F6E7B5", boxShadow: "0 14px 30px rgba(0,0,0,0.25), inset 0 0 0 4px rgba(0,0,0,0.12)", display: "flex", alignItems: "center", justifyContent: "center",
            opacity: (side ? !front : front) ? 1 : 0 }}>
            <span style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 84, color: "#FFE16A", textShadow: "4px 4px 0 rgba(0,0,0,0.35)", letterSpacing: 2 }}>{side ? b : a}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Shop: React.FC<S> = ({ t }) => {
  const a = 0, b = B(3);
  const flip = Wf(2, "সাইন");
  const sold = Wf(0, "কিনে");
  const swing = Math.sin((t - sold) * 5) * 14 * Math.exp(-(t - sold) * 1.3);
  const zoom = lerp(1.0, 1.06, ease(on(t, a, b - a)));
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(0)} b={Le(0) + 0.05} small="ধরুন, আপনার" big={[{ s: "প্রিয় দোকানটা", c: "blue" }]} big2={[{ s: "অন্য কেউ কিনে নিল" }]} size={96} />
      <Head t={t} a={Ls(1)} b={Le(1) + 0.2} small="জিনিসপত্র, কর্মচারী" big={[{ s: "সব", c: "ink" }, { s: "আগের মতোই", c: "blue" }]} size={100} />
      <Head t={t} a={Ls(2)} b={b} small="বদলায় শুধু" big={[{ s: "সাইনবোর্ডের", c: "sel" }]} big2={[{ s: "নামটা", c: "blue" }]} size={100} />
      <div style={{ position: "absolute", left: 110, top: 700, width: 860, height: 800, transform: `scale(${zoom})`, transformOrigin: "50% 40%", ...pop(t, 0.2, 0.6) }}>
        {/* awning */}
        <svg width={860} height={110} style={{ position: "absolute", left: 0, top: 170 }}>
          {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M${i * 86} 0 h86 v70 q-43 40 -86 0 Z`} fill={i % 2 ? "#fff" : C.bdGreen} />)}
        </svg>
        {/* shop body */}
        <div style={{ position: "absolute", left: 30, top: 270, width: 800, height: 520, background: "#F2D7A8", borderRadius: "0 0 18px 18px", boxShadow: "0 30px 60px rgba(30,40,80,0.18)" }}>
          {[0, 1, 2].map((r) => (
            <div key={r} style={{ position: "absolute", left: 40, right: 40, top: 40 + r * 120, height: 100 }}>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: "#9C6B3A", borderRadius: 4 }} />
              {Array.from({ length: 9 }).map((_, i) => {
                const col = ["#E5484D", "#FFC531", "#2B63FF", "#16A34A", "#FF6B35"][(i + r * 2) % 5];
                const jar = (i + r) % 3 === 0;
                return <div key={i} style={{ position: "absolute", left: 10 + i * 78, bottom: 12, width: 56, height: jar ? 70 : 82, borderRadius: jar ? "14px 14px 8px 8px" : 6, background: col, opacity: 0.9,
                  boxShadow: "inset 0 6px 0 rgba(255,255,255,0.35)" }} />;
              })}
            </div>
          ))}
          {/* counter */}
          <div style={{ position: "absolute", left: -20, right: -20, bottom: -10, height: 150, background: "#B9814A", borderRadius: 14, boxShadow: "inset 0 10px 0 rgba(255,255,255,0.18)" }} />
        </div>
        <Person x={330} y={430} s={1.2} shirt={C.blue} wave={on(t, Ls(1) + 0.3, 0.5) * (1 - on(t, Le(1), 0.4))} />
        <div style={{ position: "absolute", left: -20, right: -20, top: 660, height: 150, background: "#B9814A", borderRadius: 14, boxShadow: "inset 0 10px 0 rgba(255,255,255,0.18), 0 20px 40px rgba(0,0,0,0.15)" }} />
        {/* signboard on top, flips to the new owner's name */}
        <div style={{ position: "absolute", left: 50, top: 10 }}><Signboard t={t} flipAt={flip} a="রহিম স্টোর" b="করিম স্টোর" /></div>
        {/* "sold" tag swinging from the awning */}
        {t > sold && (
          <div style={{ position: "absolute", left: 580, top: 260, transformOrigin: "50% 0", transform: `rotate(${swing}deg) scale(${backOut(on(t, sold, 0.4))})` }}>
            <div style={{ width: 4, height: 60, background: "#555", margin: "0 auto" }} />
            <div style={{ padding: "12px 24px", background: "#fff", border: `4px solid ${C.red}`, borderRadius: 12, fontFamily: BN, fontWeight: 800, fontSize: 40, color: C.red, whiteSpace: "nowrap" }}>বিক্রি হয়েছে</div>
          </div>
        )}
        {/* "the same" ticks on the goods and the staff */}
        <div style={{ position: "absolute", left: 20, top: 330, ...pop(t, Wf(1, "জিনিস") + 0.2) }}><Chip color={C.green}><Icon k="check" s={36} c={C.green} /> জিনিসপত্র</Chip></div>
        <div style={{ position: "absolute", left: 560, top: 560, ...pop(t, Wf(1, "কর্মচারী") + 0.1) }}><Chip color={C.green}><Icon k="check" s={36} c={C.green} /> কর্মচারী</Chip></div>
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ B. Cursor and its users (lines 3-4), dark
const CODE: { s: string; c: string }[][] = [
  [{ s: "function ", c: "#FF7AB6" }, { s: "fixBug", c: "#7AA2FF" }, { s: "(task) {", c: "#C9D1E6" }],
  [{ s: "  const ", c: "#FF7AB6" }, { s: "plan ", c: "#C9D1E6" }, { s: "= ", c: "#8B96AE" }, { s: "agent", c: "#7AA2FF" }, { s: ".think(task)", c: "#C9D1E6" }],
  [{ s: "  // AI writes the patch", c: "#6B7794" }],
  [{ s: "  return ", c: "#FF7AB6" }, { s: "plan", c: "#C9D1E6" }, { s: ".apply()", c: "#7AA2FF" }],
  [{ s: "}", c: "#C9D1E6" }],
];
export const CodeLines: React.FC<{ t: number; a: number; cps?: number; fs?: number }> = ({ t, a, cps = 30, fs = 30 }) => {
  let budget = Math.max(0, (t - a) * cps);
  return (
    <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: fs, lineHeight: 1.75, whiteSpace: "pre" }}>
      {CODE.map((ln, i) => (
        <div key={i} style={{ display: "flex" }}>
          <span style={{ color: "#3B4560", width: fs * 1.6 }}>{i + 1}</span>
          {ln.map((p, j) => {
            const n = Math.max(0, Math.min(p.s.length, Math.floor(budget))); budget -= p.s.length;
            return <span key={j} style={{ color: p.c }}>{p.s.slice(0, n)}</span>;
          })}
        </div>
      ))}
    </div>
  );
};
const EXT: [string, string][] = [[".ts", "#2B63FF"], [".py", "#16A34A"], [".js", "#E8B400"], [".go", "#00A6C8"], [".rs", "#E0662F"], [".tsx", "#6E5BFF"]];
export const Users: React.FC<S> = ({ t }) => {
  const a = B(3), b = B(5);
  const lakh = Wf(3, "লাখো");
  const hang = Ls(4);
  const tiltIn = easeOut(on(t, a, 0.9));
  return (
    <AbsoluteFill>
      {/* raining code files */}
      {Array.from({ length: 14 }).map((_, i) => {
        const [ext, c] = EXT[i % EXT.length];
        const k = t - a;
        const x = (i * 263) % 980 - 20, y = ((k * (230 + (i % 4) * 50) + i * 317) % 2300) - 260;
        return <FileTile key={i} x={x} y={y} ext={ext} color={c} s={0.7 + (i % 3) * 0.15} rot={Math.sin(t + i) * 14} o={0.8 * on(t, a, 0.6) * clamp((y - 520) / 260)} />;
      })}
      <Head t={t} a={Ls(3)} b={Le(3)} small="কোড লেখার জনপ্রিয় AI টুল" big={[{ s: "Cursor", c: "sel" }]} dark size={120} />
      <Head t={t} a={hang} b={b} small="এখন ঠিক" big={[{ s: "সেটাই", c: "white" }, { s: "হলো", c: "blue" }]} dark size={112} />
      {/* the editor, tilted in 3D */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, perspective: 1800 }}>
        <div style={{ position: "absolute", left: 90, top: 720, width: 900, transform: `rotateX(${lerp(28, 12, tiltIn)}deg) rotateY(${lerp(-22, -8, tiltIn) + Math.sin(t * 0.6) * 2}deg) translateY(${(1 - tiltIn) * 200}px)`, opacity: tiltIn }}>
          <Win x={0} y={0} w={900} h={520} title="agent.ts" dark>
            <div style={{ position: "absolute", left: 30, top: 30 }}><CodeLines t={t} a={a + 0.6} /></div>
          </Win>
          {/* the old painted signboard is hung over the app: the same story */}
          {t > hang - 0.2 && (
            <div style={{ position: "absolute", left: 150, top: -150 - (1 - easeOut(on(t, hang, 0.6))) * 500, transform: `rotate(${Math.sin((t - hang) * 4) * 4 * Math.exp(-(t - hang))}deg)` }}>
              <Signboard t={t} flipAt={999} a="Cursor" b="" w={600} colA="#1E2A4A" />
            </div>
          )}
        </div>
      </div>
      <NameCursor x={lerp(820, 560, ease(on(t, a + 1.0, 1.4)))} y={lerp(1500, 980, ease(on(t, a + 1.0, 1.4)))} label="Cursor" press={on(t, a + 2.5, 0.35) * (1 - on(t, a + 2.85, 0.1))} />
      {/* "lakhs of users": an avatar crowd */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1330, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...pop(t, lakh) }}>
        <div style={{ display: "flex" }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ width: 74, height: 74, borderRadius: 37, marginLeft: i ? -18 : 0, border: "4px solid #0B1124", background: ["#2B63FF", "#FF6B35", "#16A34A", "#FFC531", "#6E5BFF"][i % 5],
              display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${backOut(on(t, lakh + i * 0.06, 0.35))})` }}><Icon k="user" s={42} c="#fff" /></div>
          ))}
        </div>
        <div style={{ fontFamily: BN, fontWeight: 800, fontSize: 52, color: "#fff" }}>লাখো ব্যবহারকারী</div>
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ C. the rename (lines 5-6)
export const Rename: React.FC<S> = ({ t }) => {
  const a = B(5), b = B(7);
  const stamp = Wf(5, "ঘোষণা");
  const name = Wf(6, "Grok");
  const calOut = on(t, Ls(6) - 0.1, 0.5);
  // the old name's letters fall off one by one, then the new board drops in
  const drop0 = Ls(6) + 0.4;
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(5)} b={Le(5) + 0.15} small="অফিসিয়াল ঘোষণা" big={[{ s: "৩০ নভেম্বর", c: "blue" }]} size={120} />
      <Head t={t} a={Ls(6)} b={name - 0.05} small="Cursor এর নাম" big={[{ s: "এখন", c: "ink" }, { s: "থেকে...", c: "blue" }]} size={110} />
      <Head t={t} a={name} b={b} small="নতুন নাম" big={[{ s: "Grok Build", c: "blue" }]} size={140} />
      {/* calendar page */}
      <div style={{ position: "absolute", left: 290, top: 760 - calOut * 140, width: 500, opacity: 1 - calOut, ...(t < a + 0.6 ? pop(t, a + 0.1, 0.5) : {}) }}>
        <div style={{ borderRadius: 34, overflow: "hidden", background: "#fff", boxShadow: "0 30px 70px rgba(30,50,110,0.18)" }}>
          <div style={{ height: 120, background: `linear-gradient(180deg, ${C.blue2}, ${C.blue})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: BN, fontWeight: 800, fontSize: 52, color: "#fff" }}>নভেম্বর ২০২৬</div>
          <div style={{ height: 380, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 260, color: C.ink }}>৩০</div>
        </div>
        <Stamp t={t} a={stamp} text="OFFICIAL" x={360} y={400} size={70} />
      </div>
      {/* the signboard swap on the app */}
      {t > Ls(6) - 0.3 && (
        <div style={{ position: "absolute", left: 140, top: 820, width: 800, opacity: on(t, Ls(6) - 0.3, 0.4) }}>
          <Win x={0} y={200} w={800} h={420} title="Grok Build" style={{}}>
            <div style={{ position: "absolute", left: 30, top: 30 }}><div style={{ filter: "invert(0)" }}>
              {[0.9, 0.6, 0.75, 0.4].map((wd, i) => <div key={i} style={{ height: 22, width: 700 * wd, borderRadius: 11, background: i === 2 ? C.blueL : "#EEF1F8", marginBottom: 30 }} />)}
            </div></div>
          </Win>
          {/* old board: letters fall */}
          <div style={{ position: "absolute", left: 100, top: 0, width: 600, height: 150, borderRadius: 14, background: "#1E2A4A", border: "8px solid #F6E7B5", display: "flex", alignItems: "center", justifyContent: "center",
            opacity: 1 - on(t, name - 0.25, 0.25), transform: `rotate(${on(t, name - 0.6, 0.4) * -8}deg)` }}>
            {"Cursor".split("").map((ch, i) => {
              const k = clamp((t - drop0 - i * 0.14) / 0.9);
              return <span key={i} style={{ display: "inline-block", fontFamily: HEAD, fontWeight: 800, fontSize: 84, color: "#FFE16A", transform: `translateY(${easeIn(k) * 700}px) rotate(${k * (i % 2 ? 80 : -70)}deg)`, opacity: 1 - on(t, drop0 + i * 0.14 + 0.6, 0.3) }}>{ch}</span>;
            })}
          </div>
          {/* new board swings down on two chains */}
          {t > name - 0.35 && (
            <div style={{ position: "absolute", left: 60, top: -40 - (1 - easeOut(on(t, name - 0.35, 0.5))) * 600, width: 680, transformOrigin: "50% -200px", transform: `rotate(${Math.sin((t - name) * 4.5) * 5 * Math.exp(-(t - name) * 1.2)}deg)` }}>
              <svg width={680} height={60} style={{ display: "block" }}><path d="M120 0 V60 M560 0 V60" stroke="#8A93AD" strokeWidth={6} strokeDasharray="10 6" /></svg>
              <div style={{ height: 170, borderRadius: 16, background: C.ink, border: `8px solid ${C.orange}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 20px 40px rgba(0,0,0,0.3)" }}>
                <span style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 96, color: "#fff" }}>Grok <span style={{ color: C.orange }}>Build</span></span>
              </div>
            </div>
          )}
        </div>
      )}
      {/* the cursor's name tag is renamed too */}
      <NameCursor x={lerp(700, 640, ease(on(t, a, 2)))} y={lerp(1480, 1430, ease(on(t, a, 2)))} label={t < name ? "Cursor" : "Grok Build"} color={t < name ? C.blue : C.ink}
        press={on(t, name, 0.3) * (1 - on(t, name + 0.3, 0.1))} scale={1 + 0.15 * Math.max(0, 1 - Math.abs(t - name) * 3)} />
    </AbsoluteFill>
  );
};

// ================================================================ D. the deal (lines 7-11), dark
const Rocket: React.FC<{ s?: number; flame: number }> = ({ s = 1, flame }) => (
  <svg width={220 * s} height={420 * s} viewBox="0 0 220 420">
    <path d={`M80 330 Q110 ${400 + flame * 60} 140 330 Z`} fill={C.orange} opacity={0.9} />
    <path d={`M92 330 Q110 ${380 + flame * 40} 128 330 Z`} fill={C.yellow} />
    <path d="M110 10 C170 70 180 190 160 320 H60 C40 190 50 70 110 10 Z" fill="#F4F6FB" stroke="#C9D3EA" strokeWidth={4} />
    <circle cx={110} cy={150} r={28} fill={C.blue} stroke="#fff" strokeWidth={8} />
    <path d="M60 240 L18 320 L60 310 Z M160 240 L202 320 L160 310 Z" fill={C.blue} />
    <path d="M110 10 C140 40 156 80 162 110 H58 C64 80 80 40 110 10 Z" fill={C.ink} opacity={0.85} />
  </svg>
);
export const Deal: React.FC<S> = ({ t }) => {
  const a = B(7), b = B(12);
  const rk = on(t, Ls(8), 1.6);
  const priceA = Ls(9), takaA = Ls(10), buy = Wf(10, "কিনে"), tl = Ls(11), gone = Wf(11, "এবার");
  const rewind = t < Ls(8);
  const usd = Math.round(lerp(0, 60, easeOut(on(t, priceA + 0.2, 1.2))));
  const taka = Math.round(lerp(0, 730000, easeOut(on(t, Wf(10, "৭"), 1.6))));
  const fmtBn = (n: number) => bnNum(n.toLocaleString("en-IN"));
  const tlx = (m: number) => 140 + m * 266; // Aug=0 ... Nov=3
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(7)} b={Le(7) + 0.1} small="রিওয়াইন্ড" big={[{ s: "ঘটনার শুরু", c: "white" }]} big2={[{ s: "আরও আগে", c: "blue" }]} dark size={110} />
      <Head t={t} a={Ls(8)} b={Le(8) + 0.2} small="গত আগস্টে ইলন মাস্কের" big={[{ s: "SpaceX", c: "blue" }]} dark size={130} />
      <Head t={t} a={priceA} b={Le(9) + 0.1} small="প্রায়" big={[{ s: "৬০ বিলিয়ন", c: "blue" }, { s: "ডলারে", c: "white" }]} dark size={104} />
      <Head t={t} a={takaA} b={Le(10) + 0.1} small="মানে প্রায়" big={[{ s: "৭ লাখ ৩০ হাজার", c: "blue" }]} big2={[{ s: "কোটি টাকা", c: "white" }]} dark size={96} />
      <Head t={t} a={tl} b={b} small="কেনার পর" big={[{ s: "তিন মাস", c: "blue" }, { s: "টিকে ছিল", c: "white" }]} big2={[{ s: "নামটা", c: "sel" }]} dark size={96} />
      {/* rewind scanlines + reverse arrows */}
      {rewind && (
        <AbsoluteFill style={{ opacity: on(t, Ls(7), 0.3) * (1 - on(t, Le(7), 0.3)) }}>
          {Array.from({ length: 12 }).map((_, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: ((i * 170 + t * 900) % 1920), height: 6, background: "rgba(150,180,255,0.15)" }} />)}
          <div style={{ position: "absolute", left: 0, right: 0, top: 900, display: "flex", justifyContent: "center", gap: 0 }}>
            {[0, 1].map((i) => <svg key={i} width={200} height={200} viewBox="0 0 64 64" style={{ marginLeft: i ? -60 : 0, opacity: 0.5 + 0.5 * Math.abs(Math.sin(t * 6 + i)) }}><path d="M58 10 L26 32 L58 54 Z" fill="#fff" /></svg>)}
          </div>
        </AbsoluteFill>
      )}
      {/* rocket rises (generic rocket; the company is named in text only) */}
      {t > Ls(8) - 0.2 && t < tl + 0.6 && (
        <div style={{ position: "absolute", left: 430, top: lerp(1900, 760, easeOut(rk)) + Math.sin(t * 3) * 8 - on(t, priceA, 0.8) * 140, opacity: 1 - on(t, tl, 0.5), transform: `scale(${1 - on(t, priceA, 0.8) * 0.35})`, transformOrigin: "50% 0" }}>
          <Rocket flame={0.5 + 0.5 * Math.sin(t * 30)} />
          <div style={{ position: "absolute", left: 230, top: 120, ...pop(t, Wf(8, "SpaceX")) }}><Chip>SpaceX</Chip></div>
          <div style={{ position: "absolute", left: -250, top: 60, ...pop(t, Wf(8, "আগস্ট")) }}><Chip color={C.orange}><Icon k="cal" s={34} c={C.orange} /> আগস্ট</Chip></div>
        </div>
      )}
      {/* price tag + taka counter + the purchase */}
      {t > priceA && t < tl + 0.4 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1090, display: "flex", flexDirection: "column", alignItems: "center", gap: 30, opacity: 1 - on(t, tl - 0.1, 0.4) }}>
          <div style={{ transform: `rotate(${Math.sin((t - priceA) * 4) * 6 * Math.exp(-(t - priceA))}deg)`, ...pop(t, priceA) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "18px 50px 18px 30px", borderRadius: "20px 80px 80px 20px", background: C.yellow, boxShadow: "0 20px 50px rgba(255,197,49,0.35)" }}>
              <div style={{ width: 30, height: 30, borderRadius: 15, background: "#070B18" }} />
              <span style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 120, color: C.ink, fontVariantNumeric: "tabular-nums" }}>${usd}B</span>
            </div>
          </div>
          {t > takaA && (
            <div style={{ ...pop(t, takaA), textAlign: "center" }}>
              <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 84, color: "#fff", fontVariantNumeric: "tabular-nums" }}>≈ ৳ {fmtBn(taka)} <span style={{ fontSize: 56, color: "#AFC2FF" }}>কোটি</span></div>
            </div>
          )}
          {t > buy - 0.2 && (
            <div style={{ position: "relative", ...pop(t, buy - 0.2) }}>
              <Chip color="#fff" bg="#1E2A4A" style={{ fontFamily: HEAD, fontSize: 56, padding: "18px 44px" }}>Cursor</Chip>
              <Stamp t={t} a={buy + 0.1} text="SOLD" x={160} y={50} size={56} color={C.orange} dark />
            </div>
          )}
        </div>
      )}
      {/* timeline Aug -> Nov; the name hangs on for three months, then falls */}
      {t > tl - 0.2 && (
        <div style={{ position: "absolute", left: 0, top: 1000, width: W, opacity: on(t, tl - 0.2, 0.4) }}>
          <div style={{ position: "absolute", left: tlx(0), top: 200, width: tlx(3) - tlx(0), height: 10, borderRadius: 5, background: "rgba(255,255,255,0.18)" }} />
          <div style={{ position: "absolute", left: tlx(0), top: 200, width: (tlx(3) - tlx(0)) * easeOut(on(t, tl + 0.3, Math.max(0.6, gone - tl - 0.5))), height: 10, borderRadius: 5, background: `linear-gradient(90deg, ${C.blue}, ${C.orange})` }} />
          {["আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর"].map((m, i) => (
            <div key={m} style={{ position: "absolute", left: tlx(i) - 100, top: 180, width: 200, textAlign: "center" }}>
              <div style={{ width: 50, height: 50, borderRadius: 25, margin: "0 auto", background: i === 3 ? C.orange : C.blue, border: "6px solid #070B18" }} />
              <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 34, color: "#C9D3EA", marginTop: 12 }}>{m}</div>
            </div>
          ))}
          {/* the hanging sign travels along, then drops */}
          {(() => {
            const p = easeOut(on(t, tl + 0.3, Math.max(0.6, gone - tl - 0.5)));
            const fall = easeIn(on(t, gone, 0.8));
            return (
              <div style={{ position: "absolute", left: Math.min(720, tlx(0) + (tlx(3) - tlx(0)) * p - 160), top: -80 + fall * 900, transform: `rotate(${fall * 40 + Math.sin(t * 3) * 3}deg)`, opacity: 1 - on(t, gone + 0.6, 0.3) }}>
                <svg width={320} height={80} style={{ display: "block" }}><path d="M60 0 V80 M260 0 V80" stroke="#8A93AD" strokeWidth={5} strokeDasharray="8 6" /></svg>
                <div style={{ width: 320, height: 110, borderRadius: 12, background: "#1E2A4A", border: "6px solid #F6E7B5", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 64, color: "#FFE16A" }}>Cursor</div>
              </div>
            );
          })()}
          <div style={{ position: "absolute", left: 0, right: 0, top: 420, textAlign: "center", fontFamily: BN, fontWeight: 800, fontSize: 64, color: C.orange, ...pop(t, gone + 0.2) }}>এবার সেটাও গেল</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ E. one family under one name (lines 12-15)
const FAM = [
  { line: 13, k: "chat" as const, name: "Grok", what: "চ্যাট", c: C.ink },
  { line: 14, k: "code" as const, name: "Grok Build", what: "কোডিং", c: C.blue },
  { line: 15, k: "bot" as const, name: "Grok Bot", what: "অফিসের কাজের এজেন্ট", c: C.orange },
];
export const Family: React.FC<S> = ({ t }) => {
  const a = B(12), b = B(16);
  const up = ease(on(t, Ls(13) - 0.4, 0.8));
  const orbY = lerp(1080, 610, up), orbS = lerp(1, 0.55, up);
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(12)} b={Ls(13) - 0.35} small="সব কোডিং প্রোডাক্ট এখন" big={[{ s: "এক নামের", c: "sel" }]} big2={[{ s: "নিচে", c: "blue" }]} size={110} />
      {/* the Grok orb with the products orbiting (the second reference's "built for" orbit) */}
      <div style={{ position: "absolute", left: 540, top: orbY, transform: `translate(-50%,-50%) scale(${orbS})`, ...pop(t, a + 0.3, 0.6) }}>
        <svg width={900} height={900} style={{ position: "absolute", left: -450 + 170, top: -450 + 170, overflow: "visible" }}>
          <ellipse cx={450} cy={450} rx={400} ry={170} fill="none" stroke="#C9D3EA" strokeWidth={3} strokeDasharray="10 12" />
        </svg>
        <div style={{ width: 340, height: 340, borderRadius: 170, background: "radial-gradient(circle at 35% 30%, #4A5578, #0F1320 70%)", boxShadow: "0 40px 80px rgba(15,19,32,0.35), inset 0 6px 20px rgba(255,255,255,0.25)",
          display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 96, color: "#fff" }}>Grok</div>
        {FAM.map((f, i) => {
          const ang = t * 0.9 + (i * Math.PI * 2) / 3;
          const x = 170 + Math.cos(ang) * 400, y = 170 + Math.sin(ang) * 170;
          const front = Math.sin(ang) > 0;
          return (
            <div key={i} style={{ position: "absolute", left: x - 55, top: y - 55, width: 110, height: 110, borderRadius: 30, background: "#fff", boxShadow: "0 14px 30px rgba(30,50,110,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center", zIndex: front ? 2 : -1, transform: `scale(${front ? 1.1 : 0.85})`, opacity: front ? 1 : 0.7 }}><Icon k={f.k} s={60} c={f.c} /></div>
          );
        })}
      </div>
      {/* the three product cards */}
      {FAM.map((f, i) => {
        const at = Ls(f.line);
        return (
          <div key={f.name} style={{ position: "absolute", left: 110, width: 860, top: 1000 + i * 180, display: "flex", alignItems: "center", gap: 30, padding: "26px 34px", borderRadius: 34, background: "#fff",
            boxShadow: "0 20px 50px rgba(30,50,110,0.14)", border: `2px solid ${f.c}22`, ...pop(t, at, 0.5) }}>
            <div style={{ width: 110, height: 110, borderRadius: 30, background: f.c, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon k={f.k} s={64} c="#fff" /></div>
            <div>
              <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 36, color: C.ink2 }}>{f.what}</div>
              <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 70, color: f.c === C.ink ? C.ink : f.c }}>{f.name}</div>
            </div>
          </div>
        );
      })}
      <NameCursor x={lerp(900, 700, ease(on(t, Ls(14), 0.6)))} y={lerp(1600, 1230, ease(on(t, Ls(14), 0.6)))} label="Grok Build" color={C.ink} o={on(t, Ls(14), 0.3)}
        press={on(t, Wk(14, 2), 0.3) * (1 - on(t, Wk(14, 2) + 0.3, 0.1))} />
    </AbsoluteFill>
  );
};
