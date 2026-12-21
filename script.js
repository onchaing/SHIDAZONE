/* ============================================================
   SHIDAZONE — homepage interactions (vanilla JS, no build step)

   TODO for the next steps:
   - Wire the arc navigation's [data-action] buttons to their pages:
     community / ai / chart ...
   ============================================================ */

/* ---------- Network metadata and public data sources ---------- */
const NETWORKS = {
  btc: { name: "Bitcoin", price: "$97,420", priceDecimals: "", change: "▲ 1.9% · 24h", tvl: "$12.4", tvlSuffix: "B", mc: "$1.93", mcSuffix: "T", vol: "$38.6", volSuffix: "B", coingeckoId: "bitcoin", fallbackSymbol: "BTCUSDT", rpc: "https://blockstream.info/api", apiFallbacks: ["https://mempool.space/api"], rpcType: "bitcoin", explorer: "https://mempool.space/tx/", ticker: "BTC", decimals: 8 },
  eth: { name: "Ethereum", coingeckoId: "ethereum", fallbackSymbol: "ETHUSDT", llamaChain: "Ethereum", rpc: "https://ethereum-rpc.publicnode.com", rpcFallbacks: ["https://1rpc.io/eth", "https://eth.drpc.org"], rpcType: "evm", chainId: "0x1", tokenApi: "https://eth.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://etherscan.io/tx/", ticker: "ETH", decimals: 18 },
  sol: { name: "Solana", coingeckoId: "solana", fallbackSymbol: "SOLUSDT", llamaChain: "Solana", rpc: "https://solana-rpc.publicnode.com", rpcType: "solana", explorer: "https://explorer.solana.com/tx/", ticker: "SOL", decimals: 9 },
  bnb: { name: "BNB Chain", coingeckoId: "binancecoin", fallbackSymbol: "BNBUSDT", llamaChain: "BSC", rpc: "https://bsc-rpc.publicnode.com", rpcFallbacks: ["https://bsc-dataseed.binance.org"], rpcType: "evm", chainId: "0x38", explorer: "https://bscscan.com/tx/", ticker: "BNB", decimals: 18 },
  pol: { name: "Polygon", coingeckoId: "polygon-ecosystem-token", fallbackSymbol: "POLUSDT", llamaChain: "Polygon", rpc: "https://polygon-bor-rpc.publicnode.com", rpcFallbacks: ["https://polygon.drpc.org"], rpcType: "evm", chainId: "0x89", tokenApi: "https://polygon.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://polygonscan.com/tx/", ticker: "POL", decimals: 18 },
  arb: { name: "Arbitrum", coingeckoId: "ethereum", fallbackSymbol: "ETHUSDT", llamaChain: "Arbitrum", rpc: "https://arbitrum-one-rpc.publicnode.com", rpcFallbacks: ["https://arb1.arbitrum.io/rpc"], rpcType: "evm", chainId: "0xa4b1", tokenApi: "https://arbitrum.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://arbiscan.io/tx/", ticker: "ETH", decimals: 18 },
  shido: { name: "Shido", coingeckoId: "shido-2", llamaChain: "Shido", rpc: "https://evm.shidoscan.net", rpcType: "evm", chainId: "0x2330", activityApi: "https://shidoscan.net/api/v2/transactions?filter=validated", tokenApi: "https://shidoscan.net/api/v2/addresses/{address}/token-balances", explorer: "https://shidoscan.net/tx/", ticker: "SHIDO", decimals: 18 },
  op: { name: "Optimism", price: "$0.0795", priceDecimals: "", change: "▼ 0.8% · 24h", tvl: "$694", tvlSuffix: "M", mc: "$159", mcSuffix: "M", vol: "$18.4", volSuffix: "M", coingeckoId: "optimism", fallbackSymbol: "OPUSDT", llamaChain: "Optimism", rpc: "https://optimism-rpc.publicnode.com", rpcFallbacks: ["https://mainnet.optimism.io"], rpcType: "evm", chainId: "0xa", tokenApi: "https://optimism.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://optimistic.etherscan.io/tx/", ticker: "ETH", decimals: 18 },
  hood: { name: "Robinhood Chain", price: "$112.40", priceDecimals: "", change: "▲ 2.1% · 24h", tvl: "$217", tvlSuffix: "M", mc: "$98.2", mcSuffix: "B", vol: "$286", volSuffix: "M", coingeckoId: "ethereum", fallbackSymbol: "ETHUSDT", llamaChain: "Robinhood Chain", rpc: "https://robinhood-rpc.publicnode.com", rpcType: "evm", chainId: "0x1237", tokenApi: "https://robinhoodchain.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://robinhoodchain.blockscout.com/tx/", ticker: "ETH", decimals: 18 },
};

/* Chart colors; live price series are loaded with the market data. */
const NETWORK_CHARTS = {
  btc: { color: "#F7931A", sparkline: [93400, 94150, 93800, 94700, 95200, 94850, 95500, 96100, 95700, 96500, 96950, 96300, 97000, 97400, 96850, 97600, 98200, 97800, 98450, 97900, 98600, 98050, 97200, 97420] },
  eth: { color: "#627EEA" },
  sol: { color: "#0F9D6E" },
  bnb: { color: "#B8860B" },
  pol: { color: "#8247E5" },
  arb: { color: "#3B5BFF" },
  shido: { color: "#7C5CFF" },
  op: { color: "#FF0420", sparkline: [0.081, 0.0808, 0.0812, 0.0805, 0.0801, 0.0804, 0.0799, 0.0802, 0.0798, 0.0801, 0.0796, 0.0799, 0.0794, 0.0797, 0.0792, 0.0795, 0.0791, 0.0793, 0.079, 0.0794, 0.0791, 0.0793, 0.0792, 0.0795] },
  hood: { color: "#00A806", sparkline: [109.2, 109.8, 109.4, 110.1, 109.7, 110.4, 110, 110.8, 111.2, 110.7, 111.4, 111, 111.8, 111.3, 111.9, 112.2, 111.7, 112.4, 112, 112.6, 112.1, 112.8, 112.3, 112.4] },
};

// Links are per selected network; embed is reserved for apps verified usable in this viewer, landing avoids blank or blocked frames, and explorers open in new tabs.
const NETWORK_LINKS = {
  btc: {
    swap: { title: "Swap", url: "https://thorchain.org/swap", mode: "landing", app: "THORChain", desc: "Swap Bitcoin and other native assets across supported chains through THORChain." },
    staking: { title: "Staking", url: "https://staking.babylonlabs.io/btc", mode: "landing", app: "Babylon", desc: "Explore Babylon's official Bitcoin staking interface." },
    bridge: { title: "Bridge", url: "https://thorchain.org/swap", mode: "landing", app: "THORChain", desc: "Move native assets between supported chains with THORChain." },
    defi: { title: "DeFi Hub", url: "https://thorchain.org/", mode: "landing", app: "THORChain", desc: "Explore THORChain's cross-chain DeFi ecosystem." },
    tx: { title: "TX Explorer", url: "https://mempool.space/", mode: "newtab" },
  },
  eth: {
    swap: { title: "Swap", url: "https://www.velora.xyz/app", mode: "embed" },
    staking: { title: "Staking", url: "https://stake.lido.fi/", mode: "embed" },
    bridge: { title: "Bridge", url: "https://app.across.to/bridge", mode: "landing", app: "Across", desc: "Bridge assets to and from Ethereum with Across." },
    defi: { title: "DeFi Hub", url: "https://app.aave.com/", mode: "landing", app: "Aave", desc: "Supply and borrow assets through Aave's Ethereum markets." },
    tx: { title: "TX Explorer", url: "https://etherscan.io/", mode: "newtab" },
  },
  sol: {
    swap: { title: "Swap", url: "https://raydium.io/swap/", mode: "embed" },
    staking: { title: "Staking", url: "https://www.jito.network/staking/", mode: "landing", app: "Jito", desc: "Explore Jito's official Solana staking options." },
    bridge: { title: "Bridge", url: "https://portalbridge.com/", mode: "landing", app: "Wormhole Portal", desc: "Bridge assets between Solana and supported networks with Wormhole." },
    defi: { title: "DeFi Hub", url: "https://jup.ag/", mode: "landing", app: "Jupiter", desc: "Explore Jupiter's Solana trading and DeFi tools." },
    tx: { title: "TX Explorer", url: "https://solscan.io/", mode: "newtab" },
  },
  bnb: {
    swap: { title: "Swap", url: "https://www.velora.xyz/app", mode: "embed" },
    staking: { title: "Staking", url: "https://www.bnbchain.org/en/bnb-staking", mode: "landing", app: "BNB Chain Staking", desc: "View official BNB Chain staking information and options." },
    bridge: { title: "Bridge", url: "https://www.bnbchain.org/en/bnb-chain-bridge", mode: "landing", app: "BNB Chain Bridge", desc: "Open the official BNB Chain bridge resources." },
    defi: { title: "DeFi Hub", url: "https://pancakeswap.finance/", mode: "landing", app: "PancakeSwap", desc: "Explore PancakeSwap's BNB Chain trading and DeFi tools." },
    tx: { title: "TX Explorer", url: "https://bscscan.com/", mode: "newtab" },
  },
  pol: {
    swap: { title: "Swap", url: "https://www.velora.xyz/app", mode: "embed" },
    staking: { title: "Staking", url: "https://staking.polygon.technology/", mode: "landing", app: "Polygon Staking", desc: "Explore official Polygon staking and validator information." },
    bridge: { title: "Bridge", url: "https://portal.polygon.technology/bridge", mode: "landing", app: "Polygon Portal", desc: "Bridge assets using the official Polygon Portal." },
    defi: { title: "DeFi Hub", url: "https://app.aave.com/", mode: "landing", app: "Aave", desc: "Explore Aave's Polygon lending markets." },
    tx: { title: "TX Explorer", url: "https://polygonscan.com/", mode: "newtab" },
  },
  arb: {
    swap: { title: "Swap", url: "https://www.velora.xyz/app", mode: "embed" },
    staking: { title: "Staking", url: "https://app.gmx.io/#/earn", mode: "landing", app: "GMX", desc: "Explore GMX's official Arbitrum trading and earning tools." },
    bridge: { title: "Bridge", url: "https://bridge.arbitrum.io/", mode: "landing", app: "Arbitrum Bridge", desc: "Bridge assets using the official Arbitrum bridge." },
    defi: { title: "DeFi Hub", url: "https://app.aave.com/", mode: "landing", app: "Aave", desc: "Explore Aave's Arbitrum lending markets." },
    tx: { title: "TX Explorer", url: "https://arbiscan.io/", mode: "newtab" },
  },
  shido: {
    swap: { title: "Swap", url: "https://shido.io/dex/", mode: "landing", app: "Shido DEX", desc: "Open Shido's official DEX and launch its swap app." },
    staking: { title: "Staking", url: "https://staking.shido.io/", mode: "landing", app: "Shido Staking", desc: "Explore official Shido staking options." },
    bridge: { title: "Bridge", url: "https://gateway.shido.io/", mode: "landing", app: "Shido Gateway", desc: "Open Shido's official gateway for cross-chain transfers." },
    defi: { title: "DeFi Hub", url: "https://shido.io/dex/", mode: "landing", app: "Shido DEX", desc: "Explore Shido's official decentralized exchange." },
    tx: { title: "TX Explorer", url: "https://explorer.shido.io/", mode: "newtab" },
  },
  op: {
    swap: { title: "Swap", url: "https://velodrome.finance/", mode: "embed" },
    staking: { title: "Staking", url: "https://velodrome.finance/", mode: "embed" },
    bridge: { title: "Bridge", url: "https://app.optimism.io/bridge", mode: "landing", app: "Optimism Bridge", desc: "Bridge assets to and from Optimism using the official bridge." },
    defi: { title: "DeFi Hub", url: "https://velodrome.finance/", mode: "embed" },
    tx: { title: "TX Explorer", url: "https://optimistic.etherscan.io/", mode: "newtab" },
  },
  hood: {
    swap: { title: "Swap", url: "https://app.uniswap.org/swap?chain=robinhood", mode: "landing", app: "Uniswap", desc: "Open Uniswap's swap app for Robinhood Chain." },
    staking: { title: "Staking", url: "https://app.uniswap.org/pools", mode: "landing", app: "Uniswap Pools", desc: "Explore Uniswap liquidity pools on supported networks." },
    bridge: { title: "Bridge", url: "https://bridge.arbitrum.io/", mode: "landing", app: "Arbitrum Bridge", desc: "Open the official Arbitrum bridge for supported transfers." },
    defi: { title: "DeFi Hub", url: "https://app.uniswap.org/", mode: "landing", app: "Uniswap", desc: "Explore Uniswap's decentralized trading interface." },
    tx: { title: "TX Explorer", url: "https://robinhoodchain.blockscout.com/", mode: "newtab" },
  },
};

