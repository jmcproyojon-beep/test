# KOI Thé Bangladesh: 3D scroll website (concept demo)

A pitch demo for koithebd.com. Open `dist/index.html` in any browser: it is one self-contained file.

## Pages
- **Home** (`#/`): real-time Three.js scroll story. Roasted beans and Golden Bubbles orbit the KOI cup, pearls drop in,
  the base pours and fills (0 → 100%), ice, cream, the yellow KOI seal and straw drop on, then an exploded view of
  seven layers with callouts, then the cup moves aside while five drinks cycle (the 3D liquid recolours for each).
- **Menu** (`#/menu`): 16 drinks, filter chips with sliding indicator, live search, 3D-tilt cards, quick add, toppings, how-to-order.
- **Product** (`#/product/<slug>`): size, sugar, ice and toppings customizer; the cup illustration updates live; fly-to-cart.
- **Stores** (`#/stores`): animated map with pins linked to store cards, directions and call buttons.
- **Journal** (`#/blog`, `#/blog/<slug>`): featured post, category filter, articles with reading progress, newsletter form.
- Cart drawer and demo checkout (pickup or delivery, phone validation, confirmation).

## Brand
Logo and colours taken from koithebd.com: black / white / KOI yellow `#FDDA36`, Roboto + Roboto Slab.

## Edit and rebuild
```
npm install
node build.mjs        # writes dist/index.html
```
Source: `src/main.js` (3D scene), `src/site.js` (pages, cart), `src/data.js` (menu, stores, articles), `src/index.html` (layout and CSS).

Optional photos: see `IMAGE_PROMPTS.md`.

Menu items, prices and articles are example content for the demo.
