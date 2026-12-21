# SHIDAZONE — Homepage (v1)

The SHIDAZONE homepage with a light theme and a bold/light font pairing
(similar to an iPhone keyboard). No build step — just three static files:

```
index.html   Page structure
style.css    All styles (light theme, 390px mobile layout)
script.js    Network data and interactions
```

## Run

Open `index.html` in a browser, or serve it with a simple static server:

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

Then open `http://localhost:8000`.

## Current features

- **Four networks on the sides:** ETH (Ethereum), AVAX (Avalanche), SHIDO (Shido), POL
- **Blue tick** on the selected network; the stats in the middle always show that network's data
- **The 4th circle (POL) is expandable:** tapping the `+` badge next to it opens the "More networks" strip, where more networks (BNB, SOL, ARB and +12) can be added/selected
- **Search:** `⌘K` / `Ctrl+K` and the magnifier icon at the top focus the search bar
- **Quick actions:** Swap, Staking, Bridge, DeFi Hub and TX Explorer
- **Bottom arc navigation** with the **anchor ⚓ logo** in the center and PRO / Lite mode buttons in the corners (switchable)
- **Square category tiles (variant 3):** tapping any arc icon (Community / Trade / Orders / AI / Analysis / Search, and Profile when the arc is closed) hides everything from below the search bar down to the arc and shows that section's options as equal square tiles in a two-column grid (an odd last tile spans both columns) — except Profile, which has its own rectangular panel (below). The search bar and the arc stay in place; tapping another icon replaces the tiles, and tapping the same icon again brings the normal middle content back. Only the center logo opens/closes the arc.
- **Light/dark theme:** the **Theme** button in the Profile panel switches the whole page between Light and Dark, and the choice is stored in the browser (localStorage key `sz-theme`). The person button at the top (**👤**, replacing DOJO) also opens the Profile panel.
- **Floating robot 🤖:** the robot button at the side of the page can be **dragged** anywhere (its position is saved). It is reserved for a separate purpose — tapping it does **NOT** open the AI section; its action will be defined later by the project owner.
- **Network RPC status:** Ethereum, Avalanche, Polygon, BNB Chain, Solana, and Arbitrum use public RPC endpoints with live status and copy controls. Shido is marked as requiring an official RPC endpoint until one is configured.
- **Live market data:** price, 24-hour change, market cap, and volume come from CoinGecko; chain TVL comes from DeFiLlama. Values refresh every 60 seconds, and the chart uses CoinGecko's 7-day sparkline. Shido's price and volume are available, but CoinGecko currently provides no 24-hour change or market cap for it.
- **Live transactions:** the TX Explorer loads the latest confirmed transactions from each network that has an RPC, refreshes every 15 seconds, and links each result to that chain's block explorer. Paste a full EVM transaction hash to search configured EVM networks, or a Solana signature to load its details. Shido remains unavailable until its RPC is configured; the "+12" network placeholder does not yet identify individual chains.
- **Profile panel (rectangular, not bubbles):** the Profile icon in the closed arc state opens a panel with raised rectangular boxes: a circular avatar with a **camera icon in the middle** at the top, then **Name** and **Domain** fields, then **Wallet Connect / Plans / Portfolio / Settings**, and in the bottom row **Theme** in the bottom-left corner and **Google** in the bottom-right corner. Each control is currently a placeholder for its own real action, to be wired up in the next steps.
- **Arc open/close via the center logo:** the first press on the logo while you are away from the homepage (tiles open, or arc closed) returns you to the **homepage** (tiles closed, arc open, stats and buttons back). Pressing the logo while on the homepage closes the circles: only three circles remain (**Ai** | logo | **Profile**) and the Swap etc. buttons are replaced by the **selected network's chart**. Pressing the logo again from there lands back on the homepage. Chart and stats update with the selected network (chart data is currently sample data, in `script.js` under `NETWORK_CHARTS`).

## Network data

All numbers are samples and live in `script.js` inside the `NETWORKS` object.
For each network, just change these values:

```js
eth: { name: "Ethereum", price: "$3,842", priceDecimals: ".10", change: "▲ 2.4% · 24h", tvl: "$48.2", tvlSuffix: "B", mc: "$462", mcSuffix: "B", vol: "$18.4", volSuffix: "B" }
```

In the next step these sample values can be replaced with real API data.

## Uploading to GitHub

1. Create a new repository (e.g. `SHIDAZONE`).
2. Upload all three files (`index.html`, `style.css`, `script.js`) and this README to the repository root.

Or from the command line:

```bash
git init
git add .
git commit -m "SHIDAZONE homepage v1"
git branch -M main
git remote add origin https://github.com/onchaing/SHIDAZONE.git
git push -u origin main
```

> To enable GitHub Pages: go to the repository settings, then Pages, and select the `main` branch.

## Next steps (suggested)

- [ ] Connect real network data via API
- [ ] Swap / Staking / Bridge / TX Explorer pages
- [ ] Real token and transaction search
- [ ] Fully working PRO and Lite modes
