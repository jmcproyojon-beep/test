import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { B, TOTAL, VO_END } from "./data";
import { Badge, Bg, DarkBg, FONT_CSS, FPS, Streak, fontsReady, on } from "./kit";
import { Deal, Family, Rename, Shop, Users } from "./scenesA";
import { EndCard, Hood, Keep, Key, Term, Tips } from "./scenesB";

// "Cursor এখন Grok Build" — a Bangla tech-news explainer for Rapar Rubel (Rubel Miah), 9:16, on the client's voiceover.
// Story device: a Dhaka shop whose painted signboard is swapped, then the same swap on a code editor, with a
// multiplayer-style cursor whose name tag is the product. Look after the client's two references: a light
// white/blue world that flips to a dark mesh, kinetic two-tone words with editor-selection highlights, tilted
// app windows, raining file tiles, toasts, an orbit, glow streaks. Brand names are shown as plain text only.

export const FRAMES = TOTAL * FPS;
const SECTIONS: { a: () => number; b: () => number; C: React.FC<{ t: number }>; dark: boolean }[] = [
  { a: () => 0, b: () => B(3), C: Shop, dark: false },
  { a: () => B(3), b: () => B(5), C: Users, dark: true },
  { a: () => B(5), b: () => B(7), C: Rename, dark: false },
  { a: () => B(7), b: () => B(12), C: Deal, dark: true },
  { a: () => B(12), b: () => B(16), C: Family, dark: false },
  { a: () => B(16), b: () => B(21), C: Hood, dark: true },
  { a: () => B(21), b: () => B(24), C: Keep, dark: false },
  { a: () => B(24), b: () => B(27), C: Term, dark: true },
  { a: () => B(27), b: () => B(34), C: Tips, dark: false },
  { a: () => B(34), b: () => VO_END + 0.4, C: Key, dark: true },
  { a: () => VO_END + 0.4, b: () => TOTAL + 1, C: EndCard, dark: false },
];

export const GrokBuild: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { fontsReady().then(() => continueRender(h)); }, [h]);
  const darkO = Math.max(0, ...SECTIONS.filter((s) => s.dark).map((s) => Math.min(on(t, s.a() - 0.2, 0.4), 1 - on(t, s.b() - 0.2, 0.4))));
  return (
    <AbsoluteFill style={{ background: "#F4F6FB", overflow: "hidden" }}>
      <style>{FONT_CSS}</style>
      <Bg t={t} />
      <DarkBg t={t} o={darkO} />
      {SECTIONS.map((s, i) => {
        const a = s.a(), b = s.b();
        if (t < a - 0.3 || t > b + 0.3) return null;
        const o = Math.min(i === 0 ? 1 : on(t, a - 0.3, 0.35), 1 - on(t, b - 0.05, 0.3));
        return <AbsoluteFill key={i} style={{ opacity: o }}><s.C t={t} /></AbsoluteFill>;
      })}
      <Badge t={t} dark={darkO > 0.5} />
      {SECTIONS.slice(1).map((s, i) => <Streak key={i} t={t} a={s.a()} />)}
    </AbsoluteFill>
  );
};
