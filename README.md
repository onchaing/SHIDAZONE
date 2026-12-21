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

- **Nine supported networks:** Bitcoin (`btc`), Ethereum (`eth`), Solana (`sol`), BNB Chain (`bnb`), Polygon (`pol`), Arbitrum (`arb`), Shido (`shido`), Optimism (`op`), and Robinhood Chain (`hood`).
- **Blue tick** on the selected network; the stats in the middle always show that network's data
- **Network picker:** Ethereum, Solana, Shido, and Polygon appear around the stats; the `+` next to Polygon opens Bitcoin, BNB Chain, Arbitrum, Optimism, and Robinhood Chain.
- **Search:** `⌘K` / `Ctrl+K` and the magnifier icon at the top focus the search bar
- **Quick actions:** Swap, Staking, Bridge, DeFi Hub and TX Explorer
- **Bottom arc navigation** with the **anchor ⚓ logo** in the center and PRO / Lite mode buttons in the corners (switchable)
- **Square category tiles (variant 3):** tapping any arc icon (Community / Trade / Orders / AI / Analysis / Search, and Profile when the arc is closed) hides everything from below the search bar down to the arc and shows that section's options as equal square tiles in a two-column grid (an odd last tile spans both columns) — except Profile, which has its own rectangular panel (below). The search bar and the arc stay in place; tapping another icon replaces the tiles, and tapping the same icon again brings the normal middle content back. Only the center logo opens/closes the arc.
- **Light/dark theme:** the **Theme** button in the Profile panel switches the whole page between Light and Dark, and the choice is stored in the browser (localStorage key `sz-theme`). The person button at the top (**👤**, replacing DOJO) also opens the Profile panel.
- **Floating robot 🤖:** the robot button at the side of the page can be **dragged** anywhere (its position is saved). It is reserved for a separate purpose — tapping it does **NOT** open the AI section; its action will be defined later by the project owner.
- **Network status:** the seven EVM chains and Solana use public JSON-RPC endpoints, with tested backup RPCs configured for Ethereum, BNB Chain, Polygon, Arbitrum, and Optimism. Bitcoin's Blockstream API falls back to mempool.space.
- **Live market data:** CoinGecko provides prices, 24-hour change, market cap, volume, and chart history; Binance is a backup live price source for assets it lists, and DeFiLlama provides chain TVL. The app caches the last successful data locally and refreshes every 30 seconds, keeping cached values visible when a source is unavailable. Shido uses CoinGecko's native **Shido Network** asset (`shido-2`), not the separate Shido DEX or wrapped token. Until the live Shido quote loads, the requested approximate `$0.00005` native price is labeled `Approx. native price`.
- **Live transactions:** opening TX Explorer loads activity for the selected network and refreshes every 15 seconds. EVM feeds scan backward across recent blocks when the latest block is empty; Shido falls back from its indexed feed to RPC blocks, and Bitcoin falls back from mempool to the latest confirmed block. Search accepts EVM hashes, Bitcoin transaction IDs, and Solana signatures.
- **Wallet balances:** search a public EVM, Solana, or Bitcoin address to load its on-chain balances without an extension, or choose an automatically detected EIP-6963/EIP-1193 EVM, Solana, or compatible Bitcoin wallet provider. Previously authorized accounts reconnect without a prompt. Native balances, SPL holdings, and indexed EVM token holdings are shown where available; EVM ERC-20 contracts can be imported for balance checks. Wallet addresses remain in memory.
- **Profile panel (rectangular, not bubbles):** the Profile icon in the closed arc state opens a panel with an avatar, Name and Domain fields, Wallet, Plans, Portfolio, Settings, Theme, and Google controls. Wallet opens the balance view; the other actions remain placeholders.
- **Arc open/close via the center logo:** the first press on the logo while you are away from the homepage (tiles open, or arc closed) returns you to the **homepage** (tiles closed, arc open, stats and buttons back). Pressing the logo while on the homepage closes the circles: only three circles remain (**Ai** | logo | **Profile**) and the Swap etc. buttons are replaced by the **selected network's chart**. Pressing the logo again from there lands back on the homepage. Chart and stats update with the selected network; the chart uses the live market sparkline when available.

## Network data

