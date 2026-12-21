/* ============================================================
   SHIDAZONE — homepage interactions (vanilla JS, no build step)

   TODO for the next steps:
   - Add named entries for the remaining networks in the "+12" placeholder.
   - Wire the [data-action] buttons to their pages:
     swap / staking / bridge / defi / tx / community / ai / chart ...
   ============================================================ */

/* ---------- Network metadata and public data sources ---------- */
const NETWORKS = {
  eth:   { name: "Ethereum",  coingeckoId: "ethereum", llamaChain: "Ethereum", rpc: "https://ethereum-rpc.publicnode.com", rpcType: "evm", explorer: "https://etherscan.io/tx/", ticker: "ETH" },
  avax:  { name: "Avalanche", coingeckoId: "avalanche-2", llamaChain: "Avalanche", rpc: "https://avalanche-c-chain-rpc.publicnode.com", rpcType: "evm", explorer: "https://snowtrace.io/tx/", ticker: "AVAX" },
  shido: { name: "Shido", coingeckoId: "shido", llamaChain: "Shido", rpc: "https://evm.shidoscan.net", rpcType: "evm", chainId: "0x2330", activityApi: "https://shidoscan.net/api/v2/transactions?filter=validated", explorer: "https://shidoscan.net/tx/", ticker: "SHIDO" },
  pol:   { name: "Polygon", coingeckoId: "polygon-ecosystem-token", llamaChain: "Polygon", rpc: "https://polygon-bor-rpc.publicnode.com", rpcType: "evm", explorer: "https://polygonscan.com/tx/", ticker: "POL" },
  /* extra networks shown in the expanded strip (4th circle) */
  bnb:   { name: "BNB Chain", coingeckoId: "binancecoin", llamaChain: "BSC", rpc: "https://bsc-rpc.publicnode.com", rpcType: "evm", explorer: "https://bscscan.com/tx/", ticker: "BNB" },
  sol:   { name: "Solana",    coingeckoId: "solana", llamaChain: "Solana", rpc: "https://solana-rpc.publicnode.com", rpcType: "solana", explorer: "https://explorer.solana.com/tx/", ticker: "SOL" },
  arb:   { name: "Arbitrum",  coingeckoId: "arbitrum", llamaChain: "Arbitrum", rpc: "https://arbitrum-one-rpc.publicnode.com", rpcType: "evm", explorer: "https://arbiscan.io/tx/", ticker: "ETH" },
};


/* Chart colors; live price series are loaded with the market data. */
const NETWORK_CHARTS = {
  eth: { color: "#627EEA" },
  avax: { color: "#E84142" },
  shido: { color: "#7C5CFF" },
  pol: { color: "#8247E5" },
  bnb: { color: "#B8860B" },
  sol: { color: "#0F9D6E" },
  arb: { color: "#3B5BFF" },
};

let selectedNetwork = "eth";
const MARKET_DATA = {};
const marketStatus = document.getElementById("marketStatus");
let marketRequestInFlight = false;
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
  document.getElementById("statPrice").textContent = formatUsd(data.price);
  document.getElementById("statChange").textContent = Number.isFinite(change)
    ? (change >= 0 ? "▲ " : "▼ ") + Math.abs(change).toFixed(2) + "% · 24h"
    : "24h change unavailable";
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

