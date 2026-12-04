---
name: motion
description: Animate with Motion (motion.dev, formerly Framer Motion; npm `motion`, v15) - React components (motion.div, variants, AnimatePresence, layout and shared-layout animations, gestures, scroll, useScroll/useTransform/useSpring/useAnimate), plain JS and HTML pages (animate, timeline sequences, stagger, scroll, inView, hover, press, pinch, animateLayout, arc paths), and its pure math (spring, cubicBezier, interpolate, mix, stagger, transform) for code-made videos. Use when a web page, app, landing page or HTML/Remotion film needs springs, eased tweens, staggers, enter/exit, layout or scroll animation, or when the user names Motion, Framer Motion, motion/react or motion.dev. Includes how to drive Motion frame-exactly inside Remotion and in seek-by-time HTML films.
---

# Motion (motion.dev) — v15

Installed in this repo: `remotion-composer` has `motion@15.0.1` (`npm install motion` elsewhere). One package, several
entry points: `motion` (plain JS / DOM + the pure math), `motion/react` (React), `motion/react-m` + `LazyMotion` (small
bundles), `motion/mini` (2.5 kb WAAPI-only `animate`). `framer-motion` is the same library under its old name; write
new code against `motion` / `motion/react`. The older `.claude/skills/framer-motion` skill has Disney-principle recipes
in the same API.

## First: where is it animating?

| context | use | why |
|---|---|---|
| a live web page / React app | `motion/react` components and hooks, or `animate` from `motion` | Motion's own clock (rAF + WAAPI) is right here |
| **Remotion** (`useCurrentFrame`) | Motion's **pure functions** of time: `spring(...).next(ms)`, `cubicBezier`, `interpolate`, `mix`, `stagger`, `transform` | Remotion renders frames out of order in parallel tabs: every value must be a function of the frame alone. Never `motion.div animate=`, `useAnimate` or `animate()` in a Remotion comp: they run on wall-clock time and render differently per tab |
| an HTML film captured by seeking (cinecode, HyperFrames, any `window.seek(t)`) | build ONE paused timeline with `animate([...], { autoplay: false })`, then set `tl.time = t` (seconds) on every seek | seeking is exact both forward and backward (verified below) |
| a loop you own (WebXR, a custom renderer) | `MotionGlobalConfig.useManualTiming = true`, then `processFrame(ms)` each frame | v14.6+; with manual timing Motion also runs would-be-WAAPI values in JS so they follow your clock (not `motion/mini`, view transitions, or colours only the browser can mix such as `oklch()`) |

## Remotion pattern (verified: `remotion-composer/src/motiondemo/`)

```tsx
import { spring, interpolate, stagger, cubicBezier, mix, backOut } from "motion";
const springAt = (t: number, from: number, to: number, o = { visualDuration: 0.6, bounce: 0.35 }) =>
  t <= 0 ? from : spring({ keyframes: [from, to], ...o }).next(t * 1000).value;   // t in seconds since the move began
const order = stagger(0.12, { from: "center" });           // (index, total) -> delay in s
const ease = cubicBezier(0.22, 1, 0.36, 1);                 // (p 0..1) -> eased p
const bg = mix("#F4F6FB", "#0B1124");                       // colours, numbers, "10px 20px" strings, arrays
const sweep = interpolate([0, 0.6, 1], [-200, 40, 0], { ease: [ease, backOut] }); // piecewise, eased per segment

const t = useCurrentFrame() / fps;
const local = t - 0.2 - order(i, items.length);
style = { transform: `translateY(${springAt(local, 160, 0)}px) translateX(${sweep(clamp01(local / 0.9))}px)`, background: bg(ease(p)) };
```
Measured: `spring({keyframes:[0,100], visualDuration:0.5, bounce:0.35})` gives 33.6 at 100 ms, 93.2 at 250, 104.3 at
500 (overshoot), exactly 100 and `done` at 800 ms. `stagger(0.08, {from:"center"})` over 5 items: 0.16, 0.08, 0, 0.08,
0.16. `interpolate` clamps outside its input range by default (`{ clamp: false }` to extrapolate). Make the generator
once per move if you call it thousands of times (it is cheap, but `useMemo` / module scope is cleaner).