The nine supported network IDs, RPC endpoints, tickers, explorers, and market-data identifiers are defined in `script.js` inside `NETWORKS`. Live market and transaction values are fetched at runtime. Bitcoin, Optimism, and Robinhood Chain also have the specified fallback sample metrics and chart points; Shido retains its explicitly labeled approximate starting price.

## External links

Quick-action destinations depend on the selected network and use three modes: `embed` loads an interactive app tested in the in-page viewer; `landing` shows the app name and a short description with a button to open the official app when framing is blocked or the embedded page is not usable; `newtab` opens the destination directly in a new tab. Landing mode avoids blank or unusable frames without using a proxy or mirror.

| ID | Network | Swap | Staking | Bridge | DeFi Hub | TX Explorer |
|---|---|---|---|---|---|---|
| `btc` | Bitcoin | [THORChain (`landing`)](https://thorchain.org/swap) | [Babylon (`landing`)](https://staking.babylonlabs.io/btc) | [THORChain (`landing`)](https://thorchain.org/swap) | [THORChain (`landing`)](https://thorchain.org/) | [mempool.space (`newtab`)](https://mempool.space/) |
| `eth` | Ethereum | [Velora (`embed`)](https://www.velora.xyz/app) | [Lido (`embed`)](https://stake.lido.fi/) | [Across (`landing`)](https://app.across.to/bridge) | [Aave (`landing`)](https://app.aave.com/) | [Etherscan (`newtab`)](https://etherscan.io/) |
| `sol` | Solana | [Raydium (`embed`)](https://raydium.io/swap/) | [Jito (`landing`)](https://www.jito.network/staking/) | [Wormhole Portal (`landing`)](https://portalbridge.com/) | [Jupiter (`landing`)](https://jup.ag/) | [Solscan (`newtab`)](https://solscan.io/) |
| `bnb` | BNB Chain | [Velora (`embed`)](https://www.velora.xyz/app) | [BNB Chain Staking (`landing`)](https://www.bnbchain.org/en/bnb-staking) | [BNB Chain Bridge (`landing`)](https://www.bnbchain.org/en/bnb-chain-bridge) | [PancakeSwap (`landing`)](https://pancakeswap.finance/) | [BscScan (`newtab`)](https://bscscan.com/) |
| `pol` | Polygon | [Velora (`embed`)](https://www.velora.xyz/app) | [Polygon Staking (`landing`)](https://staking.polygon.technology/) | [Polygon Portal (`landing`)](https://portal.polygon.technology/bridge) | [Aave (`landing`)](https://app.aave.com/) | [PolygonScan (`newtab`)](https://polygonscan.com/) |
| `arb` | Arbitrum | [Velora (`embed`)](https://www.velora.xyz/app) | [GMX (`landing`)](https://app.gmx.io/#/earn) | [Arbitrum Bridge (`landing`)](https://bridge.arbitrum.io/) | [Aave (`landing`)](https://app.aave.com/) | [Arbiscan (`newtab`)](https://arbiscan.io/) |
| `shido` | Shido | [Shido DEX (`landing`)](https://shido.io/dex/) | [Shido Staking (`landing`)](https://staking.shido.io/) | [Shido Gateway (`landing`)](https://gateway.shido.io/) | [Shido DEX (`landing`)](https://shido.io/dex/) | [Shido Explorer (`newtab`)](https://explorer.shido.io/) |
| `op` | Optimism | [Velodrome (`embed`)](https://velodrome.finance/) | [Velodrome (`embed`)](https://velodrome.finance/) | [Optimism Bridge (`landing`)](https://app.optimism.io/bridge) | [Velodrome (`embed`)](https://velodrome.finance/) | [Optimistic Etherscan (`newtab`)](https://optimistic.etherscan.io/) |
| `hood` | Robinhood Chain | [Uniswap (`landing`)](https://app.uniswap.org/swap?chain=robinhood) | [Uniswap Pools (`landing`)](https://app.uniswap.org/pools) | [Arbitrum Bridge (`landing`)](https://bridge.arbitrum.io/) | [Uniswap (`landing`)](https://app.uniswap.org/) | [Robinhood Blockscout (`newtab`)](https://robinhoodchain.blockscout.com/) |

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
