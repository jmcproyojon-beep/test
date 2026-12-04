import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { spring, interpolate, stagger, cubicBezier, mix, backOut } from "motion";

// Reference for .claude/skills/motion: Motion's pure functions drive a Remotion frame deterministically.
// Every value is a function of the frame alone (no Motion clock, no useEffect), so parallel and out-of-order
// rendering give the same picture as the preview.
const ITEMS = ["Spring", "Stagger", "Interpolate", "Mix"];
const springAt = (t: number, from: number, to: number, opts = { visualDuration: 0.6, bounce: 0.35 }) =>
  t <= 0 ? from : spring({ keyframes: [from, to], ...opts }).next(t * 1000).value;
const order = stagger(0.12, { from: "center" });
const ease = cubicBezier(0.22, 1, 0.36, 1);
const bg = mix("#F4F6FB", "#0B1124");
const sweep = interpolate([0, 0.6, 1], [-200, 40, 0], { ease: [ease, backOut] });

export const MotionDemo: React.FC = () => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const dark = Math.min(1, Math.max(0, (t - 2.2) / 0.8));
  return (
    <AbsoluteFill style={{ background: bg(ease(dark)), alignItems: "center", justifyContent: "center", gap: 36, fontFamily: "sans-serif" }}>
      {ITEMS.map((s, i) => {
        const local = t - 0.2 - order(i, ITEMS.length);
        const y = springAt(local, 160, 0), o = Math.min(1, Math.max(0, local / 0.25));
        return (
          <div key={s} style={{ transform: `translateY(${y}px) translateX(${sweep(Math.min(1, Math.max(0, local / 0.9)))}px)`, opacity: o,
            padding: "28px 60px", borderRadius: 30, background: "#2B63FF", color: "#fff", fontSize: 64, fontWeight: 800 }}>{s}</div>
        );
      })}
    </AbsoluteFill>
  );
};