function getNetworkLink(key, networkId) {
  const links = NETWORK_LINKS[networkId] || NETWORK_LINKS.eth;
  return links[key] || NETWORK_LINKS.eth[key] || null;
}

function openLink(key, networkId) {
  const link = getNetworkLink(key, networkId);
  if (!link) return;
  if (link.mode === "newtab") {
    window.open(link.url, "_blank", "noopener,noreferrer");
    return;
  }
  const network = NETWORKS[networkId] || NETWORKS.eth;
  externalTitle.textContent = link.title + " · " + network.name;
  externalView.hidden = false;
  if (link.mode === "landing") {
    externalFrame.src = "about:blank";
    externalFrame.hidden = true;
    landingApp.textContent = link.app;
    landingDesc.textContent = link.desc;
    landingOpenBtn.href = link.url;
    landingBlock.hidden = false;
    return;
  }
  landingBlock.hidden = true;
  externalFrame.hidden = false;
  externalFrame.src = link.url;
}

let selectedNetwork = "eth";
const MARKET_DATA = {
  btc: { price: 97420, change: 1.9, tvl: 12400000000, marketCap: 1930000000000, volume: 38600000000, sparkline: NETWORK_CHARTS.btc.sparkline },
  shido: { price: 0.00005, priceEstimate: true },
  op: { price: 0.0795, change: -0.8, tvl: 694000000, marketCap: 159000000, volume: 18400000, sparkline: NETWORK_CHARTS.op.sparkline },
  hood: { price: 112.4, change: 2.1, tvl: 217000000, marketCap: 98200000000, volume: 286000000, sparkline: NETWORK_CHARTS.hood.sparkline },
};
const marketCacheKey = "sz-market-cache";
const marketDataFields = ["price", "change", "marketCap", "volume", "tvl", "priceUpdatedAt", "tvlUpdatedAt"];

function restoreMarketCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(marketCacheKey) || "null");
    if (!cached || !cached.data || typeof cached.data !== "object") return;
    Object.keys(NETWORKS).forEach((id) => {
      const saved = cached.data[id];
      if (!saved || typeof saved !== "object") return;
      const data = Object.assign({}, MARKET_DATA[id]);
      marketDataFields.forEach((field) => {
        if (Number.isFinite(saved[field])) data[field] = saved[field];
      });
      if (typeof saved.priceSource === "string") data.priceSource = saved.priceSource;
      if (Array.isArray(saved.sparkline) && saved.sparkline.every(Number.isFinite)) {
        data.sparkline = saved.sparkline;
      }
      if (saved.priceEstimate === true) data.priceEstimate = true;
      else if (Number.isFinite(data.price)) {
        data.priceEstimate = false;
        data.fromCache = true;
      }
      MARKET_DATA[id] = data;
    });
  } catch (error) {
    console.warn("[SHIDAZONE] saved market data could not be read:", error);
  }
}

function saveMarketCache() {
  try {
    localStorage.setItem(marketCacheKey, JSON.stringify({
      savedAt: Date.now(),
      data: MARKET_DATA,
    }));
  } catch (error) {
    console.warn("[SHIDAZONE] market data cache could not be saved:", error);
  }
}

restoreMarketCache();
const marketStatus = document.getElementById("marketStatus");
let marketRequestInFlight = false;
let marketStatusTimer = null;
const txPanel = document.getElementById("txPanel");
const txNetworkSelect = document.getElementById("txNetwork");
const txStatus = document.getElementById("txStatus");
const txList = document.getElementById("txList");
const txDetail = document.getElementById("txDetail");
let txRequestId = 0;
let txController = null;
let txRefreshTimer = null;
let activeTxHash = null;

Object.keys(NETWORKS).forEach((id) => {
  const option = document.createElement("option");
  option.value = id;
  option.textContent = NETWORKS[id].name;
  txNetworkSelect.appendChild(option);
});

/* ---------- Show a network's data in the middle stats ---------- */
function formatUsd(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumSignificantDigits: 6,
  }).format(value);
}

function formatCompactUsd(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function renderStats(id) {
  const n = NETWORKS[id];
  if (!n) return;
  const data = MARKET_DATA[id] || {};
  const change = data.change;
  const cachedPrice = data.fromCache || Number.isFinite(data.priceUpdatedAt) &&
    Date.now() - data.priceUpdatedAt > 60000;
  document.getElementById("statPrice").textContent = formatUsd(data.price);
  const changeLabel = Number.isFinite(change)
    ? (change >= 0 ? "▲ " : "▼ ") + Math.abs(change).toFixed(2) + "% · 24h"
    : data.priceEstimate ? "Approx. native price" : "24h change unavailable";
  document.getElementById("statChange").textContent = changeLabel +
    (cachedPrice && !data.priceEstimate ? " · cached" : "");
  document.getElementById("statChange").style.color =
    Number.isFinite(change) && change < 0 ? "#E5484D" : "";
  document.getElementById("statTvl").textContent = formatCompactUsd(data.tvl);
  document.getElementById("statMc").textContent = formatCompactUsd(data.marketCap);
  document.getElementById("statVol").textContent = formatCompactUsd(data.volume);
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal: signal });
  if (!response.ok) throw new Error("Data source returned " + response.status);
  return response.json();
}

async function fetchJsonWithRetry(url, signal) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetchJson(url, signal);
    } catch (error) {
      lastError = error;
      if (signal && signal.aborted) throw error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  throw lastError;
}

async function fetchNetworkJson(network, path, signal) {
  const endpoints = [network.rpc].concat(network.apiFallbacks || []);
  let lastError;
  for (let index = 0; index < endpoints.length; index++) {
    try {
      const result = await fetchJson(endpoints[index] + path, signal);
      if (index > 0) console.warn("[SHIDAZONE] using backup API for", network.name);
      return result;
    } catch (error) {
      lastError = error;
      if (signal && signal.aborted) throw error;
    }
  }
  throw lastError;
}

async function fetchNetworkText(network, path, signal) {
  const endpoints = [network.rpc].concat(network.apiFallbacks || []);
  let lastError;
  for (let index = 0; index < endpoints.length; index++) {
    try {
      const response = await fetch(endpoints[index] + path, { signal: signal });
      if (!response.ok) throw new Error("Data source returned " + response.status);
      const result = await response.text();
      if (index > 0) console.warn("[SHIDAZONE] using backup API for", network.name);
      return result;
    } catch (error) {
      lastError = error;
      if (signal && signal.aborted) throw error;
    }
  }
  throw lastError;
}

function showMarketStatus(message, duration) {
  marketStatus.textContent = message;
  marketStatus.hidden = false;
  if (marketStatusTimer) clearTimeout(marketStatusTimer);
  if (duration) {
    marketStatusTimer = setTimeout(() => {
      marketStatus.hidden = true;
      marketStatusTimer = null;
    }, duration);
  }
}

function updateMarketValues(networkId, row, source) {
  const updated = {};
  if (Number.isFinite(row.current_price) && row.current_price > 0) {
    updated.price = row.current_price;
    updated.priceUpdatedAt = Date.now();
    updated.priceSource = source;
    updated.priceEstimate = false;
    updated.fromCache = false;
  }
  if (Number.isFinite(row.price_change_percentage_24h)) {
    updated.change = row.price_change_percentage_24h;
  }
  if (Number.isFinite(row.market_cap)) updated.marketCap = row.market_cap;
  if (Number.isFinite(row.total_volume)) updated.volume = row.total_volume;
  const sparkline = Array.isArray(row.sparkline_in_7d)
    ? row.sparkline_in_7d
    : row.sparkline_in_7d && row.sparkline_in_7d.price;
  if (Array.isArray(sparkline)) updated.sparkline = sparkline;
  if (Object.keys(updated).length) {
    MARKET_DATA[networkId] = Object.assign({}, MARKET_DATA[networkId], updated);
  }
}

