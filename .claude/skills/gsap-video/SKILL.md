---
name: gsap-video
description: Make videos, reels, title sequences and motion graphics with GSAP (v3.15.1, all plugins included locally) and render them to MP4 frame by frame. Use when a video needs kinetic text (Bangla or English), SVG line drawing, shape morphing, motion along a path, card layouts, physics bursts, counters or precisely timed beats, or when the user says "GSAP". For web pages use gsap-core, gsap-timeline and gsap-scrolltrigger instead.
---

# GSAP video

Everything works offline: `lib/` holds GSAP 3.15.1 core and 24 plugins (UMD, global names), `template/` is a working
10-second 9:16 film, and `render.mjs` turns a page into an MP4.

## Steps
1. Copy `template/` into the new film folder and fix the `../lib/` paths so that they point here. The page must stay inside this repository.
2. Set `FILM = {w, h, fps, duration}`: 1080x1920 for reels, 1920x1080 for YouTube.
3. Build **one paused master timeline**. Place tweens at absolute seconds taken from the voice or the beat, as the third argument.
4. Look at stills before rendering: `node render.mjs page.html out_dir --stills 0.3,1.5,4`
5. Seek test: `node render.mjs page.html - --check`. It compares jumping to a moment with playing up to it.
6. Render: `node render.mjs page.html film.mp4 --workers 3 --audio mix.wav`. The template took 11 s for 300 frames here.

## Rules that keep frames correct
- Only GSAP time may move things: no CSS animation or transition, no `setTimeout`, no `Date.now()`, no free-running tween outside the master timeline.
- Keep the seeded `Math.random` from the template. Each browser worker must get the same "random" values.
- Load fonts before `SplitText.create` and `Flip.getState`, because both measure the layout.
- After building, run `tl.time(duration).time(0)` once so that every start value is recorded in order.
- Several `from()` tweens on one property: give the later ones `immediateRender: false`.
- SVG scaling or rotating on a shape that also morphs: use `svgOrigin` (fixed point), not `transformOrigin: "50% 50%"`.
- Show and hide scenes with `tl.set(id, {autoAlpha})`, as `scene()` does in the template.
- Counters: tween a plain object and write the text in `onUpdate`; that is safe when seeking.
- Repeats must be finite. `repeat: -1` makes the timeline endless.

## Which tool for which effect
| Effect | Tool |
|---|---|
| Words or letters entering, masked reveal | `SplitText.create(el, {type: 'words', mask: 'words'})` + `stagger` |
| Decoding or glitch text (Latin) | `scrambleText` |
| Line, route, underline, signature drawing itself | `drawSVG` (needs a visible stroke) |
| Icon turning into another icon | `morphSVG` |
| Something travelling along a route | `motionPath` with `align` and `autoRotate` |
| Cards re-arranging | `Flip.getState` → change class → `Flip.from`, added to the timeline |
| Confetti, sparks, coins | `physics2D` |
| Impact, shake, own curve | `CustomBounce`, `CustomWiggle`, `CustomEase` |

Eases: entrances `power3.out` or `back.out(1.6)`, exits `power3.in`, camera `power2.inOut`, drift `sine.inOut`, premium `expo.out`.
Use at least three in a film, and make exits shorter than entrances.

## Bangla
- `SplitText` splits Bangla correctly by words and by letters; conjuncts such as স্ত্রী and ক্ষুদ্র stay whole (checked in this Chromium).
- Animate by word for reading speed. Letter by letter suits short titles only, since the top line breaks apart while letters move.
- Masked text needs `line-height` of about 1.25 or more, or the marks above and below are cut.
- `scrambleText` shuffles code points: use it for Latin text and digits only.

## Limits
- ScrollTrigger, ScrollSmoother, Draggable, Observer and GSDevTools are for web pages, not for rendered video.
- For heavy painted scenes (many textures, full-screen blending) draw on a canvas and let GSAP animate plain objects that the canvas code reads.
- Licence: free, commercial work included. Not allowed: a no-code visual animation builder that competes with Webflow. Keep the notices in `lib/`. https://gsap.com/standard-license

More detail: the official guides `gsap-core`, `gsap-timeline`, `gsap-plugins`, `gsap-utils`, `gsap-performance`.

## Update
`npm pack gsap@latest`, unpack it, copy `package/dist/*.min.js` into `lib/`, then run `--check` on the template.
