# KOI Thé demo: image prompts

The site already works without any photos. Every image below is optional. When a file exists, the site
shows the photo in place of the drawn illustration automatically.

**How to add them:** create the image, name it exactly as listed, and put it in the `images/` folder next to `dist/index.html`:

```
dist/
  index.html
  images/
    product-golden-bubble-milk-tea.png
    blog-golden-bubble-101.jpg
    store-gulshan.jpg
    ...
```

**Tool tip (Google Flow / Gemini / Nano Banana, Midjourney, etc.):** attach `src/assets/koi-mark.png` (the KOI cup logo)
as a reference image with every product prompt, so the cup branding comes out right.
Fix any spelling of "KOI Thé" on the cup by hand afterwards if needed.

Brand look for every image: KOI yellow `#FDDA36`, black `#111111`, white. Dark, warm, premium café mood.

---

## 1. Product photos (16): `images/product-<slug>.png`

Square 1:1, 1600×1600, **transparent background (PNG)** or a plain very dark background.

**Base prompt** (replace `[DRINK]` with the line from the table):

> Photorealistic studio product photo of a single iced drink in a clear plastic bubble tea cup, [DRINK].
> The top is sealed with a glossy bright yellow (#FDDA36) film printed with a black minimalist cup logo,
> a thick matte black straw pierces the seal at a slight angle. A yellow rectangular sticker with the black KOI Thé
> cup logo on the front of the cup. Cold condensation droplets on the outside of the cup, visible ice cubes,
> realistic liquid layering and light refraction. Front three-quarter view, centered, soft warm rim light from behind,
> soft key light from the front left, subtle reflection. Isolated on a transparent background, no text other than the logo,
> commercial beverage photography, 85mm, f/8, ultra sharp.

| File | [DRINK] |
|---|---|
| product-golden-bubble-milk-tea.png | creamy caramel-brown milk tea with a thick layer of glossy golden-amber tapioca pearls at the bottom |
| product-black-milk-tea.png | smooth medium-brown black milk tea, no pearls |
| product-oolong-milk-tea.png | toasty light-brown oolong milk tea with golden-amber tapioca pearls at the bottom |
| product-earl-grey-milk-tea.png | pale beige Earl Grey milk tea |
| product-black-tea-macchiato.png | dark amber black tea topped with a thick 3 cm layer of white cream foam, clear separation between layers |
| product-green-tea-macchiato.png | golden green tea topped with a thick layer of white cream foam |
| product-oolong-macchiato.png | deep reddish-brown oolong tea topped with a thick layer of white cream foam |
| product-matcha-macchiato.png | vivid green matcha topped with a thick layer of white cream foam |
| product-passion-fruit-green-tea.png | bright golden-yellow passion fruit green tea with visible passion fruit seeds and a lemon slice |
| product-lemon-green-tea.png | pale yellow lemon green tea with lemon slices |
| product-lychee-black-tea.png | amber-orange lychee black tea with whole peeled lychees |
| product-peach-oolong.png | peach-orange iced oolong with peach slices |
| product-mango-yogurt-green-tea.png | creamy mango-yellow yogurt drink with golden tapioca pearls |
| product-strawberry-yogurt.png | pink strawberry yogurt drink with strawberry pieces |
| product-yogurt-green-tea.png | creamy pale yellow-white yogurt green tea |
| product-passion-fruit-yogurt.png | creamy golden passion fruit yogurt with seeds and golden tapioca pearls |

---

## 2. Journal covers (6): `images/blog-<slug>.jpg`

Landscape 16:11, 1600×1100, JPG.

| File | Prompt |
|---|---|
| blog-golden-bubble-101.jpg | Extreme macro photo of glossy golden-amber tapioca pearls being scooped with a steel ladle from a pot, steam, warm golden light, dark background, shallow depth of field, food photography |
| blog-sugar-ice-guide.jpg | Top-down flat lay on a black surface: five clear cups of iced tea in a row with increasing ice, small bowls of sugar syrup, a bright yellow (#FDDA36) card, minimal editorial styling |
| blog-how-to-drink-macchiato.jpg | Close-up of a hand tilting a clear cup of dark tea topped with thick white cream foam, sipping from the rim without a straw, warm café background bokeh, cinematic |
| blog-tea-master-training.jpg | Barista in a black apron and yellow accents shaking a cocktail shaker behind a modern bubble tea bar, motion blur on the shaker, warm industrial lighting, documentary style |
| blog-dhaka-five-stores.jpg | Evening street photo of a modern bubble tea shop front in Gulshan, Dhaka, glowing yellow-lit interior, people with drinks outside, rickshaw light trails, cinematic |
| blog-monthly-campaigns.jpg | Group of young friends in Dhaka cheering while watching football together, holding clear bubble tea cups with yellow lids, warm lighting, candid lifestyle photo |

---

## 3. Store photos (5): `images/store-<id>.jpg`

Landscape 16:9, 1600×900, JPG. Best: real photos of each store. If you generate them, use:

> Photorealistic interior of a modern premium bubble tea café, black and warm wood finishes with bright yellow (#FDDA36)
> accents, illuminated menu boards, a long counter with tea brewing equipment, pendant lights, a few customers,
> [AREA DETAIL], wide angle, warm evening light, architectural photography.

| File | [AREA DETAIL] |
|---|---|
| store-gulshan.jpg | large flagship space on a ground floor with floor-to-ceiling glass facing a busy avenue |
| store-banani.jpg | compact shop inside a contemporary building lobby, lunchtime crowd |
| store-dhanmondi.jpg | ground-floor shop with students at small tables after class |
| store-centrepoint.jpg | counter inside a food court with communal seating |
| store-uttara.jpg | corner shop with outdoor seating under trees |