async function refreshMarketData() {
  if (marketRequestInFlight) return;
  marketRequestInFlight = true;
  showMarketStatus("Refreshing live data…");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const marketIds = Object.keys(NETWORKS)
    .map((id) => NETWORKS[id].coingeckoId)
    .filter((id) => id !== "shido-2");
  const uniqueMarketIds = Array.from(new Set(marketIds));
  const marketIdQuery = uniqueMarketIds.join(",");
  const baseUrl = "https://api.coingecko.com/api/v3/";

  try {
    const results = await Promise.allSettled([
      fetchJsonWithRetry(baseUrl + "coins/markets?vs_currency=usd&ids=" + marketIdQuery +
        "&price_change_percentage=24h&sparkline=true", controller.signal),
      fetchJsonWithRetry(baseUrl + "simple/price?ids=shido-2&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true", controller.signal),
      fetchJsonWithRetry("https://api.llama.fi/v2/chains", controller.signal),
    ]);

    let updatedSources = 0;
    let failedSources = 0;
    let backupPricesUsed = false;
    const marketRows = new Map();
    const marketSources = new Map();
    if (results[0].status === "fulfilled" && Array.isArray(results[0].value)) {
      results[0].value.forEach((row) => {
        if (!row || !row.id) return;
        marketRows.set(row.id, row);
        marketSources.set(row.id, "CoinGecko");
      });
    } else {
      console.error("[SHIDAZONE] CoinGecko market data failed:", results[0].reason);
    }

    let missingMarketIds = uniqueMarketIds.filter((id) =>
      !marketRows.has(id) || !Number.isFinite(marketRows.get(id).current_price) ||
      marketRows.get(id).current_price <= 0
    );
    if (missingMarketIds.length) {
      try {
        const query = encodeURIComponent(missingMarketIds.join(","));
        const simple = await fetchJsonWithRetry(baseUrl + "simple/price?ids=" + query +
          "&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true",
        controller.signal);
        missingMarketIds.forEach((id) => {
          const item = simple[id];
          if (!item || !Number.isFinite(item.usd) || item.usd <= 0) return;
          marketRows.set(id, Object.assign({}, marketRows.get(id), {
            id: id,
            current_price: item.usd,
            price_change_percentage_24h: item.usd_24h_change,
            market_cap: item.usd_market_cap,
            total_volume: item.usd_24h_vol,
          }));
          marketSources.set(id, "CoinGecko");
        });
      } catch (error) {
        if (controller.signal.aborted) throw error;
        console.warn("[SHIDAZONE] CoinGecko simple-price fallback failed:", error);
      }
    }

    missingMarketIds = uniqueMarketIds.filter((id) =>
      !marketRows.has(id) || !Number.isFinite(marketRows.get(id).current_price) ||
      marketRows.get(id).current_price <= 0
    );
    if (missingMarketIds.length) {
      const missingNetworkIds = Object.keys(NETWORKS).filter((id) =>
        missingMarketIds.includes(NETWORKS[id].coingeckoId) && NETWORKS[id].fallbackSymbol
      );
      const symbols = Array.from(new Set(missingNetworkIds.map((id) => NETWORKS[id].fallbackSymbol)));
      if (symbols.length) {
        try {
          const url = "https://api.binance.com/api/v3/ticker/24hr?symbols=" +
            encodeURIComponent(JSON.stringify(symbols));
          const tickers = await fetchJsonWithRetry(url, controller.signal);
          const bySymbol = new Map(tickers.map((ticker) => [ticker.symbol, ticker]));
          missingNetworkIds.forEach((id) => {
            const network = NETWORKS[id];
            const ticker = bySymbol.get(network.fallbackSymbol);
            if (!ticker || !Number.isFinite(Number(ticker.lastPrice)) || Number(ticker.lastPrice) <= 0) return;
            const marketId = network.coingeckoId;
            marketRows.set(marketId, Object.assign({}, marketRows.get(marketId), {
              id: marketId,
              current_price: Number(ticker.lastPrice),
              price_change_percentage_24h: Number(ticker.priceChangePercent),
              total_volume: Number(ticker.quoteVolume),
            }));
            marketSources.set(marketId, "Binance backup");
            backupPricesUsed = true;
          });
        } catch (error) {
          if (controller.signal.aborted) throw error;
          console.warn("[SHIDAZONE] Binance price fallback failed:", error);
        }
      }
    }

    let pricedNetworks = 0;
    Object.keys(NETWORKS).forEach((id) => {
      const network = NETWORKS[id];
      if (network.coingeckoId === "shido-2") return;
      const row = marketRows.get(network.coingeckoId);
      if (!row) return;
      updateMarketValues(id, row, marketSources.get(network.coingeckoId) || "CoinGecko");
      if (Number.isFinite(row.current_price) && row.current_price > 0) pricedNetworks++;
    });
    if (pricedNetworks) updatedSources++;
    if (pricedNetworks < Object.keys(NETWORKS).filter((id) => id !== "shido").length) {
      failedSources++;
    }
    if (backupPricesUsed) failedSources++;

    if (results[1].status === "fulfilled") {
      const row = results[1].value && results[1].value["shido-2"];
      if (row && Number.isFinite(row.usd)) {
        updateMarketValues("shido", {
          current_price: row.usd,
          price_change_percentage_24h: row.usd_24h_change,
          market_cap: row.usd_market_cap,
          total_volume: row.usd_24h_vol,
        }, "CoinGecko");
        updatedSources++;
      } else {
        failedSources++;
      }
    } else {
      failedSources++;
      console.error("[SHIDAZONE] Shido market data failed:", results[1].reason);
    }

    if (results[2].status === "fulfilled" && Array.isArray(results[2].value)) {
      const chains = results[2].value;
      let updatedChains = 0;
      const tvlNetworks = Object.keys(NETWORKS).filter((id) => NETWORKS[id].llamaChain);
      const availableTvlNetworks = tvlNetworks.filter((id) =>
        chains.some((chain) => chain.name === NETWORKS[id].llamaChain)
      );
      tvlNetworks.forEach((id) => {
        const row = chains.find((chain) => chain.name === NETWORKS[id].llamaChain);
        if (row && Number.isFinite(row.tvl)) {
          MARKET_DATA[id] = Object.assign({}, MARKET_DATA[id], {
            tvl: row.tvl,
            tvlUpdatedAt: Date.now(),
          });
          updatedChains++;
        }
      });
      if (updatedChains) updatedSources++;
      if (availableTvlNetworks.length && updatedChains < availableTvlNetworks.length) failedSources++;
    } else {
      failedSources++;
      console.error("[SHIDAZONE] DeFiLlama TVL data failed:",
        results[2].status === "rejected" ? results[2].reason : "Invalid chain list");
    }

    saveMarketCache();
    renderStats(selectedNetwork);
    if (!chartPanel.hidden) drawChart();
    if (!walletPanel.hidden && (connectedWalletCount() || publicWalletSearch)) refreshWalletBalances();
    if (failedSources) {
      showMarketStatus(updatedSources
        ? "Some data unavailable; keeping last known values"
        : "Live update unavailable; showing saved estimates", 2400);
    } else if (backupPricesUsed) {
      showMarketStatus("Live prices recovered from a backup source", 1800);
    } else {
      showMarketStatus("Live data updated", 1800);
    }
  } catch (error) {
    console.error("[SHIDAZONE] market data refresh failed:", error);
    showMarketStatus("Live data unavailable", 2500);
  } finally {
    clearTimeout(timeout);
    marketRequestInFlight = false;
  }
}

const rpcDot = document.getElementById("rpcDot");
const rpcName = document.getElementById("rpcName");
const rpcCopy = document.getElementById("rpcCopy");
let rpcRequestId = 0;

async function checkRpc(id) {
  const n = NETWORKS[id];
  const requestId = ++rpcRequestId;
  const endpointLabel = n.rpcType === "bitcoin" ? " API" : " RPC";
  rpcDot.className = "rpc-dot";
  rpcCopy.hidden = !n.rpc;

  if (!n.rpc) {
    rpcDot.classList.add("is-error");
    rpcName.textContent = n.name + " RPC endpoint required";
    rpcCopy.setAttribute("aria-label", "No public RPC endpoint configured");
    return;
  }

  rpcDot.classList.add("is-pending");
  rpcName.textContent = n.name + endpointLabel + " · Checking";
  rpcCopy.setAttribute("aria-label", "Copy " + n.name + endpointLabel + " endpoint");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    if (requestId !== rpcRequestId) return;
    const result = n.rpcType === "bitcoin"
      ? await fetchNetworkText(n, "/blocks/tip/height", controller.signal)
      : await rpcRequest(n, n.rpcType === "solana" ? "getHealth" : "eth_chainId",
        [], controller.signal);
    if (n.rpcType === "bitcoin" && !/^\d+$/.test(result)) {
      throw new Error("Bitcoin API returned an invalid tip height");
    }
    if (n.chainId && (typeof result !== "string" || result.toLowerCase() !== n.chainId)) {
      throw new Error("RPC returned an unexpected chain ID");
    }
    clearTimeout(timeout);
    rpcDot.className = "rpc-dot is-connected";
    rpcName.textContent = n.name + endpointLabel + " · Connected";
  } catch (error) {
    if (requestId !== rpcRequestId) return;
    rpcDot.className = "rpc-dot is-error";
    rpcName.textContent = n.name + endpointLabel + " · Unavailable";
  } finally {
    clearTimeout(timeout);
  }
}

async function rpcRequest(network, method, params, signal) {
  const endpoints = [network.rpc].concat(network.rpcFallbacks || []);
  let lastError;
  let gotNullResult = false;
  for (let index = 0; index < endpoints.length; index++) {
    try {
      const response = await fetch(endpoints[index], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: method, params: params }),
        signal: signal,
      });
      if (!response.ok) throw new Error("RPC returned " + response.status);
      const payload = await response.json();
      if (payload.error) throw new Error(payload.error.message || "RPC error");
      if (!Object.prototype.hasOwnProperty.call(payload, "result")) {
        throw new Error("RPC response has no result");
      }
      if (payload.result === null && index < endpoints.length - 1) {
        gotNullResult = true;
        continue;
      }
      if (index > 0) console.warn("[SHIDAZONE] using backup RPC for", network.name);
      return payload.result;
    } catch (error) {
      lastError = error;
      if (signal && signal.aborted) throw error;
    }
  }
  if (gotNullResult) return null;
  throw lastError;
}

function shortValue(value) {
  if (!value) return "Contract creation";
  return value.slice(0, 7) + "…" + value.slice(-5);
}

function nativeValue(hexValue, decimals, ticker) {
  try {
    const raw = BigInt(hexValue || "0x0");
    const unit = 10n ** BigInt(decimals);
    const whole = raw / unit;
    const fraction = (raw % unit).toString().padStart(decimals, "0").slice(0, 8).replace(/0+$/, "");
    return (fraction ? whole.toString() + "." + fraction : whole.toString()) + " " + ticker;
  } catch (error) {
    return "Value unavailable";
  }
}

function renderTransactions(network, transactions) {
  txDetail.hidden = true;
  txList.replaceChildren();
  transactions.forEach((tx) => {
    const link = document.createElement("a");
    link.className = "tx-item";
    link.href = network.explorer + encodeURIComponent(tx.hash);
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const details = document.createElement("span");
    details.className = "tx-item-main";
    const hash = document.createElement("span");
    hash.className = "tx-hash";
    hash.textContent = shortValue(tx.hash);
    const route = document.createElement("span");
    route.className = "tx-details";
    route.textContent = shortValue(tx.from) + " → " + shortValue(tx.to) +
      (tx.method ? " · " + tx.method : "");
    details.append(hash, route);

    const value = document.createElement("span");
    value.className = "tx-value";
    value.textContent = tx.value;
    link.append(details, value);
    txList.appendChild(link);
  });
}

function renderTransactionDetail(network, hash, fields) {
  txList.replaceChildren();
  txDetail.replaceChildren();
  txDetail.hidden = false;
  const title = document.createElement("h3");
  title.className = "tx-detail-title";
  title.textContent = network.name + " transaction";
  txDetail.appendChild(title);

  fields.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "tx-detail-row";
    const labelElement = document.createElement("span");
    labelElement.className = "tx-detail-label";
    labelElement.textContent = label;
    const valueElement = document.createElement("span");
    valueElement.className = "tx-detail-value";
    valueElement.textContent = value || "Unavailable";
    row.append(labelElement, valueElement);
    txDetail.appendChild(row);
  });

  const explorerLink = document.createElement("a");
  explorerLink.className = "tx-detail-row tx-detail-link";
  explorerLink.href = network.explorer + encodeURIComponent(hash);
  explorerLink.target = "_blank";
  explorerLink.rel = "noopener noreferrer";
  explorerLink.textContent = "Open transaction in " + network.name + " explorer ↗";
  txDetail.appendChild(explorerLink);
}

function formatBlockNumber(value) {
  return value ? BigInt(value).toLocaleString() : "Pending";
}

async function loadBitcoinTransactionDetails(hash, signal) {
  const network = NETWORKS.btc;
  const tx = await fetchNetworkJson(network, "/tx/" + encodeURIComponent(hash), signal);
  const status = tx.status && tx.status.confirmed ? "Confirmed" : "Unconfirmed";
  const firstInput = tx.vin && tx.vin.find((input) => input.prevout && input.prevout.scriptpubkey_address);
  const firstOutput = tx.vout && tx.vout.find((output) => output.scriptpubkey_address);
  const fields = [
    ["Transaction", hash],
    ["Status", status],
    ["Block", tx.status && tx.status.block_height ? tx.status.block_height.toLocaleString() : "Pending"],
    ["From", firstInput ? firstInput.prevout.scriptpubkey_address : "Unavailable"],
    ["To", firstOutput ? firstOutput.scriptpubkey_address : "Unavailable"],
    ["Value", nativeValue("0x" + (tx.vout || []).reduce((sum, output) => sum + BigInt(output.value || 0), 0n).toString(16), 8, network.ticker)],
    ["Fee", nativeValue("0x" + BigInt(tx.fee || 0).toString(16), 8, network.ticker)],
    ["Time", tx.status && tx.status.block_time ? new Date(tx.status.block_time * 1000).toLocaleString() : "Unavailable"],
  ];
  return { found: true, id: "btc", network, fields, hash: hash };
}

