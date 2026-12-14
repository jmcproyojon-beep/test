# KOI Thé: video prompts for scroll animation

Scroll animation works best when the video is easy to "scrub": the site shows one frame per scroll position, so the video must play smoothly both forwards and backwards.

Before you write anything, follow these rules for every clip (Google Flow / Veo):

- **One continuous shot, no cuts**, 8 seconds.
- **Camera locked off** (tripod), or one slow, steady move.
- **Same dark background** in every clip: deep charcoal #111111 with warm amber rim light. Then all clips join together without a visible seam.
- **No text, no captions, no people's faces**, and no music needed. The site plays the video silently.
- Make each clip twice: **16:9** for desktop and **9:16** for mobile.
- Attach `src/assets/koi-mark.png` and one of your product photos (for example `product-black-tea-macchiato.png`) as **reference images**. That keeps the cup and logo the same in every clip.
- Where a prompt says *start frame* or *end frame*, use Flow's "Frames to video": upload that image as the first or last frame. This is how two clips join exactly.

Copy each prompt as it is. Base description used in every prompt:

> a clear plastic KOI Thé takeaway cup with a glossy yellow sealed lid, a black straw and a square yellow KOI Thé logo sticker on the front, cold condensation droplets on the cup, photorealistic product commercial, 85mm lens, shallow depth of field, deep charcoal background #111111, warm amber rim light from behind, soft top light, high detail, smooth slow motion

---

## 1. `scroll-01-hero-fill.mp4` — the cup fills up (home page, first scroll)

Start frame: an empty cup (make one with the image prompt below, or the first frame of a test run).

```
Locked-off front shot of an empty clear plastic KOI Thé takeaway cup with a square yellow KOI Thé logo sticker, standing in the center on a deep charcoal background #111111, warm amber rim light. Golden tapioca pearls drop into the bottom of the cup, then a thick stream of dark espresso pours in from above and the cup slowly fills, the espresso swirls into cold milk and forms soft brown-to-cream layers, ice cubes drop in one by one, the cup fills to the top. The camera does not move. Photorealistic coffee commercial, smooth slow motion, 8 seconds, no text, no hands.
```

Image prompt for the empty start frame:

```
Empty clear plastic KOI Thé takeaway cup with no lid, square yellow KOI Thé logo sticker on the front, standing centered on a deep charcoal background #111111, warm amber rim light, front view at eye level, photorealistic product photo, 85mm lens.
```

## 2. `scroll-02-cream-lid.mp4` — cream cap, lid and straw go on

Start frame: the last frame of clip 1.

```
Locked-off front shot of a clear plastic KOI Thé cup full of iced coffee with milk layers. A thick white salted cream cap is poured slowly on top and settles in a smooth layer, then a glossy yellow lid is lowered and sealed onto the cup from above, then a black straw slides down and pierces the lid. The camera does not move. Deep charcoal background #111111, warm amber rim light, photorealistic coffee commercial, smooth slow motion, 8 seconds, no text, no hands.
```

## 3. `scroll-03-exploded.mp4` — exploded view (layers come apart)

Start frame: the last frame of clip 2 (the finished cup). Scroll forwards and the parts come apart; scroll back and they go back together, so you only need one clip.

```
Locked-off front shot of a finished KOI Thé iced coffee in a clear plastic cup with a yellow lid and black straw. The cup slowly separates into floating layers stacked vertically like a product exploded-view diagram: the straw rises to the top, the yellow lid lifts above, the white cream cap floats below it, then the ice cubes, then the coffee and milk liquid as a floating layered column, then the golden tapioca pearls, and the empty clear cup sinks to the bottom. Every part hangs in the air, perfectly aligned on one vertical axis, rotating very slightly. Deep charcoal background #111111, warm amber rim light, photorealistic, smooth slow motion, 8 seconds, no text.
```

## 4. `scroll-04-turntable.mp4` — 360° turn (product page / drink names)

Make one per drink if you want. Attach that drink's product photo as reference.

```
Locked-off camera, a finished KOI Thé iced coffee in a clear plastic cup with a glossy yellow lid, black straw and yellow KOI Thé logo sticker rotates a full 360 degrees on an invisible turntable at a constant slow speed, ending exactly where it started. Condensation droplets catch the light, the coffee and milk layers stay still inside. Deep charcoal background #111111, warm amber rim light, photorealistic product commercial, 8 seconds, seamless loop, no text.
```

## 5. `scroll-05-slide-aside.mp4` — the cup moves aside (before the drink names)

Start frame: the last frame of clip 2. End frame: the same cup on the right third of the frame.

```
Locked-off wide shot, a finished KOI Thé iced coffee with a yellow lid and black straw stands in the center on a deep charcoal background #111111, then glides smoothly to the right third of the frame and turns slightly towards the camera, leaving empty dark space on the left. Warm amber rim light, photorealistic, smooth slow motion, 8 seconds, no text.
```

## 6. `scroll-06-beans-burst.mp4` — coffee beans float (hero background)

```
Locked-off shot, dozens of glossy dark roasted coffee beans and a few golden tapioca pearls float and slowly drift outward from the center toward the edges of the frame in zero gravity, tumbling gently, deep charcoal background #111111, warm amber rim light, shallow depth of field with some beans blurred in the foreground, photorealistic macro, smooth slow motion, 8 seconds, no text.
```

## 7. `scroll-07-cream-macro.mp4` — macro transition between sections

```
Extreme macro, locked-off camera, cold white cream slowly cascades into dark iced cold brew inside a clear cup, forming soft swirling clouds and ribbons of brown and white, tiny bubbles rise, warm amber backlight, deep charcoal surroundings, photorealistic, ultra smooth slow motion, 8 seconds, no text.
```

## 8. `scroll-08-store-dusk.mp4` — Stores page header

```
Locked-off wide shot of a modern premium coffee shop front with floor-to-ceiling glass and warm yellow interior light, a small yellow KOI Thé sign beside the door, on a tree-lined Dhaka street. Time-lapse from late afternoon to blue hour: the sky darkens, the shop lights glow brighter, soft car light trails pass in the foreground. Photorealistic, 8 seconds, no text, no readable faces.
```

---

## After you make the videos

Put them in a folder named `videos/` next to `index.html`, using the names above, and send them to me. I'll then:

1. Cut each video into still frames (WebP, about 120–150 per clip, around 4–8 MB in total).
2. Draw the frame for the current scroll position on a canvas. This plays smoothly both forwards and backwards, which a plain `<video>` tag doesn't.
3. Keep the live 3D cup as the fallback, so the site still works if the frames haven't loaded.

The most important clips are **1, 3 and 5**. Those three alone are enough to rebuild the whole home-page scroll story from video.
