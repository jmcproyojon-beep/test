import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { B, TOTAL } from "./data";
import { Captions, FONT_CSS, FPS, FictionTag, fontsReady, on } from "./kit";
import { Clock, Downloads, Finder, Open, Profile, Search, Tag } from "./scenesA";
import { App, Features, Found, Ma, Outro, PAUSE_B, Reunion, Tuli } from "./scenesB";

// "নিখোঁজ সংবাদ" — a MimAI ad for Rapar Rubel (9:16) on the client's recorded voiceover and SRT, built from the
// client's doc: an old black-and-white TV missing-person notice for a CV, and Sabbir's search as bright comic 2D,
// until MimAI finds it. MimAI's screens follow what mimai.onrender.com shows. Characters are fictional (tag on screen).

export const FRAMES = TOTAL * FPS;
const SECTIONS: { a: () => number; b: () => number; C: React.FC<{ t: number }>; tv: boolean }[] = [
  { a: () => 0, b: () => B(2), C: Open, tv: true },
  { a: () => B(2), b: () => B(3), C: Finder, tv: true },
  { a: () => B(3), b: () => B(5), C: Profile, tv: true },
  { a: () => B(5), b: () => B(6), C: Tag, tv: true },
  { a: () => B(6), b: () => B(8), C: Downloads, tv: true },
  { a: () => B(8), b: () => B(10), C: Clock, tv: false },
  { a: () => B(10), b: () => B(12), C: Search, tv: false },
  { a: () => B(12), b: () => B(13), C: Ma, tv: false },
  { a: () => B(13), b: () => B(14), C: Tuli, tv: false },
  { a: () => B(14), b: () => PAUSE_B(), C: App, tv: false },
  { a: () => PAUSE_B(), b: () => B(16), C: Reunion, tv: false },
  { a: () => B(16), b: () => B(19), C: Found, tv: true },
  { a: () => B(19), b: () => B(21), C: Features, tv: false },
  { a: () => B(21), b: () => TOTAL + 1, C: Outro, tv: false },
];

export const MimaiAd: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { fontsReady().then(() => continueRender(h)); }, [h]);
  const cur = Math.max(0, SECTIONS.findIndex((s) => t >= s.a() && t < s.b()));
  return (
    <AbsoluteFill style={{ background: "#050505", overflow: "hidden" }}>
      <style>{FONT_CSS}</style>
      {SECTIONS.map((s, i) => {
        const a = s.a(), b = s.b();
        if (t < a - 0.01 || t > b + 0.3) return null;
        // TV slides cut through static (drawn inside them); comic scenes cross-fade with a small push
        const inK = i === 0 || s.tv ? 1 : on(t, a, 0.25);
        return <AbsoluteFill key={i} style={{ opacity: inK, transform: s.tv || i === 0 ? undefined : `scale(${1.05 - 0.05 * on(t, a, 0.4)})` }}><s.C t={t} /></AbsoluteFill>;
      })}
      <FictionTag dark={SECTIONS[cur].tv || cur === 13} />
      <Captions t={t} />
    </AbsoluteFill>
  );
};