async function loadTransactionDetails(hash, signal, preferredNetworkId) {
  const bitcoinHash = hash.replace(/^0x/i, "");
  const isHexHash = /^[0-9a-f]{64}$/i.test(bitcoinHash);
  const evmHash = isHexHash ? "0x" + bitcoinHash : hash;
  let bitcoinError = null;
  if (isHexHash && preferredNetworkId === "btc") {
    try {
      return await loadBitcoinTransactionDetails(bitcoinHash, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      bitcoinError = error;
    }
  }

  const isSolana = !isHexHash && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(hash);
  if (isSolana) {
    const network = NETWORKS.sol;
    const tx = await rpcRequest(network, "getTransaction", [hash, {
      commitment: "confirmed",
      encoding: "json",
      maxSupportedTransactionVersion: 1,
    }], signal);
    if (!tx) return { found: false };
    const keys = tx.transaction && tx.transaction.message && tx.transaction.message.accountKeys || [];
    const address = (key) => typeof key === "string" ? key : key && key.pubkey || "";
    const fields = [
      ["Signature", hash],
      ["Slot", formatBlockNumber(tx.slot)],
      ["Status", tx.meta && tx.meta.err ? "Failed" : "Success"],
      ["From", address(keys[0])],
      ["To", address(keys[1])],
      ["Fee", tx.meta && typeof tx.meta.fee === "number"
        ? nativeValue("0x" + tx.meta.fee.toString(16), 9, network.ticker)
        : "Unavailable"],
      ["Time", tx.blockTime ? new Date(tx.blockTime * 1000).toLocaleString() : "Unavailable"],
    ];
    return { found: true, id: "sol", network, fields };
  }

  const candidates = Object.entries(NETWORKS).filter(([, network]) =>
    network.rpcType === "evm" && network.rpc && network.explorer
  ).sort(([left], [right]) =>
    left === preferredNetworkId ? -1 : right === preferredNetworkId ? 1 : 0
  );
  const results = await Promise.all(candidates.map(async ([id, network]) => {
    try {
      const tx = await rpcRequest(network, "eth_getTransactionByHash", [evmHash], signal);
      return tx ? { id, network, tx } : null;
    } catch (error) {
      if (signal.aborted) throw error;
      return { id, network, error: error };
    }
  }));
  const match = results.find((result) => result && result.tx);
  if (!match && isHexHash && preferredNetworkId !== "btc") {
    try {
      return await loadBitcoinTransactionDetails(bitcoinHash, signal);
    } catch (error) {
      if (signal.aborted) throw error;
      bitcoinError = error;
    }
  }
  if (!match) {
    return {
      found: false,
      incomplete: Boolean(bitcoinError) || results.some((result) => result && result.error),
    };
  }

  const tx = match.tx;
  let receipt = null;
  let block = null;
  try {
    receipt = await rpcRequest(match.network, "eth_getTransactionReceipt", [evmHash], signal);
  } catch (error) {
    if (signal.aborted) throw error;
  }
  if (tx.blockNumber) {
    try {
      block = await rpcRequest(match.network, "eth_getBlockByNumber", [tx.blockNumber, false], signal);
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  const status = !receipt ? "Pending or receipt unavailable" :
    receipt.status === "0x1" ? "Success" : "Failed";
  const feePrice = receipt && (receipt.effectiveGasPrice || tx.gasPrice);
  const fee = receipt && receipt.gasUsed && feePrice
    ? nativeValue("0x" + (BigInt(receipt.gasUsed) * BigInt(feePrice)).toString(16), 18, match.network.ticker)
    : "Unavailable";
  const fields = [
    ["Transaction", evmHash],
    ["Status", status],
    ["Block", formatBlockNumber(tx.blockNumber)],
    ["From", tx.from],
    ["To", tx.to || "Contract creation"],
    ["Value", nativeValue(tx.value, 18, match.network.ticker)],
    ["Fee", fee],
    ["Time", block && block.timestamp
      ? new Date(Number(BigInt(block.timestamp)) * 1000).toLocaleString()
      : "Unavailable"],
  ];
  return { found: true, id: match.id, network: match.network, fields, hash: evmHash };
}

async function loadEvmBlockTransactions(network, signal) {
  const latestBlock = await rpcRequest(network, "eth_blockNumber", [], signal);
  if (!/^0x[0-9a-f]+$/i.test(latestBlock || "")) {
    throw new Error("Invalid block number");
  }
  const latestNumber = BigInt(latestBlock);
  for (let offset = 0; offset < 12 && latestNumber >= BigInt(offset); offset++) {
    const blockNumber = "0x" + (latestNumber - BigInt(offset)).toString(16);
    const block = await rpcRequest(network, "eth_getBlockByNumber", [blockNumber, true], signal);
    if (!block || !Array.isArray(block.transactions)) continue;
    if (block.transactions.length) {
      return {
        blockLabel: "Block " + BigInt(blockNumber).toLocaleString(),
        transactions: block.transactions.slice(-8).reverse().map((tx) => ({
          hash: tx.hash,
          from: tx.from,
          to: tx.to,
          value: nativeValue(tx.value, 18, network.ticker),
        })),
      };
    }
  }
  return { blockLabel: "Recent blocks", transactions: [] };
}

async function loadTransactions() {
  const networkId = txNetworkSelect.value || selectedNetwork;
  const network = NETWORKS[networkId];
  const requestId = ++txRequestId;
  if (txController) txController.abort();
  txList.replaceChildren();
  txDetail.replaceChildren();
  txDetail.hidden = true;

  if (!activeTxHash && (!network.rpc || !network.rpcType || !network.explorer)) {
    txStatus.textContent = network.name + " does not have a transaction RPC configured yet.";
    return;
  }

  const controller = new AbortController();
  txController = controller;
  const timeout = setTimeout(() => controller.abort(), 15000);
  txStatus.textContent = "Loading latest transactions from " + network.name + "…";

  try {
    if (activeTxHash) {
      txStatus.textContent = "Searching configured networks for this transaction…";
      const result = await loadTransactionDetails(activeTxHash, controller.signal, networkId);
      if (requestId !== txRequestId) return;
      if (!result.found) {
        txStatus.textContent = result.incomplete
          ? "Lookup incomplete: one or more RPCs were unavailable."
          : "Transaction not found on the configured networks.";
        return;
      }
      if (result.id) {
        selectedNetwork = result.id;
        txNetworkSelect.value = result.id;
        document.querySelectorAll("[data-network]").forEach((el) => {
          el.classList.toggle("is-selected", el.getAttribute("data-network") === result.id);
        });
        renderStats(result.id);
        checkRpc(result.id);
      }
      renderTransactionDetail(result.network, result.hash || activeTxHash, result.fields);
      txStatus.textContent = result.network.name + " · Transaction details";
      return;
    }

    let transactions;
    let blockLabel;
    if (network.rpcType === "bitcoin") {
      const hashes = await fetchNetworkJson(network, "/mempool/recent", controller.signal);
      if (!Array.isArray(hashes)) throw new Error("Bitcoin transaction feed is unavailable");
      const results = await Promise.allSettled(hashes.slice(0, 8).map(async (entry) => {
        const hash = entry.txid;
        if (!/^[0-9a-f]{64}$/i.test(hash || "")) return null;
        const tx = await fetchNetworkJson(network, "/tx/" + encodeURIComponent(hash), controller.signal);
        const from = tx.vin && tx.vin.find((input) => input.prevout && input.prevout.scriptpubkey_address);
        const to = tx.vout && tx.vout.find((output) => output.scriptpubkey_address);
        const value = (tx.vout || []).reduce((sum, output) => sum + BigInt(output.value || 0), 0n);
        return {
          hash: hash,
          from: from && from.prevout.scriptpubkey_address,
          to: to && to.scriptpubkey_address,
          value: nativeValue("0x" + value.toString(16), 8, network.ticker),
        };
      }));
      transactions = results
        .filter((result) => result.status === "fulfilled" && result.value)
        .map((result) => result.value);
      blockLabel = results.some((result) => result.status === "rejected") ? "Mempool · partial" : "Mempool";
      if (!transactions.length) {
        const blocks = await fetchNetworkJson(network, "/blocks", controller.signal);
        const latestBlock = Array.isArray(blocks) && blocks[0];
        if (latestBlock && latestBlock.id) {
          const blockTransactions = await fetchNetworkJson(network,
            "/block/" + encodeURIComponent(latestBlock.id) + "/txs", controller.signal);
          if (Array.isArray(blockTransactions)) {
            transactions = blockTransactions
              .filter((tx) => !(tx.vin && tx.vin[0] && tx.vin[0].is_coinbase))
              .slice(0, 8)
              .map((tx) => {
                const from = tx.vin && tx.vin.find((input) =>
                  input.prevout && input.prevout.scriptpubkey_address
                );
                const to = tx.vout && tx.vout.find((output) => output.scriptpubkey_address);
                const value = (tx.vout || []).reduce((sum, output) =>
                  sum + BigInt(output.value || 0), 0n
                );
                return {
                  hash: tx.txid,
                  from: from && from.prevout.scriptpubkey_address,
                  to: to && to.scriptpubkey_address,
                  value: nativeValue("0x" + value.toString(16), 8, network.ticker),
                };
              })
              .filter((tx) => tx.hash);
            blockLabel = "Confirmed block " + latestBlock.height;
          }
        }
      }
    } else if (network.activityApi) {
      try {
        const feed = await fetchJsonWithRetry(network.activityApi, controller.signal);
        if (!Array.isArray(feed.items)) throw new Error("Transaction feed is unavailable");
        transactions = feed.items.slice(0, 8).map((tx) => ({
          hash: tx.hash,
          from: tx.from && tx.from.hash,
          to: tx.to && tx.to.hash,
          method: tx.method,
          value: nativeValue(tx.value, 18, network.ticker),
        })).filter((tx) => tx.hash);
        blockLabel = "Latest indexed activity";
      } catch (error) {
        if (controller.signal.aborted) throw error;
        console.warn("[SHIDAZONE] indexed transaction feed failed; trying RPC blocks:", error);
        transactions = [];
      }
      if (!transactions.length) {
        const fallback = await loadEvmBlockTransactions(network, controller.signal);
        transactions = fallback.transactions;
        blockLabel = fallback.blockLabel + " · RPC fallback";
      }
    } else if (network.rpcType === "evm") {
      const latest = await loadEvmBlockTransactions(network, controller.signal);
      blockLabel = latest.blockLabel;
      transactions = latest.transactions;
    } else {
      const slot = await rpcRequest(network, "getSlot", [{ commitment: "confirmed" }], controller.signal);
      let block = null;
      let checkedSlot = slot;
      for (let offset = 0; offset < 8 && (!block || !block.transactions || block.transactions.length === 0); offset++) {
        checkedSlot = slot - offset;
        try {
          block = await rpcRequest(network, "getBlock", [checkedSlot, {
            commitment: "confirmed",
            encoding: "json",
            transactionDetails: "full",
            rewards: false,
            maxSupportedTransactionVersion: 1,
          }], controller.signal);
        } catch (error) {
          if (controller.signal.aborted) throw error;
        }
      }
      if (!block || !Array.isArray(block.transactions)) throw new Error("Recent Solana blocks are unavailable");
      blockLabel = "Slot " + checkedSlot.toLocaleString();
      transactions = block.transactions.slice(-8).reverse().map((entry) => {
        const tx = entry.transaction;
        const message = tx && tx.message;
        const keys = message && message.accountKeys || [];
        const address = (key) => typeof key === "string" ? key : key && key.pubkey || "";
        const fee = entry.meta && entry.meta.fee;
        return {
          hash: tx && tx.signatures && tx.signatures[0] || "",
          from: address(keys[0]),
          to: address(keys[1]),
          value: typeof fee === "number" ? nativeValue("0x" + fee.toString(16), 9, network.ticker) + " fee" : network.ticker,
        };
      }).filter((tx) => tx.hash);
    }

    if (requestId !== txRequestId) return;
    renderTransactions(network, transactions);
    txStatus.textContent = transactions.length
      ? network.name + " · " + blockLabel + " · " + transactions.length + " transactions"
      : network.name + " · " + blockLabel + " · no recent transactions returned";
  } catch (error) {
    if (requestId !== txRequestId) return;
    console.error("[SHIDAZONE] transaction load failed:", error);
    txStatus.textContent = "Could not load live transactions. The public RPC may be unavailable.";
  } finally {
    clearTimeout(timeout);
  }
}

rpcCopy.addEventListener("click", async () => {
  const n = NETWORKS[selectedNetwork];
  if (!n.rpc) return;
  try {
    await navigator.clipboard.writeText(n.rpc);
    rpcCopy.textContent = "Copied";
    setTimeout(() => { rpcCopy.text = "Copy"; rpcCopy.textContent = "Copy"; }, 1200);
  } catch (error) {
    rpcCopy.textContent = "Copy failed";
  }
});

/* ---------- Wallet detection and live balances ---------- */
const walletPanel = document.getElementById("walletPanel");
const walletStatus = document.getElementById("walletStatus");
const walletAddresses = document.getElementById("walletAddresses");
const walletDetectionStatus = document.getElementById("walletDetectionStatus");
const walletProviderList = document.getElementById("walletProviderList");
const walletLookupForm = document.getElementById("walletLookupForm");
const walletLookupInput = document.getElementById("walletLookupInput");
const nativeBalances = document.getElementById("nativeBalances");
const tokenBalances = document.getElementById("tokenBalances");
const tokenAddressInput = document.getElementById("tokenAddress");
const tokenNetworkLabel = document.getElementById("tokenNetworkLabel");
const walletConnections = {
  evm: "", sol: "", btc: "",
  evmProvider: null, solProvider: null, btcProvider: null,
  evmName: "", solName: "", btcName: "",
};
let publicWalletSearch = null;
const walletProviders = { evm: [], sol: [], btc: [] };
let walletBalanceRequestId = 0;
let walletBalanceController = null;
let walletRefreshTimer = null;
let walletRestoreTimer = null;
const walletEvmEventsAttached = new WeakSet();
const walletSolanaEventsAttached = new WeakSet();
const walletBitcoinEventsAttached = new WeakSet();
const tokenWatchlistKey = "sz-token-watchlist";
const solanaTokenPrograms = [
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
];

function registerWalletProvider(type, provider, name) {
  if (!provider || (typeof provider !== "object" && typeof provider !== "function")) return;
  const canConnect = type === "evm" ? typeof provider.request === "function"
    : type === "sol" ? typeof provider.connect === "function"
      : typeof provider.requestAccounts === "function" || typeof provider.connect === "function";
  if (!canConnect) return;
  if (walletProviders[type].some((entry) => entry.provider === provider)) return;
  walletProviders[type].push({ provider: provider, name: name || type + " wallet" });
  renderWalletProviders();
}

function renderWalletProviders() {
  walletProviderList.replaceChildren();
  const typeNames = { evm: "EVM", sol: "Solana", btc: "Bitcoin" };
  const connectButtons = {
    evm: document.getElementById("connectEvm"),
    sol: document.getElementById("connectSolana"),
    btc: document.getElementById("connectBitcoin"),
  };
  let count = 0;
  Object.keys(walletProviders).forEach((type) => {
    walletProviders[type].forEach((entry) => {
      count++;
      const button = document.createElement("button");
      button.className = "wallet-connect";
      button.type = "button";
      button.textContent = typeNames[type] + " · " + entry.name;
      button.addEventListener("click", () => {
        if (type === "evm") connectEvmWallet(entry);
        else if (type === "sol") connectSolanaWallet(entry);
        else connectBitcoinWallet(entry);
      });
      walletProviderList.appendChild(button);
    });
    connectButtons[type].hidden = walletProviders[type].length > 0;
  });
  walletDetectionStatus.textContent = count
    ? count + " compatible wallet provider" + (count === 1 ? "" : "s") +
      " detected. Connect one to load its live balances."
    : "No compatible wallet extension detected.";
}

function scheduleWalletRestore() {
  if (walletRestoreTimer) clearTimeout(walletRestoreTimer);
  walletRestoreTimer = setTimeout(() => {
    walletRestoreTimer = null;
    restorePreviouslyConnectedWallets();
  }, 350);
}

function detectWalletProviders() {
  const injectedEvm = window.ethereum;
  if (injectedEvm && Array.isArray(injectedEvm.providers)) {
    injectedEvm.providers.forEach((provider, index) =>
      registerWalletProvider("evm", provider, provider.info && provider.info.name ||
        provider.isMetaMask && "MetaMask" || "EVM wallet " + (index + 1))
    );
  } else if (injectedEvm) {
    registerWalletProvider("evm", injectedEvm,
      injectedEvm.info && injectedEvm.info.name ||
      injectedEvm.isMetaMask && "MetaMask" || "Browser EVM wallet");
  }

  const solanaCandidates = [
    [window.phantom && window.phantom.solana, "Phantom"],
    [window.solflare, "Solflare"],
    [window.backpack && window.backpack.solana, "Backpack"],
    [window.solana, window.solana && window.solana.isPhantom ? "Phantom" : "Solana wallet"],
  ];
  solanaCandidates.forEach(([provider, name]) =>
    registerWalletProvider("sol", provider, name)
  );

  const bitcoinCandidates = [
    [window.unisat, "UniSat"],
    [window.okxwallet && window.okxwallet.bitcoin, "OKX"],
    [window.XverseProviders && window.XverseProviders.BitcoinProvider, "Xverse"],
    [window.BitcoinProvider, "Bitcoin wallet"],
  ];
  bitcoinCandidates.forEach(([provider, name]) =>
    registerWalletProvider("btc", provider, name)
  );

  window.dispatchEvent(new Event("eip6963:requestProvider"));
  renderWalletProviders();
  scheduleWalletRestore();
}

window.addEventListener("eip6963:announceProvider", (event) => {
  const detail = event.detail;
  if (!detail || !detail.provider) return;
  registerWalletProvider("evm", detail.provider,
    detail.info && detail.info.name || "EVM wallet");
  scheduleWalletRestore();
});

function connectedWalletCount() {
  return [walletConnections.evm, walletConnections.sol, walletConnections.btc].filter(Boolean).length;
}

function getWalletAddressType(address) {
  const value = (address || "").trim();
  if (/^0x[0-9a-f]{40}$/i.test(value)) return "evm";
  if (/^(bc1)[0-9ac-hj-np-z]{11,71}$/i.test(value)) return "btc";
  if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(value)) {
    return value.length >= 32 ? "sol_btc" : "btc";
  }
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return "sol";
  return "";
}

function getWalletAddressForType(type) {
  if (publicWalletSearch) {
    return publicWalletSearch.type === type ||
      (publicWalletSearch.type === "sol_btc" && (type === "sol" || type === "btc"))
      ? publicWalletSearch.address : "";
  }
  return walletConnections[type];
}

function setPublicWalletSearch(address) {
  const value = (address || "").trim();
  const type = getWalletAddressType(value);
  if (!type) return false;
  const normalizedAddress = type === "btc" && value.slice(0, 3).toLowerCase() === "bc1"
    ? value.toLowerCase() : value;
  publicWalletSearch = { address: normalizedAddress, type: type };
  walletLookupInput.value = normalizedAddress;
  renderWalletAddresses();
  return true;
}

function clearPublicWalletSearch() {
  publicWalletSearch = null;
  walletLookupInput.value = "";
  renderWalletAddresses();
}

function renderWalletAddresses() {
  walletAddresses.replaceChildren();
  const entries = publicWalletSearch
    ? [["Public " + ({ evm: "EVM", sol: "Solana", btc: "Bitcoin", sol_btc: "Solana / Bitcoin" }[publicWalletSearch.type]) + " lookup", publicWalletSearch.address]]
    : [
    [walletConnections.evmName || "EVM", walletConnections.evm],
    [walletConnections.solName || "Solana", walletConnections.sol],
    [walletConnections.btcName || "Bitcoin", walletConnections.btc],
  ];
  entries.forEach(([name, address]) => {
    if (!address) return;
    const row = document.createElement("div");
    row.className = "wallet-address";
    const label = document.createElement("b");
    label.textContent = name;
    const value = document.createElement("span");
    value.textContent = address;
    row.append(label, value);
    walletAddresses.appendChild(row);
  });
}

function renderWalletRows(target, rows, emptyMessage) {
  target.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "wallet-empty";
    empty.textContent = emptyMessage;
    target.appendChild(empty);
    return;
  }
  rows.forEach((item) => {
    const row = document.createElement("div");
    row.className = "wallet-balance-row";
    const label = document.createElement("span");
    label.className = "wallet-balance-label";
    label.textContent = item.label;
    const amount = document.createElement("span");
    amount.className = "wallet-balance-amount";
    amount.textContent = item.amount;
    row.append(label, amount);
    target.appendChild(row);
  });
}

function getTokenWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(tokenWatchlistKey) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return saved;
  } catch (error) {
    console.error("[SHIDAZONE] token watchlist could not be read:", error);
    return {};
  }
}

