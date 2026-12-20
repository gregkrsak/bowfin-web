# bowfin-web

Static website for **Bowfin** (`bowfin-lang.com`) — *Systems programming you can reason about.*

Zero frameworks, zero Node build chain, zero external runtime JavaScript, and zero third-party font CDNs. Everything here is plain static HTML, precompiled CSS, vanilla JS, self-hosted WOFF2 fonts, and canonical assets.

## Repository layout

- `index.html` — Single-page site with four views (**Home**, **Start in 5 Min**, **From Rust**, **Roadmap**)
- `404.html` — Branded Smoked Bowfin (`404 BRAND`) page for unknown paths on GitHub Pages
- `styles.css` — Precompiled utility CSS + self-hosted `@font-face` declarations + Bowfin Direction 2 (*Depth Current*) theme
- `app.js` — Interactive `examples/battery.bow` explorer, live `bowfin verify` simulator, OS switcher, canonical/alias spelling toggle, URL hash routing, and 8-target roadmap inspector
- `assets/` — Canonical transparent Bowfin fish cutouts, sunlit Depth Current hero backdrop, `guarantee-boundaries.svg` and `guarantee-boundaries-mobile.svg`, self-hosted variable WOFF2 fonts (`assets/fonts/` with `SIL OFL-1.1` license in `assets/fonts/OFL.txt`), Smoked Bowfin 404 art, favicons, and `og-card.jpg` social preview
- `.nojekyll` — Tells GitHub Pages to serve files directly without Jekyll processing

## Deploy to GitHub Pages (3 steps)

### 1. Push to `gregkrsak/bowfin-web`

```sh
git init -b prod
git add .
git commit -m "Initial Bowfin website (Direction 2 — Depth Current)"
git remote add origin https://github.com/gregkrsak/bowfin-web.git
git push -u origin prod
```

### 2. Enable GitHub Pages (staging check first)

1. Open **Settings → Pages** in `gregkrsak/bowfin-web`.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select `prod` and `/ (root)`, and click **Save**.
3. Wait ~30 seconds and preview the live site at `https://gregkrsak.github.io/bowfin-web/`.

### 3. Connect `bowfin-lang.com` when ready

1. At your DNS provider for `bowfin-lang.com`, point the apex (`@`) with GitHub Pages `A` records (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and `www` as a `CNAME` to `gregkrsak.github.io`.
2. In **Settings → Pages → Custom domain**, enter `bowfin-lang.com` and click **Save** (GitHub automatically commits the `CNAME` file for you).
3. Once DNS verifies, check **Enforce HTTPS**.

## Local preview

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## License

`Apache-2.0 WITH LLVM-exception` (matching [gregkrsak/bowfin](https://github.com/gregkrsak/bowfin)). Self-hosted `Inter` and `JetBrains Mono` font binaries under `assets/fonts/` are licensed under `SIL OFL-1.1` (see `assets/fonts/OFL.txt`).
