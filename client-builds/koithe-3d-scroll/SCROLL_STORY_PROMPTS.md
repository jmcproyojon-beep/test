# KOI Thé: "scroll story" website. How the reference sites work, plus prompts

## What the two reference videos show

Both references are concept coffee websites, filmed on a laptop on a wooden desk. They work the same way:

| | Reference 1 (POUR / PLAY) | Reference 2 (WAKE THE BEANS) |
|---|---|---|
| Story | Grind → Pour → Sip → Shop | Beans → Brew → Bloom → Latte → Shop |
| Look | cream background, terracotta and brown, retro display serif | cream background, dark brown, tall editorial serif |
| Signature effect | the grinder **explodes** into parts, then ground coffee falls into the next section | beans split open and fall, the stream flows down into the next section |

Five techniques make it feel "seamless":

1. **One continuous flow from top to bottom.** Whatever leaves the bottom of one section (beans, grounds, a coffee stream) enters the top of the next. Every section joins to the next on the same vertical line, like a match cut.
2. **The video is scrubbed by scroll, not played.** Each clip becomes about 120 still frames drawn on a canvas, so scrolling forwards or backwards moves the frames.
3. **The video background is exactly the page colour.** The object seems to float on the website, with no visible box.
4. **Giant type behind and around the object** (GRIND, POUR, SIP, WAKE THE BEANS). The words slide and split as you scroll.
5. **The shop section at the end:** the hero cup in the centre with small product cards (Origin, Roast, Flavor) floating around it. These cards are HTML, not video.

## What we need to build this for KOI

| Step | Who | What |
|---|---|---|
| 1 | you | Make the start/end images and the 5 clips below in Google Flow (Nano Banana for images, Veo for video). Download the best take of each, 16:9 at 1080p. |
| 2 | you | Send me the clips. |
| 3 | me | Cut each clip into WebP frames and match its background exactly to the page colour. |
| 4 | me | Build the site: sticky sections, scroll-scrubbed canvas, smooth scrolling, giant split type, floating product cards, mobile layout. The current menu, product, stores, blog and cart pages all stay. |
| 5 | me | Record the finished site scrolling, and put that recording onto a laptop-on-desk shot. That gives you a presentation video for the client, like the references. |

**The one rule that matters:** every image and clip uses **the same plain, seamless, warm off-white background (#F4EEE4), evenly lit, with no table, no horizon and no shadow edge**. Only then does the video melt into the web page. Never let the AI add a table or a room.

KOI colour plan for this light version: background #F4EEE4, text near-black #111111, KOI yellow #FDDA36 for accents and buttons, coffee browns in the footage.

Reuse this **base style** in every prompt:

> photorealistic high-end coffee commercial, product floating on a plain seamless warm off-white background #F4EEE4, even soft studio light, very soft shadow, no table, no surface, no horizon, no text, no hands, no people, centered composition, sharp focus, 4K detail

Attach `koi-mark.png` and one of your KOI cup photos as reference images whenever a KOI cup appears.

---

## Clip 1: WAKE THE BEANS (hero)

**Start image (Nano Banana):**
```
A single large glossy roasted coffee bean floating in the upper centre of the frame, slightly tilted, on a plain seamless warm off-white background #F4EEE4, photorealistic high-end coffee commercial, even soft studio light, no table, no text, 16:9.
```
**End image:**
```
Freshly ground coffee falling in a narrow vertical stream down the centre of the frame and leaving through the bottom edge, a few whole roasted coffee beans tumbling beside it, plain seamless warm off-white background #F4EEE4, photorealistic, no table, no text, 16:9.
```
**Video (Veo, frames to video, 8s):**
```
Locked-off camera. A large roasted coffee bean floating in the upper centre slowly splits in two halves, and a shower of smaller roasted beans bursts out and falls downward; the beans break apart into fine ground coffee that falls in a narrow vertical stream down the centre and leaves through the bottom edge of the frame. Plain seamless warm off-white background #F4EEE4, photorealistic high-end coffee commercial, even soft light, smooth slow motion, no text, no table.
```

## Clip 2: BREW (espresso into the KOI cup)

**Start image:** a stream of ground coffee entering from the top edge (the same as clip 1's end, but entering from the top).
```
A narrow vertical stream of ground coffee entering from the top edge of the frame, falling into a clear plastic KOI Thé takeaway cup with a square yellow KOI Thé logo sticker standing at the bottom centre, half filled with ice cubes and cold milk, plain seamless warm off-white background #F4EEE4, photorealistic, no table, 16:9.
```
**Video (8s):**
```
Locked-off camera. The falling stream of ground coffee turns into a glossy stream of dark espresso pouring from the top of the frame into a clear plastic KOI Thé cup with a yellow logo sticker, full of ice and cold milk; the espresso swirls into the milk creating brown and cream marbling, and the cup slowly fills to the top. Plain seamless warm off-white background #F4EEE4, photorealistic coffee commercial, smooth slow motion, no text, no hands, no table.
```

## Clip 3: LAYERS (exploded KOI cup, the signature moment)

**Start image:** the full cup from the end of clip 2, with a yellow lid and black straw added.
**End image:**
```
Exploded-view product shot of a KOI Thé iced coffee: from top to bottom, floating and perfectly aligned on one vertical axis with gaps between them, a black straw, a glossy yellow sealed lid, a white salted cream cap disc, ice cubes, a floating column of layered coffee and milk, golden tapioca pearls, and the empty clear plastic cup with a yellow KOI Thé logo sticker. Plain seamless warm off-white background #F4EEE4, photorealistic, technical yet elegant, no text, 16:9.
```
**Video (frames to video, 8s):**
```
Locked-off camera. The finished KOI Thé iced coffee slowly separates into floating parts stacked on one vertical axis, like an exploded-view diagram: the straw rises, the yellow lid lifts, the cream cap floats up, the ice cubes spread apart, the layered coffee column hangs in the air, the golden pearls sink and the empty cup drops lower. Each part rotates very slightly. Plain seamless warm off-white background #F4EEE4, photorealistic, smooth slow motion, no text, no table.
```

## Clip 4: SWIRL (the cream and coffee ribbon)

```
Locked-off camera. A twisting ribbon of dark coffee and white cream spirals down from the top edge of the frame in slow motion, with small splashes and droplets flying off, and lands in a clear plastic KOI Thé cup with a yellow logo sticker at the bottom centre, forming a thick white cream cap on top of the iced coffee. Plain seamless warm off-white background #F4EEE4, photorealistic high-end coffee commercial, ultra smooth slow motion, no text, no table.
```

## Clip 5: FIND YOUR CUP (shop hero, slow loop)

```
Locked-off camera, a finished KOI Thé iced coffee with a glossy yellow lid, black straw and square yellow KOI Thé logo sticker standing in the centre, condensation droplets slowly running down the cup, a few coffee beans and golden pearls floating gently around it in zero gravity, plain seamless warm off-white background #F4EEE4, photorealistic, subtle slow motion, seamless loop, 8 seconds, no text.
```

---

## Tips for Flow

- Make 2–4 takes of each clip and pick the one where **the object enters and leaves straight down the centre**. That is what lets the sections join.
- If the AI adds a table or a shadow line, add "floating in empty space, no ground" and try again.
- Don't generate the website's words in the video. All the type (WAKE THE BEANS, LET IT BLOOM and so on) is real HTML, so it stays sharp and can animate.
- You don't need to make the laptop video. Making the laptop presentation (step 5) is my job: AI video garbles text on a laptop screen, so a real recording of the site placed on a laptop looks far better.