function formatTokenAmount(rawValue, decimals, ticker) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
    throw new Error("Token decimals are invalid");
  }
  const raw = BigInt(rawValue);
  const unit = 10n ** BigInt(decimals);
  const whole = raw / unit;
  const fraction = (raw % unit).toString().padStart(decimals, "0").slice(0, 8).replace(/0+$/, "");
  return (fraction ? whole.toString() + "." + fraction : whole.toString()) + " " + ticker;
}

function decodeTokenSymbol(encoded) {
  if (typeof encoded !== "string" || !/^0x[0-9a-f]*$/i.test(encoded)) return "";
  const data = encoded.slice(2);
  if (data.length < 64) return "";
  let start = 0;
  let length = 32;
  try {
    const offset = Number(BigInt("0x" + data.slice(0, 64))) * 2;
    if (Number.isSafeInteger(offset) && offset + 64 <= data.length) {
      const dynamicLength = Number(BigInt("0x" + data.slice(offset, offset + 64)));
      if (Number.isSafeInteger(dynamicLength) && dynamicLength >= 0 && offset + 64 + dynamicLength * 2 <= data.length) {
        start = offset + 64;
        length = dynamicLength;
      }
    }
  } catch (error) {
    start = 0;
  }
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) bytes[i] = parseInt(data.slice(start + i * 2, start + i * 2 + 2), 16);
  return new TextDecoder().decode(bytes).replace(/\0/g, "").trim();
}

async function readErc20Balance(network, tokenAddress, owner, signal) {
  const ownerWord = owner.slice(2).toLowerCase().padStart(64, "0");
  const balanceHex = await rpcRequest(network, "eth_call", [
    { to: tokenAddress, data: "0x70a08231" + ownerWord },
    "latest",
  ], signal);
  if (!/^0x[0-9a-f]+$/i.test(balanceHex || "")) throw new Error("Token balance response is invalid");
  const [decimalsHex, symbolHex] = await Promise.all([
    rpcRequest(network, "eth_call", [{ to: tokenAddress, data: "0x313ce567" }, "latest"], signal),
    rpcRequest(network, "eth_call", [{ to: tokenAddress, data: "0x95d89b41" }, "latest"], signal)
      .catch(() => ""),
  ]);
  if (!/^0x[0-9a-f]+$/i.test(decimalsHex || "")) throw new Error("Token decimals are unavailable");
  const decimals = Number(BigInt(decimalsHex));
  const symbol = decodeTokenSymbol(symbolHex) || shortValue(tokenAddress);
  return {
    label: network.name + " · " + symbol,
    amount: formatTokenAmount(BigInt(balanceHex), decimals, symbol),
    contract: tokenAddress.toLowerCase(),
  };
}

async function readIndexedTokenBalances(network, address, signal) {
  const url = network.tokenApi.replace("{address}", encodeURIComponent(address));
  const values = await fetchJson(url, signal);
  if (!Array.isArray(values)) throw new Error("Token balance index returned an invalid response");
  return values.filter((item) => {
    try { return BigInt(item.value || 0) > 0n; } catch (error) { return false; }
  }).slice(0, 12).map((item) => {
    const token = item.token || {};
    const symbol = token.symbol || token.name || shortValue(token.address_hash || "");
    return {
      label: network.name + " · " + symbol,
      amount: formatTokenAmount(item.value, Number(token.decimals), symbol),
      contract: (token.address_hash || "").toLowerCase(),
    };
  });
}

async function readSolanaTokenBalances(address, signal) {
  const results = await Promise.allSettled(solanaTokenPrograms.map(async (programId) => {
    const result = await rpcRequest(NETWORKS.sol, "getTokenAccountsByOwner", [
      address,
      { programId: programId },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ], signal);
    if (!result || !Array.isArray(result.value)) throw new Error("Solana token accounts are unavailable");
    return result.value;
  }));
  const accountSets = results.filter((result) => result.status === "fulfilled").map((result) => result.value);
  if (!accountSets.length) throw results[0].reason;
  if (accountSets.length < results.length) {
    console.warn("[SHIDAZONE] Some Solana token programs could not be queried:", results.filter((result) => result.status === "rejected"));
  }
  const tokens = new Map();
  accountSets.flat().forEach((account) => {
    const info = account.account && account.account.data && account.account.data.parsed &&
      account.account.data.parsed.info;
    const amount = info && info.tokenAmount;
    if (!info || !info.mint || !amount || !amount.amount) return;
    const existing = tokens.get(info.mint) || { raw: 0n, decimals: Number(amount.decimals) };
    existing.raw += BigInt(amount.amount);
    tokens.set(info.mint, existing);
  });
  return {
    items: Array.from(tokens.entries()).filter(([, token]) => token.raw > 0n).map(([mint, token]) => ({
      label: "Solana · " + shortValue(mint),
      amount: formatTokenAmount(token.raw, token.decimals, "tokens"),
      contract: mint,
    })),
    partial: accountSets.length < results.length,
  };
}

