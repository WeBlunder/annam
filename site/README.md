# ANNAM — concept home page

A sample e-commerce home page for **ANNAM Organics** ("Eat Natural, Live Natural"), made as a pitch.

- 3D hero (Three.js): a gold bowl with fennel, sesame, dill and carom seeds swirling above it, which pour into the bowl as you scroll
- Shop by category, bestsellers with working filter tabs and add-to-cart
- An animated look at Sortex optical cleaning
- Heritage ("Since 1981"), value and bulk packs, everyday uses, newsletter and footer

## Run it locally

The 3D scene uses ES modules, so open it through a local server rather than by double-clicking:

```
python -m http.server 5173
```

Then visit http://localhost:5173. An internet connection is needed for the fonts and the Three.js library.

## Files

- `index.html` — page markup
- `styles.css` — brand styles and layout
- `scene.js` — the 3D hero
- `main.js` — interactions and the Sortex animation
- `assets/` — product images (WebP)

*Concept page for review. Prices are taken from current listings, and the Sortex counters are illustrative.*