`spring` options: `visualDuration` + `bounce` (0 = no overshoot, 0.2-0.4 lively, design-friendly; `visualDuration` is
when it *looks* arrived, the tail settles after), or physics `stiffness` / `damping` / `mass` / `velocity`;
`restDelta` / `restSpeed` decide `done`.

## Seekable HTML film pattern (verified in Chromium)

```html
<script src="motion.js"></script>   <!-- node_modules/motion/dist/motion.js: UMD, global window.Motion -->
<script>
const { animate, stagger } = Motion;
const tl = animate([
  [".card", { y: [80, 0], opacity: [0, 1] }, { duration: 0.6, delay: stagger(0.08), ease: [0.22, 1, 0.36, 1] }],
  ["#logo", { scale: [0.8, 1] }, { type: "spring", visualDuration: 0.5, bounce: 0.3, at: "+0.2" }],
], { autoplay: false });
window.seek = (t) => { tl.time = t; };   // seconds; tl.duration is the whole length
</script>
```
Test: x 0→400 over 1 s then a rotate spring: `tl.time = 0.5` gives translateX 200, `1.0` gives 400, back to `0.5`
gives 200 again; `tl.duration` 1.8. Wait one rAF after seeking before you screenshot.

## React API (motion/react)

```tsx
import { motion, AnimatePresence, LayoutGroup, MotionConfig, useScroll, useTransform, useSpring, useInView, useAnimate, useReducedMotion } from "motion/react";

<motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
  transition={{ type: "spring", visualDuration: 0.4, bounce: 0.25 }}
  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.4 }} />
```
- **Values**: `x y z scale rotate skew` (independent transforms), `opacity`, colours, `width/height` (prefer `layout`),
  CSS variables, SVG `pathLength` (0-1 line drawing) and `cx r strokeWidth` (v15 writes these as styles). Keyframes:
  arrays, `null` = current value; `times: [0, 0.3, 1]`.
- **Transitions**: `type: "spring"` (`visualDuration`/`bounce` or `stiffness`/`damping`/`mass`), tween `duration` +
  `ease` (`"easeOut"`, `"backOut"`, `"circInOut"`, `"anticipate"`, `[x1,y1,x2,y2]`, `steps(n)`), `delay`, `repeat`
  (`Infinity`), `repeatType` (`loop` | `reverse` | `mirror`), per-value (`transition={{ opacity: { duration: 0.2 } }}`),
  `transition.out` for the transition used when leaving a state (v14.7), `mixer` for a custom mix function.
- **Variants**: `variants={{ hidden: {...}, show: { ..., transition: { delayChildren: stagger(0.05) } } }}` on the
  parent, `initial="hidden" animate="show"`; children inherit labels. `when: "beforeChildren"`.
- **Presence**: `<AnimatePresence mode="wait" | "popLayout" | "sync">` around children with stable `key`s; children
  play `exit` before unmount (v15 makes exiting elements `inert`). `usePresence` for custom exits.
- **Layout**: `layout` animates size/position changes with transforms; `layoutId` morphs between two elements (shared
  layout); `LayoutGroup` to coordinate siblings; `layoutRoot` scopes `layoutId`; `layout="position"` / `"size"`. Fix
  distortion of children with `layout` on them too; `borderRadius` and `boxShadow` are corrected.
- **Gestures**: `whileHover`, `whileTap` / `tap` prop and `onTap`, `whileFocus`, `drag` (`"x"`, constraints as a ref or
  box, `dragElastic`, `dragSnapToOrigin`, `onDragEnd`), `Reorder.Group` / `Reorder.Item` (keyboard reorder built in).