async function refreshWalletBalances() {
  const requestId = ++walletBalanceRequestId;
  if (walletBalanceController) walletBalanceController.abort();
  const controller = new AbortController();
  walletBalanceController = controller;
  const timeout = setTimeout(() => controller.abort(), 20000);
  const errors = [];
  const hasBalanceSource = connectedWalletCount() || Boolean(publicWalletSearch);
  walletStatus.textContent = hasBalanceSource
    ? "Refreshing live balances for the selected address…"
    : "Connect a wallet or search a public address to load balances.";
  tokenNetworkLabel.textContent = "ERC-20 imports apply to " + NETWORKS[selectedNetwork].name + ".";

  try {
    const nativeRows = await Promise.all(Object.entries(NETWORKS).map(async ([id, network]) => {
      const walletType = network.rpcType === "evm" ? "evm"
        : network.rpcType === "solana" ? "sol" : "btc";
      const walletAddress = getWalletAddressForType(walletType);
      if (!walletAddress) {
        const amount = publicWalletSearch
          ? "Not applicable for searched address"
          : "Connect " + (walletType === "evm" ? "EVM" : network.name) + " wallet";
        return { label: network.name + " · " + network.ticker, amount: amount };
      }
      try {
        let rawBalance;
        if (network.rpcType === "evm") {
          rawBalance = await rpcRequest(network, "eth_getBalance", [walletAddress, "latest"], controller.signal);
        } else if (network.rpcType === "solana") {
          const result = await rpcRequest(network, "getBalance", [walletAddress, { commitment: "confirmed" }], controller.signal);
          rawBalance = "0x" + BigInt(result.value).toString(16);
        } else {
          const summary = await fetchNetworkJson(network, "/address/" + encodeURIComponent(walletAddress), controller.signal);
          const confirmed = (summary.chain_stats.funded_txo_sum || 0) - (summary.chain_stats.spent_txo_sum || 0);
          const pending = (summary.mempool_stats.funded_txo_sum || 0) - (summary.mempool_stats.spent_txo_sum || 0);
          rawBalance = "0x" + BigInt(confirmed + pending).toString(16);
        }
        let amount = nativeValue(rawBalance, network.decimals, network.ticker);
        const nativeAmount = Number(BigInt(rawBalance)) / (10 ** network.decimals);
        const price = MARKET_DATA[id] && MARKET_DATA[id].price;
        if (Number.isFinite(price) && Number.isFinite(nativeAmount)) amount += " · " + formatUsd(nativeAmount * price);
        return { label: network.name + " · " + network.ticker, amount: amount };
      } catch (error) {
        if (network.rpcType === "bitcoin" && publicWalletSearch && publicWalletSearch.type === "sol_btc" &&
            /Data source returned (400|404)/.test(error.message || "")) {
          return { label: network.name + " · " + network.ticker, amount: nativeValue("0x0", network.decimals, network.ticker) };
        }
        console.warn("[SHIDAZONE] native wallet balance unavailable:", id, error);
        errors.push(network.name + " native balance");
        return { label: network.name + " · " + network.ticker, amount: "Unavailable" };
      }
    }));

    if (requestId !== walletBalanceRequestId) return;
    renderWalletRows(nativeBalances, nativeRows, "Connect a wallet to view native balances.");

    const tokenRows = [];
    const evmWalletAddress = getWalletAddressForType("evm");
    if (evmWalletAddress) {
      const indexed = await Promise.all(Object.entries(NETWORKS).map(async ([, network]) => {
        if (network.rpcType !== "evm" || !network.tokenApi) return [];
        try {
          return await readIndexedTokenBalances(network, evmWalletAddress, controller.signal);
        } catch (error) {
          console.warn("[SHIDAZONE] indexed token balances unavailable:", network.name, error);
          errors.push(network.name + " token index");
          return [];
        }
      }));
      indexed.flat().forEach((item) => tokenRows.push(item));

      const watchlist = getTokenWatchlist();
      const imported = await Promise.all(Object.entries(watchlist).flatMap(([networkId, addresses]) => {
        const network = NETWORKS[networkId];
        if (!network || network.rpcType !== "evm" || !Array.isArray(addresses)) return [];
        return addresses.filter((address) => /^0x[0-9a-f]{40}$/i.test(address)).map(async (address) => {
          try {
            return await readErc20Balance(network, address, evmWalletAddress, controller.signal);
          } catch (error) {
            console.warn("[SHIDAZONE] imported token balance unavailable:", network.name, address, error);
            errors.push(network.name + " imported token");
            return { label: network.name + " · " + shortValue(address), amount: "Unavailable", contract: address.toLowerCase() };
          }
        });
      }));
      imported.forEach((item) => tokenRows.push(item));
    }
    const solanaWalletAddress = getWalletAddressForType("sol");
    if (solanaWalletAddress) {
      try {
        const solanaTokens = await readSolanaTokenBalances(solanaWalletAddress, controller.signal);
        tokenRows.push(...solanaTokens.items);
        if (solanaTokens.partial) errors.push("Solana token index");
      } catch (error) {
        console.warn("[SHIDAZONE] Solana token balances unavailable:", error);
        errors.push("Solana token accounts");
      }
    }

    if (requestId !== walletBalanceRequestId) return;
    renderWalletRows(nativeBalances, nativeRows, "Connect a wallet to view native balances.");
    const uniqueTokens = new Map();
    tokenRows.forEach((item) => uniqueTokens.set(item.label + ":" + item.contract, item));
    renderWalletRows(tokenBalances, Array.from(uniqueTokens.values()), publicWalletSearch
      ? "No indexed or imported token balances were found for this searched address."
      : "No indexed or imported token balances were found for connected wallets.");
    walletStatus.textContent = errors.length
      ? "Some balances are unavailable: " + errors.slice(0, 3).join(", ") +
        (errors.length > 3 ? " and " + (errors.length - 3) + " more." : ".")
      : hasBalanceSource ? "Live balances loaded for the selected address." : "Connect a wallet or search a public address.";
  } catch (error) {
    if (requestId !== walletBalanceRequestId) return;
    console.error("[SHIDAZONE] wallet balance refresh failed:", error);
    walletStatus.textContent = "Balance refresh failed. " + error.message;
  } finally {
    clearTimeout(timeout);
  }
}

function openWalletPanel(address) {
  if (typeof address === "string" && !setPublicWalletSearch(address)) {
    walletStatus.textContent = "Enter a valid EVM, Solana, or Bitcoin address.";
    return;
  }
  if (!txPanel.hidden) closeTransactions();
  setCategory(null);
  setArcOpen(true);
  walletPanel.hidden = false;
  detectWalletProviders();
  refreshWalletBalances();
  if (!walletRefreshTimer) {
    walletRefreshTimer = setInterval(() => {
      if (!walletPanel.hidden && (connectedWalletCount() || publicWalletSearch)) refreshWalletBalances();
    }, 30000);
  }
}

function setEvmWallet(entry, accounts) {
  const provider = entry.provider;
  const account = Array.isArray(accounts) && accounts[0] || "";
  walletConnections.evm = account;
  walletConnections.evmProvider = account ? provider : null;
  walletConnections.evmName = account ? entry.name : "";
  if (!walletEvmEventsAttached.has(provider) && typeof provider.on === "function") {
    walletEvmEventsAttached.add(provider);
    provider.on("accountsChanged", (nextAccounts) => {
      if (walletConnections.evmProvider !== provider) return;
      walletConnections.evm = nextAccounts && nextAccounts[0] || "";
      if (!walletConnections.evm) {
        walletConnections.evmProvider = null;
        walletConnections.evmName = "";
      }
      renderWalletAddresses();
      refreshWalletBalances();
    });
  }
}

function setSolanaWallet(entry, key) {
  const address = key && key.toString() || "";
  const provider = entry.provider;
  walletConnections.sol = address;
  walletConnections.solProvider = address ? provider : null;
  walletConnections.solName = address ? entry.name : "";
  if (!walletSolanaEventsAttached.has(provider) && typeof provider.on === "function") {
    walletSolanaEventsAttached.add(provider);
    provider.on("accountChanged", (nextKey) => {
      if (walletConnections.solProvider !== provider) return;
      setSolanaWallet(entry, nextKey);
      renderWalletAddresses();
      refreshWalletBalances();
    });
  }
}

function setBitcoinWallet(entry, accounts) {
  const first = Array.isArray(accounts) ? accounts[0]
    : accounts && Array.isArray(accounts.accounts) ? accounts.accounts[0]
      : accounts;
  const address = typeof first === "string" ? first
    : first && (first.address || first.addresses && first.addresses[0] && first.addresses[0].address) || "";
  const provider = entry.provider;
  walletConnections.btc = address;
  walletConnections.btcProvider = address ? provider : null;
  walletConnections.btcName = address ? entry.name : "";
  if (!walletBitcoinEventsAttached.has(provider) && typeof provider.on === "function") {
    walletBitcoinEventsAttached.add(provider);
    provider.on("accountsChanged", (nextAccounts) => {
      if (walletConnections.btcProvider !== provider) return;
      setBitcoinWallet(entry, nextAccounts);
      renderWalletAddresses();
      refreshWalletBalances();
    });
  }
}

async function restorePreviouslyConnectedWallets() {
  if (publicWalletSearch) return;
  let changed = false;
  if (!walletConnections.evm) {
    for (const entry of walletProviders.evm) {
      if (!entry.provider || typeof entry.provider.request !== "function") continue;
      try {
        const accounts = await entry.provider.request({ method: "eth_accounts" });
        if (Array.isArray(accounts) && accounts[0]) {
          setEvmWallet(entry, accounts);
          changed = true;
          break;
        }
      } catch (error) {
        console.debug("[SHIDAZONE] silent EVM wallet reconnection unavailable:", entry.name, error);
      }
    }
  }
  if (!walletConnections.sol) {
    const entry = walletProviders.sol.find((item) => item.provider && item.provider.publicKey);
    if (entry) {
      setSolanaWallet(entry, entry.provider.publicKey);
      changed = changed || Boolean(walletConnections.sol);
    }
  }
  if (!walletConnections.btc) {
    for (const entry of walletProviders.btc) {
      if (!entry.provider || typeof entry.provider.getAccounts !== "function") continue;
      try {
        const accounts = await entry.provider.getAccounts();
        if (accounts && (Array.isArray(accounts) ? accounts.length : true)) {
          setBitcoinWallet(entry, accounts);
          changed = changed || Boolean(walletConnections.btc);
          break;
        }
      } catch (error) {
        console.debug("[SHIDAZONE] silent Bitcoin wallet reconnection unavailable:", entry.name, error);
      }
    }
  }
  if (changed) {
    renderWalletAddresses();
    refreshWalletBalances();
  }
}

async function connectEvmWallet(entry) {
  try {
    entry = entry || walletProviders.evm[0] || (window.ethereum
      ? { provider: window.ethereum, name: "Browser EVM wallet" }
      : null);
    if (!entry || !entry.provider || typeof entry.provider.request !== "function") {
      throw new Error("No EVM wallet extension was detected");
    }
    const accounts = await entry.provider.request({ method: "eth_requestAccounts" });
    if (!Array.isArray(accounts) || !accounts[0]) throw new Error("The wallet returned no account");
    setEvmWallet(entry, accounts);
    clearPublicWalletSearch();
    renderWalletAddresses();
    await refreshWalletBalances();
  } catch (error) {
    console.error("[SHIDAZONE] EVM wallet connection failed:", error);
    walletStatus.textContent = "EVM wallet connection failed: " + error.message;
  }
}

async function connectSolanaWallet(entry) {
  try {
    entry = entry || walletProviders.sol[0] || null;
    const provider = entry && entry.provider;
    if (!provider || typeof provider.connect !== "function") {
      throw new Error("No Solana wallet extension was detected");
    }
    const response = await provider.connect();
    const publicKey = response && response.publicKey || provider.publicKey;
    walletConnections.solProvider = provider;
    setSolanaWallet(entry, publicKey);
    if (!walletConnections.sol) throw new Error("The wallet returned no public key");
    clearPublicWalletSearch();
    renderWalletAddresses();
    await refreshWalletBalances();
  } catch (error) {
    console.error("[SHIDAZONE] Solana wallet connection failed:", error);
    walletStatus.textContent = "Solana wallet connection failed: " + error.message;
  }
}

