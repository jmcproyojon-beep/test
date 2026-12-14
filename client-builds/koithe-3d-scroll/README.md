# KOI Thé Bangladesh: scroll-story website (concept demo)

This is a pitch demo for koithebd.com. Open `dist/index.html` in any browser, but keep the `dist/media/` folder next to it: the scroll frames load from there.

## Pages
- **Home** (`#/`): a scroll story built from five generated clips. Each clip is cut into 120 WebP frames, drawn on a canvas and moved by scroll, so scrolling back plays it backwards.
  1. **Wake the beans**: the bean cracks open into falling grounds.
  2. **Espresso meets cold milk**: espresso pours into the KOI cup.
  3. **Seven layers**: an exploded view of the cup, with callouts.
  4. **Cream first**: the coffee-and-cream swirl.
  5. **The menu**: a horizontal track of drinks that moves as you scroll.
  6. **Find your cup**: a looping video with option cards floating around it.
  7. **Stores**, then the closing band and the footer.
- **Menu** (`#/menu`): 14 coffee drinks, filter chips, search, quick add.
- **Product** (`#/product/<slug>`):
  - The cup "pours" in from the bottom, then floats, catches a light sweep and tilts with the pointer. Beans and pearls float around it.
  - Two scroll sections follow: "Made to order" (the brew clip, or the swirl clip for cream cold brews) and "What's inside" (the exploded view).
- **Stores** (`#/stores`) and **Journal** (`#/blog`, `#/blog/<slug>`).
- Cart drawer and demo checkout.

The whole site scrolls smoothly with Lenis and GSAP ScrollTrigger. Visitors who set their system to reduced motion get normal scrolling instead.

## How the video sits on the page
- **One background colour.** Each clip's background was colour-matched to the page colour `#F0EBE2`, so the video blends into the page.
- **Text behind objects.** The canvas uses `mix-blend-mode: multiply` over a white layer. The giant light-coloured words (yellow and tan) show on the background but vanish behind darker objects (beans, coffee, the cup), so they read as sitting behind them.

## Edit and rebuild
```
npm install
node build.mjs        # writes dist/index.html (media/ is already in dist)
node shot2.cjs        # screenshots of the home scroll story
```
Source files:
- `src/story.js`: the frame-sequence player
- `src/home.js`: the home page
- `src/site.js`: the other pages, router and cart
- `src/data.js`: menu, stores and articles
- `src/index.html`: layout and CSS

Menu items, prices and articles are example content for the demo.
