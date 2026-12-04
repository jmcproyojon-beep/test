import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { B, Le, Ls, TOTAL, VO_END, Wf, Wk } from "./data";
import { BN, C, Chip, HEAD, Head, Icon, IconK, MONO, NameCursor, Stamp, StepPill, Toast, W, Win, backOut, clamp, ease, easeIn, easeOut, lerp, on, pop } from "./kit";

type S = { t: number };

// ================================================================ F. under the hood (lines 16-20), dark
export const Hood: React.FC<S> = ({ t }) => {
  const a = B(16), b = B(21);
  const rb = Ls(17), sp = Ls(18), mem = Ls(19), beta = Ls(20);
  const needle = lerp(-120, 120, easeOut(on(t, Wf(18, "৩"), 0.5)) * 0.45 + easeOut(on(t, Wf(18, "১০"), 0.7)) * 0.55);
  const bar = lerp(0.86, 0.3, ease(on(t, Wf(19, "খায়"), 1.0)));
  const showGauge = t > sp - 0.3 && t < beta + 0.2;
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(16)} b={Le(16) + 0.1} small="ভেতরে যা যা বদলেছে" big={[{ s: "তাও", c: "white" }, { s: "কম না", c: "blue" }]} dark size={120} />
      <Head t={t} a={rb} b={Le(17)} small="এজেন্টের মূল উইন্ডো" big={[{ s: "নতুন করে", c: "sel" }]} big2={[{ s: "লেখা", c: "blue" }]} dark size={110} />
      <Head t={t} a={sp} b={Le(18)} small="কোম্পানির দাবি" big={[{ s: "৩–১০ গুণ", c: "blue" }]} big2={[{ s: "দ্রুত", c: "white" }]} dark size={118} />
      <Head t={t} a={mem} b={Le(19)} small="আর" big={[{ s: "মেমোরি", c: "white" }, { s: "অনেক কম", c: "blue" }]} dark size={104} />
      <Head t={t} a={beta} b={b} small="আপাতত" big={[{ s: "ওপেন বেটা", c: "blue" }]} dark size={120} />
      {/* the agent window, rebuilt block by block */}
      {t < sp + 0.3 && (
        <div style={{ position: "absolute", left: 120, top: 780, width: 840, perspective: 1600, opacity: on(t, a + 0.2, 0.4) * (1 - on(t, sp - 0.2, 0.4)) }}>
          <div style={{ transform: `rotateX(14deg) rotateY(${-10 + Math.sin(t * 0.7) * 3}deg)` }}>
            <Win x={0} y={0} w={840} h={620} title="Agent" dark>
              {[[30, 30, 240, 520], [300, 30, 510, 140], [300, 200, 510, 200], [300, 430, 250, 120], [570, 430, 240, 120]].map(([x, y, w, h], i) => {
                const k = on(t, rb + 0.4 + i * 0.55, 0.5);
                return (
                  <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 16, border: `3px dashed ${k < 1 ? "#4A5A86" : "transparent"}`,
                    background: k > 0 ? `rgba(${i % 2 ? "43,99,255" : "255,107,53"},${0.18 + k * 0.3})` : "transparent", transform: `scale(${lerp(0.9, 1, backOut(k))})` }}>
                    {k > 0.9 && i === 2 && <div style={{ position: "absolute", left: 20, top: 20, transform: "scale(0.8)", transformOrigin: "0 0" }}><Icon k="bolt" s={70} c={C.yellow} /></div>}
                  </div>
                );
              })}
            </Win>
          </div>
          {/* sparks while it's being written */}
          {t > rb && t < Le(17) && Array.from({ length: 8 }).map((_, i) => {
            const ph = (t * 1.6 + i / 8) % 1;
            return <div key={i} style={{ position: "absolute", left: 420 + Math.cos(i * 0.8) * ph * 420, top: 320 + Math.sin(i * 0.8) * ph * 260, width: 12, height: 12, borderRadius: 6, background: i % 2 ? C.orange : C.yellow, opacity: 1 - ph }} />;
          })}
        </div>
      )}
      {/* speedometer + memory */}
      {showGauge && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", flexDirection: "column", alignItems: "center", gap: 50, opacity: on(t, sp - 0.3, 0.4) * (1 - on(t, beta - 0.1, 0.3)) }}>
          <div style={{ position: "relative", width: 560, height: 330 }}>
            <svg width={560} height={330} viewBox="0 0 560 330">
              <path d="M60 300 A220 220 0 0 1 500 300" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={36} strokeLinecap="round" />
              <path d="M60 300 A220 220 0 0 1 500 300" fill="none" stroke="url(#gg)" strokeWidth={36} strokeLinecap="round" strokeDasharray={`${691 * (needle + 120) / 240} 999`} />
              <defs><linearGradient id="gg"><stop offset="0" stopColor={C.blue} /><stop offset="1" stopColor={C.orange} /></linearGradient></defs>
              <g transform={`rotate(${needle} 280 300)`}><path d="M272 300 L280 110 L288 300 Z" fill="#fff" /></g>
              <circle cx={280} cy={300} r={24} fill="#fff" />
            </svg>
            <div style={{ position: "absolute", left: 0, top: 210, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#8B96AE" }}>1x</div>
            <div style={{ position: "absolute", right: 0, top: 210, fontFamily: MONO, fontWeight: 700, fontSize: 34, color: C.orange }}>10x</div>
          </div>
          <div style={{ ...pop(t, Wf(18, "দাবি")) }}><Chip color="#FFC531" bg="rgba(255,197,49,0.12)" style={{ fontSize: 30 }}>* কোম্পানির নিজের দাবি</Chip></div>
          {t > mem - 0.2 && (
            <div style={{ width: 760, ...pop(t, mem - 0.2) }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 18 }}>
                <Icon k="chip" s={60} c="#AFC2FF" />
                <span style={{ fontFamily: BN, fontWeight: 700, fontSize: 40, color: "#fff" }}>মেমোরি ব্যবহার</span>
                <span style={{ marginLeft: "auto", fontFamily: MONO, fontWeight: 700, fontSize: 38, color: bar < 0.5 ? "#5BE38A" : C.orange }}>{Math.round(bar * 100)}%</span>
              </div>
              <div style={{ height: 40, borderRadius: 20, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                <div style={{ width: `${bar * 100}%`, height: "100%", borderRadius: 20, background: bar < 0.5 ? "linear-gradient(90deg, #16A34A, #5BE38A)" : `linear-gradient(90deg, ${C.orange}, ${C.red})` }} />
              </div>
            </div>
          )}
        </div>
      )}
      {t > beta - 0.2 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 860, height: 600, opacity: on(t, beta - 0.2, 0.3) }}>
          <div style={{ position: "absolute", left: 190, top: 60, width: 700 }}>
            <Win x={0} y={0} w={700} h={420} title="Grok Build" dark>
              <div style={{ position: "absolute", left: 30, top: 30, right: 30 }}>
                {[0.8, 0.55, 0.7].map((wd, i) => <div key={i} style={{ height: 22, width: `${wd * 100}%`, borderRadius: 11, background: "#1F2840", marginBottom: 30 }} />)}
              </div>
            </Win>
          </div>
          <Stamp t={t} a={Wf(20, "ওপেন")} text="OPEN BETA" x={540} y={290} color={C.orange} size={92} rot={-8} dark />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ G. what stays the same (lines 21-23)
const KEEP: { k: IconK; s: string; at: () => number }[] = [
  { k: "logo", s: "ডেস্কটপ অ্যাপে আগের লোগো", at: () => Wf(21, "লোগো") },
  { k: "folder", s: "আগের সব কাজ", at: () => Wf(21, "কাজ") },
  { k: "brain", s: "অন্য কোম্পানির AI মডেল", at: () => Wf(22, "মডেল") },
  { k: "tag", s: "প্ল্যানের দাম একই", at: () => Ls(23) + 0.2 },
];
export const Keep: React.FC<S> = ({ t }) => {
  const a = B(21), b = B(24);
  const cur = KEEP.reduce((acc, r, i) => (t > r.at() - 0.5 ? i : acc), 0);
  return (
    <AbsoluteFill>
      <Head t={t} a={a + 0.15} b={b} small="ঘোষণা অনুযায়ী" big={[{ s: "যা", c: "ink" }, { s: "বদলাচ্ছে না", c: "blue" }]} size={108} />
      <div style={{ position: "absolute", left: 110, width: 860, top: 720, padding: "40px 40px 20px", borderRadius: 40, background: "#fff", boxShadow: "0 30px 70px rgba(30,50,110,0.16)", ...pop(t, a + 0.3, 0.6) }}>
        {KEEP.map((r, i) => {
          const at = r.at(), k = on(t, at, 0.3);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, padding: "26px 0", borderBottom: i < 3 ? "2px solid #EEF1F8" : "none", opacity: lerp(0.35, 1, on(t, at - 0.4, 0.3)) }}>
              <div style={{ width: 90, height: 90, borderRadius: 24, background: C.blueL, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon k={r.k} s={54} c={C.blue} /></div>
              <div style={{ flex: 1, fontFamily: BN, fontWeight: 700, fontSize: 44, color: C.ink }}>{r.s}</div>
              <div style={{ width: 80, height: 80, borderRadius: 22, border: `4px solid ${k > 0 ? C.green : "#D5DCEB"}`, background: k > 0 ? C.green : "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                transform: `scale(${k > 0 ? backOut(k) : 1})` }}>{k > 0 && <Icon k="check" s={50} c="#fff" />}</div>
            </div>
          );
        })}
      </div>
      {/* the cursor ticks each box */}
      {(() => {
        const r = KEEP[cur], at = r.at();
        const y = 720 + 40 + cur * 144 + 60;
        return <NameCursor x={880} y={y} label="Grok Build" color={C.ink} left press={on(t, at, 0.3) * (1 - on(t, at + 0.3, 0.1))} o={on(t, a + 0.6, 0.3)} />;
      })()}
    </AbsoluteFill>
  );
};

// ================================================================ H. the terminal's model list (lines 24-26), dark
export const Term: React.FC<S> = ({ t }) => {
  const a = B(24), b = B(27);
  const cmd = "$ grok-build models --list";
  const typed = cmd.slice(0, Math.floor(clamp((t - Ls(24) - 0.3) / 1.6) * cmd.length));
  const rows: [string, number][] = [["Anthropic", Wf(25, "Anthropic")], ["Google", Wf(25, "Google")], ["Open models", Wf(25, "ওপেন")]];
  const miss = Ls(26);
  const shake = t > miss + 0.4 && t < miss + 0.9 ? Math.sin(t * 80) * 10 : 0;
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(24)} b={miss - 0.1} small="টার্মিনাল সংস্করণের" big={[{ s: "মডেলের তালিকা", c: "blue" }]} dark size={108} />
      <Head t={t} a={miss} b={b} small="তালিকায় নেই" big={[{ s: "OpenAI", c: "red" }]} dark size={130} />
      <div style={{ position: "absolute", left: 70, top: 700, ...pop(t, a + 0.2, 0.6) }}>
        <Win x={0} y={0} w={940} h={760} title="terminal — grok-build" dark>
          <div style={{ position: "absolute", left: 36, top: 36, right: 36, fontFamily: MONO, fontWeight: 700, fontSize: 36, lineHeight: 1.9, color: "#C9D1E6" }}>
            <div>{typed}<span style={{ opacity: t < Ls(25) ? Math.round((t * 2) % 1) : 0, color: C.orange }}>▋</span></div>
            {rows.map(([n, at], i) => t > at && (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 20, ...pop(t, at, 0.3) }}>
                <span style={{ color: "#5BE38A" }}>✓</span><span>{n}</span>
              </div>
            ))}
            {t > miss && (
              <div style={{ marginTop: 20, transform: `translateX(${shake}px)` }}>
                <div style={{ color: "#C9D1E6" }}>$ grep -i openai</div>
                {t > miss + 0.4 && <div style={{ color: C.red, ...pop(t, miss + 0.4, 0.3) }}>✗ no match</div>}
              </div>
            )}
          </div>
        </Win>
        {/* a magnifier searching the list */}
        {t > miss - 0.2 && (
          <div style={{ position: "absolute", left: lerp(560, 620, Math.sin(t * 3) * 0.5 + 0.5), top: lerp(560, 600, Math.cos(t * 2.5) * 0.5 + 0.5), ...pop(t, miss - 0.2) }}>
            <Icon k="search" s={170} c="#fff" w={4.5} />
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ I. three tips for Bangladeshi developers (lines 27-33)
const GitGraph: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const tools = ["Cursor", "Grok Build", "?"];
  const ti = Math.min(2, Math.floor(Math.max(0, t - a - 1.2) / 1.6));
  return (
    <div style={{ position: "absolute", left: 90, top: 820, width: 900, height: 600 }}>
      {/* the tool on top changes ... */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center" }}>
        <div key={ti} style={{ ...pop(t, a + 1.2 + ti * 1.6, 0.4) }}><Chip color={ti === 2 ? C.orange : C.ink} style={{ fontFamily: HEAD, fontSize: 48, padding: "16px 40px" }}>টুল: {tools[ti]}</Chip></div>
      </div>
      {/* ... the git history below keeps going */}
      <svg width={900} height={420} style={{ position: "absolute", left: 0, top: 160 }}>
        <path d={`M40 200 H${40 + 820 * easeOut(on(t, a + 0.4, 4.5))}`} stroke={C.blue} strokeWidth={12} strokeLinecap="round" />
        <path d={`M300 200 C360 200 360 90 440 90 H${lerp(440, 620, easeOut(on(t, a + 2.2, 1.5)))}`} stroke={C.orange} strokeWidth={12} fill="none" strokeLinecap="round" opacity={on(t, a + 2.2, 0.2)} />
        <path d="M620 90 C700 90 700 200 760 200" stroke={C.orange} strokeWidth={12} fill="none" strokeLinecap="round" opacity={on(t, a + 3.7, 0.3)} />
        {[[40, 200], [160, 200], [300, 200], [440, 90], [620, 90], [520, 200], [760, 200], [860, 200]].map(([x, y], i) => {
          const k = on(t, a + 0.5 + i * 0.5, 0.3);
          return <circle key={i} cx={x} cy={y} r={26 * backOut(k)} fill="#fff" stroke={y < 150 ? C.orange : C.blue} strokeWidth={10} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", justifyContent: "center", gap: 20, ...pop(t, a + 0.8) }}>
        <Chip color={C.blue}><Icon k="git" s={40} c={C.blue} /> git commit · git push</Chip>
      </div>
    </div>
  );
};
export const Tips: React.FC<S> = ({ t }) => {
  const a = B(27), b = B(34);
  const s1 = Ls(28), s2 = Ls(30), s3 = Ls(31);
  const tag = Wf(31, "@Cursor"), build = Wf(32, "@Build"), team = Ls(33);
  const apps: [string, string, number][] = [["Slack", "#4A154B", Wf(31, "Slack")], ["GitHub", "#1F2328", Wf(31, "GitHub")], ["Linear", "#5E6AD2", Wf(31, "Linear")], ["Jira", "#0052CC", Wf(31, "Jira")]];
  // "@Cursor" is backspaced and "@Build" typed in its place
  const del = clamp((t - (build - 0.7)) / 0.5), typ = clamp((t - (build - 0.15)) / 0.35);
  const token = t < build - 0.7 ? "@Cursor" : "@Cursor".slice(0, Math.round((1 - del) * 7)) + (del >= 1 ? "@Build".slice(0, Math.round(typ * 6)) : "");
  const s3v = on(t, s3 - 0.2, 0.4) * (1 - on(t, team - 0.1, 0.3));
  return (
    <AbsoluteFill>
      {/* intro: three things */}
      <Head t={t} a={Ls(27)} b={Le(27) + 0.1} small="বাংলাদেশের ডেভেলপারদের জন্য" big={[{ s: "৩টা", c: "blue" }, { s: "কাজের কথা", c: "ink" }]} size={110} />
      {t < s1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", justifyContent: "center", gap: 36 }}>
          {[1, 2, 3].map((n, i) => (
            <div key={n} style={{ width: 230, height: 300, borderRadius: 40, background: "#fff", boxShadow: "0 24px 50px rgba(30,50,110,0.14)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, ...pop(t, Ls(27) + 0.8 + i * 0.25) }}>
              <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 140, color: i === 1 ? C.orange : C.blue }}>{["১", "২", "৩"][i]}</div>
              <div style={{ width: 60, height: 60, borderRadius: 30, background: C.bdGreen, display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 30, height: 30, borderRadius: 15, background: C.bdRed }} /></div>
            </div>
          ))}
        </div>
      )}
      {/* STEP 01: don't depend on one tool; keep code in Git */}
      {t > s1 - 0.2 && t < s2 + 0.3 && (
        <AbsoluteFill style={{ opacity: on(t, s1 - 0.2, 0.3) * (1 - on(t, s2 - 0.1, 0.3)) }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center" }}><StepPill n={1} t={t} a={s1} /></div>
          <Head t={t} a={s1 + 0.1} b={Ls(29) - 0.05} y={380} small="একটা AI টুলের ওপর" big={[{ s: "পুরোপুরি", c: "ink" }, { s: "নির্ভর নয়", c: "red" }]} size={100} />
          <Head t={t} a={Ls(29)} b={s2} y={380} small="কোড সবসময় রাখুন" big={[{ s: "Git", c: "sel" }, { s: "এ", c: "ink" }]} size={120} />
          <GitGraph t={t} a={s1 + 0.3} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 1420, textAlign: "center", fontFamily: BN, fontWeight: 700, fontSize: 44, color: C.green, ...pop(t, Wf(29, "টুল")) }}>টুল বদলালেও কাজ হারাবে না</div>
        </AbsoluteFill>
      )}
      {/* STEP 02: check your favourite model is still there */}
      {t > s2 - 0.2 && t < s3 + 0.3 && (
        <AbsoluteFill style={{ opacity: on(t, s2 - 0.2, 0.3) * (1 - on(t, s3 - 0.1, 0.3)) }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center" }}><StepPill n={2} t={t} a={s2} /></div>
          <Head t={t} a={s2 + 0.1} b={s3} y={380} small="আপডেটের পর দেখে নিন" big={[{ s: "আপনার মডেলটা", c: "ink" }]} big2={[{ s: "আছে তো?", c: "blue" }]} size={100} />
          <div style={{ position: "absolute", left: 160, top: 860, ...pop(t, s2 + 0.4) }}>
            <Win x={0} y={0} w={760} h={650} title="Grok Build · settings">
              <div style={{ position: "absolute", left: 40, top: 40, right: 40 }}>
                <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 32, color: C.mute, marginBottom: 14 }}>Model</div>
                <div style={{ display: "flex", alignItems: "center", padding: "20px 28px", borderRadius: 18, border: `3px solid ${C.blue}`, fontFamily: BN, fontWeight: 700, fontSize: 38, color: C.ink }}>
                  আপনার পছন্দের মডেল <span style={{ marginLeft: "auto", transform: `rotate(${on(t, s2 + 1.6, 0.2) * 180}deg)` }}>▾</span>
                </div>
                {t > s2 + 1.7 && (
                  <div style={{ marginTop: 10, borderRadius: 18, boxShadow: "0 18px 40px rgba(30,50,110,0.18)", overflow: "hidden", ...pop(t, s2 + 1.7, 0.3) }}>
                    {["মডেল A", "মডেল B", "আপনার মডেল"].map((m, i) => {
                      const hit = i === 2 && t > s2 + 2.8;
                      return <div key={m} style={{ display: "flex", alignItems: "center", padding: "18px 28px", background: i === 2 ? (hit ? C.greenL : "#F4F6FB") : "#fff", fontFamily: BN, fontWeight: 700, fontSize: 34, color: C.ink }}>
                        {m}<span style={{ marginLeft: "auto" }}>{i === 2 ? (hit ? <Icon k="check" s={40} c={C.green} /> : "?") : ""}</span></div>;
                    })}
                  </div>
                )}
              </div>
            </Win>
          </div>
          <NameCursor x={lerp(860, 760, ease(on(t, s2 + 0.8, 0.8)))} y={lerp(1500, t < s2 + 2.2 ? 1040 : 1260, ease(on(t, s2 + 0.8, 0.8)) * (t < s2 + 2.2 ? 1 : 1))} label="আপনি" color={C.orange}
            press={Math.max(on(t, s2 + 1.6, 0.3) * (1 - on(t, s2 + 1.9, 0.1)), on(t, s2 + 2.8, 0.3) * (1 - on(t, s2 + 3.1, 0.1)))} />
        </AbsoluteFill>
      )}
      {/* STEP 03: @Cursor becomes @Build from 7 December */}
      {t > s3 - 0.2 && t < team + 0.3 && (
        <AbsoluteFill style={{ opacity: s3v }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center" }}><StepPill n={3} t={t} a={s3} /></div>
          <Head t={t} a={s3 + 0.1} b={team} y={380} small="ট্যাগ বদলাচ্ছে" big={[{ s: "@Cursor", c: "ink" }, { s: "→", c: "ink" }, { s: "@Build", c: "blue" }]} size={96} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", gap: 16, flexWrap: "wrap", padding: "0 60px" }}>
            {apps.map(([n, c, at]) => <div key={n} style={pop(t, at, 0.35)}><Chip color={c} style={{ fontSize: 34 }}><span style={{ width: 18, height: 18, borderRadius: 5, background: c }} /> {n}</Chip></div>)}
          </div>
          <div style={{ position: "absolute", left: 110, top: 900, width: 860, padding: 36, borderRadius: 34, background: "#fff", boxShadow: "0 24px 60px rgba(30,50,110,0.16)", ...pop(t, s3 + 0.5) }}>
            <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 30, color: C.mute, marginBottom: 16 }}># dev-team</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "24px 26px", borderRadius: 20, border: "2px solid #E3E8F4", background: "#FAFBFE", fontFamily: BN, fontWeight: 700, fontSize: 38, color: C.ink, whiteSpace: "nowrap" }}>
              <span style={{ padding: "4px 14px", borderRadius: 10, background: token.startsWith("@B") ? "rgba(43,99,255,0.14)" : "rgba(229,72,77,0.12)", color: token.startsWith("@B") ? C.blue : C.red, fontFamily: MONO, minWidth: 40 }}>{token}<span style={{ opacity: Math.round((t * 2.4) % 1), color: C.ink }}>|</span></span>
              এই বাগটা ঠিক করো
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22, ...pop(t, Wf(32, "৭")) }}>
              <Chip color={C.orange}><Icon k="cal" s={36} c={C.orange} /> ৭ ডিসেম্বর থেকে</Chip>
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1400, display: "flex", justifyContent: "center", opacity: on(t, tag, 0.3) }}>
            <Chip color={t < build ? C.red : C.green} style={{ fontSize: 34 }}>{t < build ? "পুরনো ট্যাগ: @Cursor" : "নতুন ট্যাগ: @Build ✓"}</Chip>
          </div>
        </AbsoluteFill>
      )}
      {/* tell the whole team */}
      {t > team - 0.2 && (
        <AbsoluteFill style={{ opacity: on(t, team - 0.2, 0.3) }}>
          <Head t={t} a={team} b={b} small="দলের সবাইকে" big={[{ s: "আগেই", c: "ink" }, { s: "জানিয়ে দিন", c: "blue" }]} size={110} />
          <div style={{ position: "absolute", left: 380, top: 720, ...pop(t, team + 0.1) }}>
            <div style={{ width: 320, height: 320, borderRadius: 160, background: `linear-gradient(160deg, ${C.blue2}, ${C.blue})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 30px 60px rgba(43,99,255,0.35)",
              transform: `rotate(${Math.sin(t * 8) * 4}deg)` }}><Icon k="mega" s={190} c="#fff" /></div>
          </div>
          <Toast t={t} a={team + 0.3} x={110} y={1100} app="Slack · #dev-team" text="এখন থেকে @Build লিখুন" color="#4A154B" w={860} />
          <Toast t={t} a={team + 0.6} x={150} y={1250} app="GitHub" text="@Build review this PR" color="#1F2328" w={820} rot={-1} />
          <Toast t={t} a={team + 0.9} x={110} y={1400} app="Jira" text="@Cursor → @Build" color="#0052CC" w={860} rot={1} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ J. who holds the key (lines 34-36), dark
export const Key: React.FC<S> = ({ t }) => {
  const a = B(34), b = VO_END + 0.4;
  const flipAt = Ls(34) + 0.9;
  const k = ease(on(t, flipAt, 0.6)), ang = k * 180;
  const keyIn = Ls(36) - 0.2;
  return (
    <AbsoluteFill>
      <Head t={t} a={Ls(34)} b={Le(34) + 0.1} small="সাইনবোর্ড বদলানো" big={[{ s: "সহজ কাজ", c: "blue" }]} dark size={120} />
      <Head t={t} a={Ls(35)} b={Le(35) + 0.1} small="টেক দুনিয়ায় আসল প্রশ্ন" big={[{ s: "সবসময়", c: "white" }, { s: "একটাই", c: "blue" }]} dark size={112} />
      <Head t={t} a={Ls(36)} b={b + 0.3} small="" big={[{ s: "চাবিটা", c: "sel" }]} big2={[{ s: "এখন কার হাতে?", c: "orange" }]} dark size={118} />
      {/* the signboard flips on its chains, fast and easy */}
      {t < keyIn + 0.4 && (
        <div style={{ position: "absolute", left: 190, top: 820, width: 700, opacity: on(t, a, 0.4) * (1 - on(t, keyIn, 0.4)), transform: `rotate(${Math.sin(t * 1.8) * 3}deg)`, transformOrigin: "50% 0" }}>
          <svg width={700} height={120} style={{ display: "block" }}><path d="M140 0 V120 M560 0 V120" stroke="#8A93AD" strokeWidth={6} strokeDasharray="10 6" /></svg>
          <div style={{ height: 190, perspective: 1400 }}>
            <div style={{ height: 190, position: "relative", transform: `rotateY(${ang}deg)`, transformStyle: "preserve-3d" }}>
              {[0, 1].map((s) => (
                <div key={s} style={{ position: "absolute", inset: 0, borderRadius: 16, backfaceVisibility: "hidden", transform: s ? "rotateY(180deg)" : undefined, background: s ? C.ink : "#1E2A4A",
                  border: `8px solid ${s ? C.orange : "#F6E7B5"}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: HEAD, fontWeight: 800, fontSize: 96, color: s ? "#fff" : "#FFE16A",
                  opacity: (s ? ang >= 90 : ang < 90) ? 1 : 0 }}>{s ? "Grok Build" : "Cursor"}</div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* the key */}
      {t > keyIn && (
        <div style={{ position: "absolute", left: 540, top: 1080, transform: `translate(-50%,-50%) rotate(${Math.sin((t - keyIn) * 2.4) * 18 * Math.exp(-(t - keyIn) * 0.5) - 20}deg) scale(${backOut(on(t, keyIn, 0.6))})` }}>
          <div style={{ position: "absolute", left: -140, top: -150, width: 560, height: 560, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,197,49,0.35), rgba(255,197,49,0) 65%)" }} />
          <svg width={300} height={300} viewBox="0 0 64 64" style={{ position: "relative", filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.4))" }}>
            <circle cx={20} cy={32} r={13} fill="none" stroke={C.yellow} strokeWidth={6} />
            <path d="M33 32 H60 M52 32 V43 M44 32 V40" stroke={C.yellow} strokeWidth={6} strokeLinecap="round" />
          </svg>
          {[0, 1, 2].map((i) => {
            const ph = ((t - keyIn) * 0.8 + i / 3) % 1;
            return <div key={i} style={{ position: "absolute", left: 120 + Math.cos(i * 2.1) * ph * 260, top: 130 + Math.sin(i * 2.1) * ph * 200, fontFamily: HEAD, fontWeight: 800, fontSize: 70, color: "#fff", opacity: (1 - ph) * 0.8 }}>?</div>;
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ================================================================ K. end card
export const EndCard: React.FC<S> = ({ t }) => {
  const a = VO_END + 0.4;
  const click = a + 2.0;
  const followed = t > click + 0.1;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ position: "relative", ...pop(t, a + 0.1, 0.6) }}>
          <div style={{ position: "absolute", inset: -18, borderRadius: "50%", background: `conic-gradient(${C.blue}, ${C.orange}, ${C.blue})`, transform: `rotate(${t * 90}deg)` }} />
          <Img src={staticFile("grokbuild/avatar.jpg")} style={{ position: "relative", width: 340, height: 340, borderRadius: 170, objectFit: "cover", border: "10px solid #fff" }} />
        </div>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 104, color: C.ink, marginTop: 50, ...pop(t, a + 0.4) }}>Rapar Rubel</div>
        <div style={{ fontFamily: BN, fontWeight: 700, fontSize: 48, color: C.blue, marginTop: 6, ...pop(t, a + 0.6) }}>রুবেল মিয়া</div>
        <div style={{ fontFamily: BN, fontWeight: 600, fontSize: 40, color: C.ink2, marginTop: 34, textAlign: "center", lineHeight: 1.4, ...pop(t, a + 0.8) }}>টেক আর AI এর খবর, সহজ বাংলায়</div>
        <div style={{ marginTop: 60, ...pop(t, a + 1.0) }}>
          <div style={{ padding: "26px 80px", borderRadius: 60, background: followed ? C.green : `linear-gradient(180deg, ${C.blue2}, ${C.blue})`, color: "#fff", fontFamily: BN, fontWeight: 800, fontSize: 52,
            boxShadow: "0 20px 44px rgba(43,99,255,0.35)", transform: `scale(${1 - 0.08 * on(t, click, 0.1) * (1 - on(t, click + 0.15, 0.15))})` }}>{followed ? "✓ ফলো করা হয়েছে" : "ফলো করুন"}</div>
        </div>
      </div>
      <NameCursor x={lerp(980, 790, ease(on(t, a + 1.0, 0.9)))} y={lerp(1700, 1390, ease(on(t, a + 1.0, 0.9)))} label="আপনি" color={C.orange} press={on(t, click, 0.3) * (1 - on(t, click + 0.3, 0.1))} o={on(t, a + 1.0, 0.3)} />
    </AbsoluteFill>
  );
};

export const END_A = () => VO_END + 0.4;
export const END_T = TOTAL;
export { easeIn };
