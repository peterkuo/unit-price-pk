# Unit Price PK

A fast, offline-first unit price comparator for phones, tablets, and desktop browsers. Compare **2 to 6 products** side by side across mixed units (`ml`/`L`/`fl oz`/`pt`/`gal`, `g`/`kg`/`mg`/`oz`/`lb`/`600g catty`, `pcs`/`sheets`/`×10`/`dozen`/`×100`) and store promotions (`Buy 1 Get 1`, `Buy 2 Get 1`, `Buy 3 Get 1`, `2nd 50% off`, `% off`, or flat coupon) to spot the lowest true unit price instantly.

- **Public site (pending first GH publish):** `https://peterkuo.github.io/unit-price-pk/`
- **Public directory:** `https://peterkuo.github.io/webApps/`
- **Current status:** `v001 · Beta` (locally built and verified, pending GH Publisher single-lane release)

## Features

- Opens with a ready-to-edit 3-item example (regular bottle vs family jug vs twin pack with 2nd 50% off).
- Live in-place recalculation with zero keyboard flicker and consistent tabular numerals.
- Relative cost bars, `#1 Best` / `#1 Tie` badges, exact checkout readout (`Pay X · Get Y`), and `% saved vs 2nd / highest`.
- Save comparison snapshots locally (up to 50) with **one-click JSON backup & restore**.
- One-tap share/copy comparison summary (Web Share API with clipboard fallback).
- Undo support for clearing, removing items, switching modes, or deleting snapshots.
- Zero ads, zero tracking of user data, zero external runtime dependencies, and 18 built-in languages.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/unit-price-pk/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, prices, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

To keep a fixed snapshot, press **Ctrl+S** / **⌘S** or **? → Download offline HTML**. The saved HTML file stays on that version even when connected to the internet.

For iPhone and iPad, open in Safari → **Share** → **Add to Home Screen** → **Add**. For Android phones and tablets, open in Chrome → **⋮** → **Install** or **Add to Home screen**. Launch once online to cache the app.

## Privacy & local storage

All comparisons, saved snapshots, and language preferences stay strictly in your browser's `localStorage`. Nothing is uploaded to any server.

## Version history

Open Help (`?`) and expand **Version history** while online. `v001` is the first release, so `history/index.json` starts as `[]`.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/). All 18 localized public directory labels are filled in `tools/directory-names.json`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
