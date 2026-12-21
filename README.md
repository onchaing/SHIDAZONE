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

- **Nine supported networks:** Shido, Ethereum, BNB Chain, Polygon, Arbitrum, Optimism (OP), Solana, Robinhood Chain, and Bitcoin. “Binance China” is treated as BNB Chain.
- **Blue tick** on the selected network; the stats in the middle always show that network's data
- **Network picker:** Ethereum, BNB Chain, Shido, and Polygon appear around the stats; the `+` next to Polygon opens the other five supported networks. There is no placeholder network count.
- **Search:** `⌘K` / `Ctrl+K` and the magnifier icon at the top focus the search bar
- **Quick actions:** Swap, Staking, Bridge, DeFi Hub and TX Explorer
- **Bottom arc navigation** with the **anchor ⚓ logo** in the center and PRO / Lite mode buttons in the corners (switchable)
- **Square category tiles (variant 3):** tapping any arc icon (Community / Trade / Orders / AI / Analysis / Search, and Profile when the arc is closed) hides everything from below the search bar down to the arc and shows that section's options as equal square tiles in a two-column grid (an odd last tile spans both columns) — except Profile, which has its own rectangular panel (below). The search bar and the arc stay in place; tapping another icon replaces the tiles, and tapping the same icon again brings the normal middle content back. Only the center logo opens/closes the arc.
- **Light/dark theme:** the **Theme** button in the Profile panel switches the whole page between Light and Dark, and the choice is stored in the browser (localStorage key `sz-theme`). The person button at the top (**👤**, replacing DOJO) also opens the Profile panel.
- **Floating robot 🤖:** the robot button at the side of the page can be **dragged** anywhere (its position is saved). It is reserved for a separate purpose — tapping it does **NOT** open the AI section; its action will be defined later by the project owner.
- **Network status:** the seven EVM chains and Solana use public JSON-RPC endpoints; Bitcoin uses Blockstream's public read-only API. Status and endpoint copy controls follow the selected network.
- **Live market data:** prices, 24-hour change, market cap, and volume use CoinGecko; chain TVL uses DeFiLlama. Data refreshes every 30 seconds; a brief status toast appears at the top center only during refresh. Shido uses CoinGecko's native **Shido Network** asset (`shido-2`), not the separate Shido DEX or wrapped token. Until the live Shido quote loads, the requested approximate `$0.00005` native price is shown with an `Approx. native price` label.
- **Live transactions:** the TX Explorer refreshes every 15 seconds and links to the matching explorer. Shido uses ShidoScan's indexed feed, Bitcoin uses Blockstream's mempool feed, other EVM networks use RPC blocks, and Solana uses recent confirmed slots. Search accepts EVM hashes, Bitcoin transaction IDs, and Solana signatures.
- **Wallet balances:** the Profile panel's Wallet control opens a read-only balance view. Connect an injected EVM wallet, Phantom-compatible Solana wallet, or UniSat-compatible Bitcoin wallet to see native balances across the supported networks. SPL holdings and indexed EVM token holdings are shown where available; EVM ERC-20 contracts can be imported for balance checks. Wallet addresses remain in memory; no transaction signing is used.
- **Profile panel (rectangular, not bubbles):** the Profile icon in the closed arc state opens a panel with an avatar, Name and Domain fields, Wallet, Plans, Portfolio, Settings, Theme, and Google controls. Wallet opens the balance view; the other actions remain placeholders.
- **Arc open/close via the center logo:** the first press on the logo while you are away from the homepage (tiles open, or arc closed) returns you to the **homepage** (tiles closed, arc open, stats and buttons back). Pressing the logo while on the homepage closes the circles: only three circles remain (**Ai** | logo | **Profile**) and the Swap etc. buttons are replaced by the **selected network's chart**. Pressing the logo again from there lands back on the homepage. Chart and stats update with the selected network; the chart uses the live market sparkline when available.

## Network data

The supported chain IDs, RPC endpoints, tickers, explorers, and market-data identifiers are defined in `script.js` inside `NETWORKS`. Live market and transaction values are fetched at runtime; unavailable metrics are shown as unavailable rather than replaced with samples, except for the explicitly labeled approximate Shido starting price.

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

- [ ] Build the Swap / Staking / Bridge / DeFi Hub actions
- [ ] Add searchable token metadata and wallet portfolio valuation
- [ ] Fully working PRO and Lite modes