async function refreshMarketData() {
  if (marketRequestInFlight) return;
  marketRequestInFlight = true;
  marketStatus.textContent = "Refreshing live market data…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const marketIds = Object.keys(NETWORKS)
    .map((id) => NETWORKS[id].coingeckoId)
    .filter((id) => id !== "shido")
    .join(",");
  const baseUrl = "https://api.coingecko.com/api/v3/";

  try {
    const results = await Promise.allSettled([
      fetchJson(baseUrl + "coins/markets?vs_currency=usd&ids=" + marketIds +
        "&price_change_percentage=24h&sparkline=true", controller.signal),
      fetchJson(baseUrl + "simple/price?ids=shido&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true", controller.signal),
      fetchJson("https://api.llama.fi/v2/chains", controller.signal),
    ]);

    let updatedSources = 0;
    let failedSources = 0;
    if (results[0].status === "fulfilled") {
      const marketRows = results[0].value;
      const byId = new Map(marketRows.map((row) => [row.id, row]));
      Object.keys(NETWORKS).forEach((id) => {
        const row = byId.get(NETWORKS[id].coingeckoId);
        if (!row) return;
        MARKET_DATA[id] = Object.assign({}, MARKET_DATA[id], {
          price: row.current_price,
          change: row.price_change_percentage_24h,
          marketCap: row.market_cap,
          volume: row.total_volume,
          sparkline: row.sparkline_in_7d && row.sparkline_in_7d.price,
        });
      });
      if (marketRows.length) updatedSources++;
      else failedSources++;
      if (marketRows.length && marketRows.length < marketIds.split(",").length) failedSources++;
    } else {
      failedSources++;
      console.error("[SHIDAZONE] CoinGecko market data failed:", results[0].reason);
    }

    if (results[1].status === "fulfilled") {
      const row = results[1].value.shido;
      if (row) {
        MARKET_DATA.shido = Object.assign({}, MARKET_DATA.shido, {
          price: row.usd,
          change: row.usd_24h_change,
          marketCap: row.usd_market_cap,
          volume: row.usd_24h_vol,
        });
        updatedSources++;
      } else {
        failedSources++;
      }
    } else {
      failedSources++;
      console.error("[SHIDAZONE] Shido market data failed:", results[1].reason);
    }

    if (results[2].status === "fulfilled") {
      const chains = results[2].value;
      let updatedChains = 0;
      Object.keys(NETWORKS).forEach((id) => {
        const row = chains.find((chain) => chain.name === NETWORKS[id].llamaChain);
        if (row && Number.isFinite(row.tvl)) {
          MARKET_DATA[id] = Object.assign({}, MARKET_DATA[id], { tvl: row.tvl });
          updatedChains++;
        }
      });
      if (updatedChains) updatedSources++;
      else failedSources++;
      if (updatedChains && updatedChains < Object.keys(NETWORKS).length) failedSources++;
    } else {
      failedSources++;
      console.error("[SHIDAZONE] DeFiLlama TVL data failed:", results[2].reason);
    }

    renderStats(selectedNetwork);
    if (!chartPanel.hidden) drawChart();
    if (updatedSources) {
      const updatedAt = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      marketStatus.textContent = failedSources
        ? "Partial live data · Updated " + updatedAt
        : "Live data · Updated " + updatedAt + " · CoinGecko / DeFiLlama";
    } else {
      marketStatus.textContent = "Live market data unavailable · Retrying";
    }
  } catch (error) {
    console.error("[SHIDAZONE] market data refresh failed:", error);
    marketStatus.textContent = "Live market data unavailable · Retrying";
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
  rpcDot.className = "rpc-dot";
  rpcCopy.hidden = !n.rpc;

  if (!n.rpc) {
    rpcDot.classList.add("is-error");
    rpcName.textContent = n.name + " RPC endpoint required";
    rpcCopy.setAttribute("aria-label", "No public RPC endpoint configured");
    return;
  }

  rpcDot.classList.add("is-pending");
  rpcName.textContent = n.name + " RPC · Checking";
  rpcCopy.setAttribute("aria-label", "Copy " + n.name + " RPC endpoint");

  const body = n.rpcType === "solana"
    ? { jsonrpc: "2.0", id: 1, method: "getHealth" }
    : { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(n.rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) throw new Error("RPC returned " + response.status);
    const payload = await response.json();
    if (requestId !== rpcRequestId) return;
    if (payload.error) throw new Error(payload.error.message || "RPC error");
    if (n.chainId && (typeof payload.result !== "string" || payload.result.toLowerCase() !== n.chainId)) {
      throw new Error("RPC returned an unexpected chain ID");
    }
    rpcDot.className = "rpc-dot is-connected";
    rpcName.textContent = n.name + " RPC · Connected";
  } catch (error) {
    if (requestId !== rpcRequestId) return;
    rpcDot.className = "rpc-dot is-error";
    rpcName.textContent = n.name + " RPC · Unavailable";
  }
}

async function rpcRequest(network, method, params, signal) {
  const response = await fetch(network.rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: method, params: params }),
    signal: signal,
  });
  if (!response.ok) throw new Error("RPC returned " + response.status);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || "RPC error");
  return payload.result;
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