async function connectBitcoinWallet(entry) {
  try {
    entry = entry || walletProviders.btc[0] || null;
    const provider = entry && entry.provider;
    if (!provider) throw new Error("No compatible Bitcoin wallet was detected");
    const accounts = typeof provider.requestAccounts === "function"
      ? await provider.requestAccounts()
      : typeof provider.connect === "function" ? await provider.connect()
        : null;
    if (!accounts) throw new Error("This Bitcoin wallet does not expose an account connection method");
    setBitcoinWallet(entry, accounts);
    if (!walletConnections.btc) throw new Error("The wallet returned no address");
    clearPublicWalletSearch();
    renderWalletAddresses();
    await refreshWalletBalances();
  } catch (error) {
    console.error("[SHIDAZONE] Bitcoin wallet connection failed:", error);
    walletStatus.textContent = "Bitcoin wallet connection failed: " + error.message;
  }
}

document.getElementById("connectEvm").addEventListener("click", connectEvmWallet);
document.getElementById("connectSolana").addEventListener("click", connectSolanaWallet);
document.getElementById("connectBitcoin").addEventListener("click", connectBitcoinWallet);
document.getElementById("refreshWallet").addEventListener("click", refreshWalletBalances);
walletLookupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const address = walletLookupInput.value.trim();
  if (!setPublicWalletSearch(address)) {
    walletStatus.textContent = "Enter a valid EVM, Solana, or Bitcoin address.";
    return;
  }
  refreshWalletBalances();
});
document.getElementById("clearWalletSearch").addEventListener("click", () => {
  clearPublicWalletSearch();
  refreshWalletBalances();
});
document.getElementById("walletClose").addEventListener("click", () => {
  walletPanel.hidden = true;
  if (walletRefreshTimer) clearInterval(walletRefreshTimer);
  walletRefreshTimer = null;
  if (walletBalanceController) walletBalanceController.abort();
});
document.getElementById("addTokenForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const network = NETWORKS[selectedNetwork];
  const address = tokenAddressInput.value.trim();
  if (!network || network.rpcType !== "evm") {
    walletStatus.textContent = "Select an EVM network before importing an ERC-20 token.";
    return;
  }
  if (!/^0x[0-9a-f]{40}$/i.test(address)) {
    walletStatus.textContent = "Enter a valid 20-byte EVM token contract address.";
    return;
  }
  const watchlist = getTokenWatchlist();
  const addresses = Array.isArray(watchlist[selectedNetwork]) ? watchlist[selectedNetwork] : [];
  if (!addresses.some((item) => item.toLowerCase() === address.toLowerCase())) {
    addresses.push(address);
    watchlist[selectedNetwork] = addresses;
    try {
      localStorage.setItem(tokenWatchlistKey, JSON.stringify(watchlist));
    } catch (error) {
      walletStatus.textContent = "Token could not be saved in this browser: " + error.message;
      return;
    }
  }
  tokenAddressInput.value = "";
  refreshWalletBalances();
});

/* ---------- Select a network: move the tick + update the stats ---------- */
function selectNetwork(id) {
  if (!NETWORKS[id]) return;
  selectedNetwork = id;
  document.querySelectorAll("[data-network]").forEach((el) => {
    el.classList.toggle("is-selected", el.getAttribute("data-network") === id);
  });
  renderStats(id);
  document.getElementById("addTokenForm").hidden = NETWORKS[id].rpcType !== "evm";
  tokenNetworkLabel.textContent = "ERC-20 imports apply to " + NETWORKS[id].name + ".";
  checkRpc(id);
  if (!walletPanel.hidden) refreshWalletBalances();
  if (!txPanel.hidden) {
    txNetworkSelect.value = id;
    loadTransactions();
  }
  if (!document.getElementById("chartPanel").hidden) drawChart();
}

document.querySelectorAll("[data-network]").forEach((el) => {
  el.addEventListener("click", () => selectNetwork(el.getAttribute("data-network")));
});

checkRpc(selectedNetwork);

/* ---------- 4th circle "+": expand / collapse the more-networks strip ---------- */
const moreStrip = document.getElementById("moreNetworks");
const moreToggle = document.getElementById("moreToggle");

function toggleMoreNetworks(force) {
  const open = typeof force === "boolean" ? force : moreStrip.hidden;
  moreStrip.hidden = !open;
  moreToggle.classList.toggle("is-open", open);
  moreToggle.setAttribute("aria-expanded", String(open));
}

moreToggle.addEventListener("click", (e) => {
  e.stopPropagation(); // don't also select POL when tapping "+"
  toggleMoreNetworks();
});
moreToggle.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); toggleMoreNetworks(); }
});

/* ---------- Search: Ctrl/Cmd + K (and the top search icon) focuses the bar ---------- */
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const txSearchTerms = ["tx", "transaction", "transactions", "explorer"];
const walletSearchTerms = ["wallet", "balance", "address"];
const txSearchTitle = document.getElementById("txSearchTitle");
const txSearchHint = document.getElementById("txSearchHint");
const txSearchResult = document.getElementById("txSearchResult");
const walletSearchTitle = document.getElementById("walletSearchTitle");
const walletSearchHint = document.getElementById("walletSearchHint");
const walletSearchResult = document.getElementById("walletSearchResult");

function isTransactionHash(query) {
  return /^0x[0-9a-f]{64}$/i.test(query) || /^[0-9a-f]{64}$/i.test(query) ||
    /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(query);
}

function updateSearchResults() {
  const rawQuery = searchInput.value.trim();
  const query = rawQuery.toLowerCase();
  const isHash = isTransactionHash(rawQuery);
  const walletType = getWalletAddressType(rawQuery);
  const showTxExplorer = isHash || (query.length >= 2 &&
    txSearchTerms.some((term) => term.includes(query) || query.includes(term)));
  const showWalletSearch = Boolean(walletType) || (query.length >= 2 &&
    walletSearchTerms.some((term) => term.includes(query) || query.includes(term)));
  txSearchTitle.textContent = isHash ? "View transaction details" : "TX Explorer";
  txSearchHint.textContent = isHash ? "Look up this transaction across configured chains" : "Open live transaction feed";
  const walletTypeNames = { evm: "EVM", sol: "Solana", btc: "Bitcoin", sol_btc: "Solana / Bitcoin" };
  walletSearchTitle.textContent = walletType ? "View " + walletTypeNames[walletType] + " wallet balance" : "Search wallet balance";
  walletSearchHint.textContent = walletType
    ? "Look up this public address on supported networks"
    : "Connect a wallet or enter a public address";
  txSearchResult.hidden = !showTxExplorer;
  walletSearchResult.hidden = !showWalletSearch;
  searchResults.hidden = !query || (!showTxExplorer && !showWalletSearch);
}

searchInput.addEventListener("input", updateSearchResults);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !searchResults.hidden) {
    event.preventDefault();
    if (!walletSearchResult.hidden) walletSearchResult.click();
    else txSearchResult.click();
  }
  if (event.key === "Escape") {
    searchInput.value = "";
    updateSearchResults();
    searchInput.blur();
  }
});
txSearchResult.addEventListener("click", (event) => {
  const query = searchInput.value.trim();
  event.stopImmediatePropagation();
  searchResults.hidden = true;
  searchInput.value = "";
  openTransactions(isTransactionHash(query) ? query : null);
});
walletSearchResult.addEventListener("click", () => {
  const query = searchInput.value.trim();
  searchResults.hidden = true;
  searchInput.value = "";
  openWalletPanel(getWalletAddressType(query) ? query : undefined);
});

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchInput.focus();
  }
});
document.getElementById("topSearchBtn").addEventListener("click", () => searchInput.focus());

/* ---------- Arc open/close (center logo) ----------
   Homepage: arc open (7 buttons) + stats + Swap/Staking/Bridge/DeFi Hub/TX.
   Closed:   only 3 circles remain — AI (left) | logo (center) | Profile
             (right) — and the action pills are replaced by the chart.
   Center-logo click: 1st press takes you back to the homepage,
   a press on the homepage closes the circles (see listener below). */
const arcNav = document.getElementById("arcNav");
const chartPanel = document.getElementById("chartPanel");
const actionsPanel = document.getElementById("actionsPanel");
const centerLogoBtn = document.getElementById("centerLogoBtn");
let arcOpen = true;

function setArcOpen(open) {
  arcOpen = open;
  arcNav.classList.toggle("is-closed", !open);
  chartPanel.hidden = open;
  actionsPanel.hidden = !open;
  centerLogoBtn.setAttribute("aria-expanded", String(open));
  if (!open) requestAnimationFrame(drawChart);
}

/* Center logo behaviour (owner request):
   - 1st press while away from home (bubbles open, or arc closed):
     close the bubbles and return to the homepage (arc open,
     normal stats + action pills).
   - Press while already on the homepage: close the circles
     (arc closes to AI | logo | Profile, chart shows instead).
   Pressing it again from there lands back on the homepage. */
centerLogoBtn.addEventListener("click", () => {
  const isHome = arcOpen && !activeCategory;
  if (!isHome) {
    setCategory(null);   // close bubbles, clear active icon
    setArcOpen(true);    // back to homepage: arc open, stats + pills
  } else {
    setArcOpen(false);   // on homepage: close the circles -> chart
  }
});

/* ---------- Network chart (canvas, no library) ---------- */
function drawChart() {
  const canvas = document.getElementById("networkChart");
  const data = NETWORK_CHARTS[selectedNetwork] || NETWORK_CHARTS.eth;
  const net = NETWORKS[selectedNetwork];
  const market = MARKET_DATA[selectedNetwork] || {};
  if (net) {
    document.getElementById("chartTitle").textContent = net.name;
    document.getElementById("chartPrice").textContent = formatUsd(market.price);
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0) return;
  const dpr = window.devicePixelRatio || 1;
  const W = rect.width, H = rect.height;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const pts = market.sparkline;
  const dark = document.documentElement.dataset.theme === "dark";
  ctx.strokeStyle = dark ? "#2A313B" : "#E6E8EC"; ctx.lineWidth = 1;
  for (let g = 1; g <= 3; g++) {
    const y = (H / 4) * g;
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke();
  }
  if (!Array.isArray(pts) || pts.length < 2) {
    ctx.fillStyle = dark ? "#7D8794" : "#9AA1AD";
    ctx.font = "300 11px 'Instrument Sans', sans-serif";
    ctx.fillText("Live chart data unavailable", 8, H / 2);
    return;
  }

  const min = Math.min.apply(null, pts), max = Math.max.apply(null, pts);
  const pad = (max - min) * 0.18 || 1;
  const lo = min - pad, hi = max + pad;
  const px = (i) => (i / (pts.length - 1)) * (W - 16) + 8;
  const py = (v) => H - 10 - ((v - lo) / (hi - lo)) * (H - 24);

  /* filled area */
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, data.color + "2E");
  grad.addColorStop(1, data.color + "00");
  ctx.beginPath();
  pts.forEach((v, i) => { i === 0 ? ctx.moveTo(px(i), py(v)) : ctx.lineTo(px(i), py(v)); });
  ctx.lineTo(px(pts.length - 1), H - 6);
  ctx.lineTo(px(0), H - 6);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  /* line */
  ctx.beginPath();
  pts.forEach((v, i) => { i === 0 ? ctx.moveTo(px(i), py(v)) : ctx.lineTo(px(i), py(v)); });
  ctx.strokeStyle = data.color;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.stroke();

  /* last point dot */
  const lx = px(pts.length - 1), ly = py(pts[pts.length - 1]);
  ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fillStyle = data.color; ctx.fill();
  ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.lineWidth = 2; ctx.strokeStyle = dark ? "#1A1F26" : "#FFFFFF"; ctx.stroke();

  /* min / max labels */
  ctx.fillStyle = dark ? "#7D8794" : "#9AA1AD";
  ctx.font = "300 10px 'Instrument Sans', sans-serif";
  ctx.fillText(formatUsd(max), 8, 12);
  ctx.fillText(formatUsd(min), 8, H - 2);
}