- **Scroll**: `const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })`, then
  `useTransform(scrollYProgress, [0, 1], [0, -200])`, `useSpring(value, { visualDuration: 0.3 })` to smooth. v14.7 adds
  `scrollXLength` / `scrollYLength`.
- **Imperative**: `const [scope, animate] = useAnimate(); animate("li", { x: 0 }, { delay: stagger(0.05) })`; hooks
  `useMotionValue`, `useMotionValueEvent`, `useTime`, `useVelocity`, `useAnimationFrame`, `useInView(ref, { once })`.
- **Bundle size**: `LazyMotion features={domAnimation}` (no layout/drag) or `domMax` with `m.div` from
  `motion/react-m`. v15 already loads `layout` and `drag` on demand.
- **Accessibility**: `<MotionConfig reducedMotion="user">` (or `useReducedMotion()`): transforms stop, opacity stays.

## Plain JS / DOM (motion)

```js
import { animate, stagger, scroll, inView, hover, press, animateLayout, arc } from "motion";
animate("li", { opacity: [0, 1], y: [20, 0] }, { delay: stagger(0.05, { startDelay: 0.2 }) });
const seq = animate([["h1", { y: [40, 0] }], ["p", { opacity: 1 }, { at: "-0.2" }], "label", [".cta", { scale: [0.9, 1] }, { at: "label" }]]);
scroll(animate(".bar", { scaleX: [0, 1] }));                    // or scroll((p) => ..., { target, offset, axis })
inView(".card", (el) => { animate(el, { opacity: 1 }); return () => animate(el, { opacity: 0 }); }, { amount: 0.5 });
hover(".btn", (el) => { const a = animate(el, { scale: 1.05 }); return () => a.stop(); });
press(".btn", (el) => () => {}, { count: 2 });                 // double press; { hold: 0.5 } long press; { repeat: 0.1 }
animateLayout(() => { list.append(item); }, { type: "spring", bounce: 0.2 });   // FLIP the DOM change
animate(el, { x: 300, y: -100 }, { duration: 0.8, path: arc({ strength: 0.5, rotate: true }) }); // move along an arc
```
Controls returned by `animate`: `.time`, `.speed`, `.duration`, `.play()`, `.pause()`, `.stop()`, `.complete()`,
`.cancel()`, `await`-able (`.then`). Sequence `at`: `"+0.2"` after the previous end, `"-0.2"` overlapping, `"<"` with
the previous start, a number (absolute s), a label name (relative label offsets since v14.7). Also: `pinch` (multitouch
pinch/rotate, v14.11), `motionValue`, `frame.render(cb)` / `cancelFrame`, `svgEffect` / `styleEffect`, `resize`.

## Pitfalls

- Remotion: no Motion clock (above). Also no `whileInView`/`useScroll` there: there is no scrolling in a render.
- Opacity and transform animations run on the compositor (WAAPI) and follow the browser's clock: a capture that fakes
  time (virtual time, screenshots after `seek`) must seek a paused timeline (`tl.time`) or use `useManualTiming`.
- v15 renders `opacity: 0` on mount as `0.001` (so the element is still painted and hydrates); don't test for exact 0.
- `x`/`y` in Motion are transforms, separate from a CSS `transform` string you set yourself on the same element: pick
  one owner per element.
- `layout` animations measure the DOM: keep the animated element's parent stable, give list items stable `key`s.
- Springs have no fixed duration unless you give `visualDuration`; in a sequence use `visualDuration` to keep timings.

## Check your work

- React / pages: run the app (`run` skill or Playwright) and screenshot at times; for scroll, scroll the page in the script.
- Remotion: render stills at the key times (`client-builds/grok-build/stills.mjs`, `ENTRY=src/<comp>/index.tsx`).
- HTML films: seek to t, wait a rAF, read `getComputedStyle(el).transform` or screenshot.