async function loadTransactionDetails(hash, signal) {
  const isSolana = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(hash);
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
  );
  const results = await Promise.all(candidates.map(async ([id, network]) => {
    try {
      const tx = await rpcRequest(network, "eth_getTransactionByHash", [hash], signal);
      return tx ? { id, network, tx } : null;
    } catch (error) {
      if (signal.aborted) throw error;
      return { id, network, error: error };
    }
  }));
  const match = results.find((result) => result && result.tx);
  if (!match) return { found: false, incomplete: results.some((result) => result && result.error) };

  const tx = match.tx;
  let receipt = null;
  let block = null;
  try {
    receipt = await rpcRequest(match.network, "eth_getTransactionReceipt", [hash], signal);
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
    ["Transaction", hash],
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
  return { found: true, id: match.id, network: match.network, fields };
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
      const result = await loadTransactionDetails(activeTxHash, controller.signal);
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
      renderTransactionDetail(result.network, activeTxHash, result.fields);
      txStatus.textContent = result.network.name + " · Transaction details";
      return;
    }

    let transactions;
    let blockLabel;
    if (network.activityApi) {
      const feed = await fetchJson(network.activityApi, controller.signal);
      if (!Array.isArray(feed.items)) throw new Error("Transaction feed is unavailable");
      blockLabel = "Latest indexed activity";
      transactions = feed.items.slice(0, 8).map((tx) => ({
        hash: tx.hash,
        from: tx.from && tx.from.hash,
        to: tx.to && tx.to.hash,
        method: tx.method,
        value: nativeValue(tx.value, 18, network.ticker),
      })).filter((tx) => tx.hash);
    } else if (network.rpcType === "evm") {
      const blockNumber = await rpcRequest(network, "eth_blockNumber", [], controller.signal);
      if (!/^0x[0-9a-f]+$/i.test(blockNumber || "")) throw new Error("Invalid block number");
      const block = await rpcRequest(network, "eth_getBlockByNumber", [blockNumber, true], controller.signal);
      if (!block || !Array.isArray(block.transactions)) throw new Error("Latest block is unavailable");
      blockLabel = "Block " + BigInt(blockNumber).toLocaleString();
      transactions = block.transactions.slice(-8).reverse().map((tx) => ({
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        value: nativeValue(tx.value, 18, network.ticker),
      }));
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
      : network.name + " · " + blockLabel + " · no transactions in this block";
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

/* ---------- Select a network: move the tick + update the stats ---------- */
function selectNetwork(id) {
  if (!NETWORKS[id]) return;
  selectedNetwork = id;
  document.querySelectorAll("[data-network]").forEach((el) => {
    el.classList.toggle("is-selected", el.getAttribute("data-network") === id);
  });
  renderStats(id);
  checkRpc(id);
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
const txSearchTitle = document.getElementById("txSearchTitle");
const txSearchHint = document.getElementById("txSearchHint");

function isTransactionHash(query) {
  return /^0x[0-9a-f]{64}$/i.test(query) || /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(query);
}

function updateSearchResults() {
  const rawQuery = searchInput.value.trim();
  const query = rawQuery.toLowerCase();
  const isHash = isTransactionHash(rawQuery);
  const showTxExplorer = isHash || (query.length >= 2 &&
    txSearchTerms.some((term) => term.includes(query) || query.includes(term)));
  txSearchTitle.textContent = isHash ? "View transaction details" : "TX Explorer";
  txSearchHint.textContent = isHash ? "Look up this transaction across configured chains" : "Open live transaction feed";
  searchResults.hidden = !query || !showTxExplorer;
}

searchInput.addEventListener("input", updateSearchResults);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !searchResults.hidden) {
    event.preventDefault();
    document.getElementById("txSearchResult").click();
  }
  if (event.key === "Escape") {
    searchInput.value = "";
    updateSearchResults();
    searchInput.blur();
  }
});
document.getElementById("txSearchResult").addEventListener("click", (event) => {
  const query = searchInput.value.trim();
  event.stopImmediatePropagation();
  searchResults.hidden = true;
  searchInput.value = "";
  openTransactions(isTransactionHash(query) ? query : null);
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
   Each control is a placeholder for now — in the next steps we wire
   each one to its real action (avatar picker, name/domain edit,
   wallet connect, plans page, portfolio page, settings, theme, sign-in). */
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

/* ---------- Placeholder for action buttons ----------
   Next steps: replace the console.log with real navigation,
   e.g. window.location.href = "/swap";  (or your router / API calls) */
document.querySelectorAll("[data-action]").forEach((el) => {
  el.addEventListener("click", () => {
    const action = el.getAttribute("data-action");
    if (action === "tx") {
      openTransactions();
      return;
    }
    console.log("[SHIDAZONE] action:", action);
  });
});

/* initial state */
renderStats(selectedNetwork);
document.getElementById("marketRefresh").addEventListener("click", refreshMarketData);
refreshMarketData();
setInterval(refreshMarketData, 60000);