window.addEventListener("resize", () => { if (!chartPanel.hidden) drawChart(); });

/* ---------- Square tile categories (arc icons) — variant 3 ----------
   Tapping an arc icon hides everything from below the search bar
   down to the arc and shows that category's options as square
   tiles in a 2-column grid (odd last tile spans both columns).
   Profile is the exception: a rectangular panel (below).
   The search bar (above) and the arc (below) stay put. Tapping
   another icon replaces the tiles; tapping the same icon again
   closes them and brings the normal middle content back.
   Labels are kept exactly as specified by the owner. */
const CATEGORIES = {
  ai:        ["SHIDA AI", "Agent scan", "Dev workbench", "Live canvas"],
  community: ["Forum", "Massage", "Clach", "CN CWK HUB", "DOJO"],
  analysis:  ["Marketoverview", "Networkchart", "Flow& whales", "Leaderboard", "Supply"],
  trade:     ["Defi", "Swap", "Staking", "Liquidity", "OTC", "Copy trade", "Self custody"],
  orders:    ["Limit Order", "Futures", "Loans"],
  search:    ["Validator", "Governance", "Blocks", "Transactions"],
};
const CATEGORY_TITLES = {
  ai: "AI", community: "Community", analysis: "Analysis",
  trade: "Trade", orders: "Orders", search: "Search", profile: "Profile",
};

const tilePanel = document.getElementById("tilePanel");
const profilePanel = document.getElementById("profilePanel");
const phoneEl = document.querySelector(".phone");
let activeCategory = null;

function renderTiles(category) {
  tilePanel.innerHTML = "";
  const title = document.createElement("div");
  title.className = "cat-title";
  title.textContent = CATEGORY_TITLES[category] || category;
  tilePanel.appendChild(title);
  const items = CATEGORIES[category];
  const oddLast = items.length % 2 === 1;
  items.forEach((label, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tile" + (oddLast && i === items.length - 1 ? " wide" : "");
    b.textContent = label;
    b.style.animationDelay = (i * 45) + "ms";
    b.addEventListener("click", () => {
      tilePanel.querySelectorAll(".tile").forEach((x) => x.classList.remove("is-selected"));
      b.classList.add("is-selected");
      console.log("[SHIDAZONE] option:", category, ">", label);
      // TODO: each tile's own action/page goes here in the next steps
    });
    tilePanel.appendChild(b);
  });
}

function setCategory(category) {
  activeCategory = category;
  document.querySelectorAll("[data-category]").forEach((el) => {
    el.classList.toggle("is-active", el.getAttribute("data-category") === category);
  });
  if (!category) {
    tilePanel.hidden = true;
    tilePanel.innerHTML = "";
    profilePanel.hidden = true;
    phoneEl.classList.remove("has-bubbles");
    actionsPanel.hidden = !arcOpen;
    chartPanel.hidden = !(!arcOpen);
    if (!arcOpen) requestAnimationFrame(drawChart);
    return;
  }
  if (category === "profile") {
    tilePanel.hidden = true;
    tilePanel.innerHTML = "";
    profilePanel.hidden = false;
  } else {
    profilePanel.hidden = true;
    renderTiles(category);
    tilePanel.hidden = false;
  }
  phoneEl.classList.add("has-bubbles");
}

function openTransactions(txHash) {
  walletPanel.hidden = true;
  searchResults.hidden = true;
  searchInput.value = "";
  activeTxHash = txHash;
  setCategory(null);
  setArcOpen(true);
  phoneEl.classList.add("show-transactions");
  txPanel.hidden = false;
  txNetworkSelect.value = selectedNetwork;
  if (txRefreshTimer) clearInterval(txRefreshTimer);
  loadTransactions();
  txRefreshTimer = txHash ? null : setInterval(loadTransactions, 15000);
}

function closeTransactions() {
  txPanel.hidden = true;
  phoneEl.classList.remove("show-transactions");
  if (txRefreshTimer) {
    clearInterval(txRefreshTimer);
    txRefreshTimer = null;
  }
  if (txController) txController.abort();
  txRequestId++;
  activeTxHash = null;
}

txNetworkSelect.addEventListener("change", () => selectNetwork(txNetworkSelect.value));
document.getElementById("txRefresh").addEventListener("click", loadTransactions);
document.getElementById("txClose").addEventListener("click", closeTransactions);

document.querySelectorAll("[data-category]").forEach((el) => {
  el.addEventListener("click", () => {
    if (phoneEl.classList.contains("show-transactions")) closeTransactions();
    const cat = el.getAttribute("data-category");
    setCategory(activeCategory === cat ? null : cat);
  });
});

/* ---------- Floating robot (draggable; reserved) ----------
   The robot is a standalone floating button: it can be dragged
   anywhere on the side (position is saved). Tapping it must NOT
   open the AI category — its own action will be defined later. */
(function initFloatBot() {
  const bot = document.getElementById("floatBot");
  if (!bot) return;
  const phone = document.querySelector(".phone");
  let pid = null, startX = 0, startY = 0, origX = 0, origY = 0, moved = false, suppressClick = false;

  function place(x, y) {
    bot.style.right = "auto";
    bot.style.left = x + "px";
    bot.style.top = y + "px";
  }
  function clamp(v, max) { return Math.max(0, Math.min(v, max)); }

  /* restore saved position */
  try {
    let savedValue = localStorage.getItem("sz-bot-pos");
    if (savedValue === null) {
      savedValue = localStorage.getItem("az-bot-pos");
      if (savedValue !== null) {
        localStorage.setItem("sz-bot-pos", savedValue);
        localStorage.removeItem("az-bot-pos");
      }
    }
    const saved = JSON.parse(savedValue || "null");
    if (saved && phone) {
      const pw = phone.clientWidth, ph = phone.clientHeight;
      const x = clamp(saved.x * pw, pw - bot.offsetWidth), y = clamp(saved.y * ph, ph - bot.offsetHeight);
      place(x, y);
    }
  } catch (e) {}

  bot.addEventListener("pointerdown", (e) => {
    pid = e.pointerId;
    bot.setPointerCapture(pid);
    const r = bot.getBoundingClientRect();
    startX = e.clientX; startY = e.clientY; origX = r.left; origY = r.top; moved = false;
    bot.classList.add("is-dragging");
  });
  bot.addEventListener("pointermove", (e) => {
    if (pid === null) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 6) moved = true;
    if (!moved) return;
    const pr = phone.getBoundingClientRect();
    place(clamp(e.clientX - pr.left - bot.offsetWidth / 2, pr.width - bot.offsetWidth),
          clamp(e.clientY - pr.top - bot.offsetHeight / 2, pr.height - bot.offsetHeight));
  });
  function endDrag(e) {
    if (pid === null) return;
    bot.classList.remove("is-dragging");
    if (moved) {
      suppressClick = true;
      try {
        const pr = phone.getBoundingClientRect();
        localStorage.setItem("sz-bot-pos", JSON.stringify({
          x: (bot.offsetLeft) / pr.width, y: (bot.offsetTop) / pr.height
        }));
      } catch (err) {}
      setTimeout(() => { suppressClick = false; }, 50);
    }
    pid = null;
  }
  bot.addEventListener("pointerup", endDrag);
  bot.addEventListener("pointercancel", endDrag);
  bot.addEventListener("click", () => {
    if (suppressClick) return;
    console.log("[SHIDAZONE] floating robot tapped (action TBD)");
    // TODO: robot's own action goes here (owner will specify later).
    // NOTE: intentionally NOT opening the AI category here.
  });
})();

/* ---------- Profile panel interactions ----------
   Layout (owner sketch): avatar with a camera in the middle at the
   top, then Name and Domain fields, then Wallet / Plans / Portfolio /
   Settings as raised rectangular boxes, with Theme in the bottom-left
   corner and Google in the bottom-right corner.
   The Wallet control opens the live balance panel; the other
   profile actions remain placeholders. */
const avatarBtn = document.getElementById("avatarBtn");
const avatarTints = ["", "#EAF0FF", "#EEF6F1", "#FFF4E5", "#F3EEFF"];
let avatarTintIndex = 0;
avatarBtn.addEventListener("click", () => {
  avatarTintIndex = (avatarTintIndex + 1) % avatarTints.length;
  avatarBtn.style.background = avatarTints[avatarTintIndex];
  console.log("[SHIDAZONE] profile: choose avatar");
});

document.querySelectorAll("[data-profile-action]").forEach((el) => {
  el.addEventListener("click", () => {
    document.querySelectorAll("[data-profile-action]").forEach((x) => x.classList.remove("is-selected"));
    el.classList.add("is-selected");
    if (el.getAttribute("data-profile-action") === "wallet") {
      openWalletPanel();
      return;
    }
    console.log("[SHIDAZONE] profile:", el.getAttribute("data-profile-action"));
  });
});

const themeBtn = document.getElementById("themeBtn");
const themeState = document.getElementById("themeState");

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (dark) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  themeBtn.classList.toggle("is-active", dark);
  themeBtn.setAttribute("aria-pressed", String(dark));
  if (themeState) themeState.textContent = dark ? "Dark" : "Light";
  try {
    let theme = localStorage.getItem("sz-theme");
    if (theme === null) {
      theme = localStorage.getItem("az-theme");
      if (theme !== null) {
        localStorage.setItem("sz-theme", theme);
        localStorage.removeItem("az-theme");
      }
    }
    localStorage.setItem("sz-theme", dark ? "dark" : "light");
  } catch (e) {}
  if (chartPanel && !chartPanel.hidden) requestAnimationFrame(drawChart);
}

themeBtn.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme !== "dark");
  console.log("[SHIDAZONE] profile: theme ->", document.documentElement.dataset.theme);
});

/* initial theme label (head script may have already set dark) */
applyTheme(document.documentElement.dataset.theme === "dark");

document.getElementById("googleBtn").addEventListener("click", () => {
  console.log("[SHIDAZONE] profile: google sign");
});

["profileName", "profileDomain"].forEach((id) => {
  document.getElementById(id).addEventListener("change", (e) => {
    console.log("[SHIDAZONE] profile field:", id, "=", e.target.value);
  });
});

/* ---------- PRO / Lite mode toggle ---------- */
const proBtn = document.getElementById("proBtn");
const liteBtn = document.getElementById("liteBtn");

function setMode(mode) {
  proBtn.classList.toggle("is-active", mode === "pro");
  liteBtn.classList.toggle("is-active", mode === "lite");
  // TODO: switch layouts/features here (PRO = full view, Lite = simple view)
}
proBtn.addEventListener("click", () => setMode("pro"));
liteBtn.addEventListener("click", () => setMode("lite"));

/* ---------- Per-network quick-action links ---------- */
const externalView = document.getElementById("externalView");
const externalTitle = document.getElementById("externalTitle");
const externalFrame = document.getElementById("externalFrame");
const landingBlock = document.getElementById("externalLanding");
const landingApp = document.getElementById("landingApp");
const landingDesc = document.getElementById("landingDesc");
const landingOpenBtn = document.getElementById("landingOpenBtn");

function closeExternal() {
  externalFrame.src = "about:blank";
  externalFrame.hidden = true;
  landingBlock.hidden = true;
  landingOpenBtn.removeAttribute("href");
  externalView.hidden = true;
}

document.getElementById("externalBack").addEventListener("click", closeExternal);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !externalView.hidden) {
    event.preventDefault();
    closeExternal();
  }
});

document.querySelectorAll("[data-action]").forEach((el) => {
  el.addEventListener("click", () => {
    const action = el.getAttribute("data-action");
    if (el.closest("#actionsPanel")) {
      openLink(action, selectedNetwork);
      return;
    }
    if (action === "tx") {
      openTransactions();
      return;
    }
    console.log("[SHIDAZONE] action:", action);
  });
});

/* initial state */
detectWalletProviders();
renderStats(selectedNetwork);
refreshMarketData();
setInterval(refreshMarketData, 30000);
window.addEventListener("online", () => {
  refreshMarketData();
  if (!txPanel.hidden) loadTransactions();
  if (!walletPanel.hidden && (connectedWalletCount() || publicWalletSearch)) refreshWalletBalances();
});
