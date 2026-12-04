import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { B, TOTAL } from "./data";
import { C, Captions, FONT_CSS, FPS, FictionTag, Paper, fontsReady, lerp, on } from "./kit";
import { Courier, Hook, Lock, Moulvi, Night, Route, Taste } from "./scenesA";
import { Challenge, Customers, Lesson, Outro, Reveal, Team, Turn } from "./scenesB";

// "ভুল ঠিকানার পার্সেল" — an animated brand story (9:16) on the client's recorded voiceover and SRT, built from the
// client's doc (story, 14-scene storyboard, palette, props, rules: "কাল্পনিক গল্প" in a corner, 01XXX numbers,
// "দ্রুত কুরিয়ার", 1 s of silence after the first spoonful) in the motion-graphics style the client chose.

export const FRAMES = TOTAL * FPS;
const SECTIONS: { a: () => number; b: () => number; C: React.FC<{ t: number }>; tint: string; dark: boolean }[] = [
  { a: () => 0, b: () => B(3), C: Hook, tint: C.cream, dark: false },
  { a: () => B(3), b: () => B(4), C: Lock, tint: "#211B14", dark: true },
  { a: () => B(4), b: () => B(6), C: Moulvi, tint: "#3F8F45", dark: true },
  { a: () => B(6), b: () => B(8), C: Courier, tint: C.blueL, dark: false },
  { a: () => B(8), b: () => B(10), C: Route, tint: "#E8EDF3", dark: false },
  { a: () => B(10), b: () => B(12), C: Taste, tint: C.yellowL, dark: false },
  { a: () => B(12), b: () => B(14), C: Night, tint: C.night, dark: true },
  { a: () => B(14), b: () => B(16), C: Turn, tint: C.night, dark: true },
  { a: () => B(16), b: () => B(18), C: Challenge, tint: C.cream, dark: false },
  { a: () => B(18), b: () => B(20), C: Team, tint: C.greenL, dark: false },
  { a: () => B(20), b: () => B(21), C: Customers, tint: C.yellowL, dark: false },
  { a: () => B(21), b: () => B(23), C: Reveal, tint: "#211B14", dark: true },
  { a: () => B(23), b: () => B(25), C: Lesson, tint: C.cream, dark: false },
  { a: () => B(25), b: () => TOTAL + 1, C: Outro, tint: C.ink, dark: true },
];

export const ParcelStory: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { fontsReady().then(() => continueRender(h)); }, [h]);
  const cur = SECTIONS.findIndex((s) => t >= s.a() && t < s.b());
  return (
    <AbsoluteFill style={{ background: C.cream, overflow: "hidden" }}>
      <style>{FONT_CSS}</style>
      {SECTIONS.map((s, i) => {
        const a = s.a(), b = s.b();
        if (t < a - 0.01 || t > b + 0.35) return null;
        // the next section fades in over this one; a small push makes each cut a move
        const inK = i === 0 ? 1 : on(t, a, 0.3), push = lerp(1.06, 1, on(t, a, 0.45));
        return (
          <AbsoluteFill key={i} style={{ opacity: inK, transform: `scale(${i === 0 ? 1 : push})` }}>
            <Paper t={t} tint={s.tint} dark={s.dark ? 1 : 0} />
            <s.C t={t} />
          </AbsoluteFill>
        );
      })}
      <FictionTag dark={SECTIONS[Math.max(0, cur)].dark} />
      <Captions t={t} />
    </AbsoluteFill>
  );
};
