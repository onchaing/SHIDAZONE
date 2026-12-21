/* ============================================================
   SHIDAZONE — homepage interactions (vanilla JS, no build step)

   TODO for the next steps:
   - Replace the sample numbers below with real API data.
   - Wire the [data-action] buttons to their pages:
     swap / staking / bridge / defi / tx / community / ai / chart ...
   ============================================================ */

/* ---------- Network data ----------
   Sample values — replace with live API data later.
   price / change / tvl / mc / vol are shown in the middle stats.
   Note: keep numbers as display strings so you control the format. */
const NETWORKS = {
  eth:   { name: "Ethereum",  rpc: "https://ethereum-rpc.publicnode.com", rpcType: "evm", explorer: "https://etherscan.io/tx/", ticker: "ETH", price: "$3,842", priceDecimals: ".10", change: "▲ 2.4% · 24h",  tvl: "$48.2", tvlSuffix: "B", mc: "$462",  mcSuffix: "B", vol: "$18.4", volSuffix: "B" },
  avax:  { name: "Avalanche", rpc: "https://avalanche-c-chain-rpc.publicnode.com", rpcType: "evm", explorer: "https://snowtrace.io/tx/", ticker: "AVAX", price: "$41.27", priceDecimals: "",    change: "▲ 1.8% · 24h",  tvl: "$1.24", tvlSuffix: "B", mc: "$17.1", mcSuffix: "B", vol: "$312",  volSuffix: "M" },
  shido: { name: "Shido",     rpc: null, rpcType: null, price: "$0.8421", priceDecimals: "",   change: "▲ 5.1% · 24h",  tvl: "$128",  tvlSuffix: "M", mc: "$210",  mcSuffix: "M", vol: "$18.6", volSuffix: "M" },
  pol:   { name: "Polygon",   rpc: "https://polygon-bor-rpc.publicnode.com", rpcType: "evm", explorer: "https://polygonscan.com/tx/", ticker: "POL", price: "$0.5123", priceDecimals: "",   change: "▼ 0.9% · 24h",  tvl: "$1.08", tvlSuffix: "B", mc: "$5.4",  mcSuffix: "B", vol: "$96.2", volSuffix: "M" },
  /* extra networks shown in the expanded strip (4th circle) */
  bnb:   { name: "BNB Chain", rpc: "https://bsc-rpc.publicnode.com", rpcType: "evm", explorer: "https://bscscan.com/tx/", ticker: "BNB", price: "$692.40", priceDecimals: "",   change: "▲ 0.7% · 24h",  tvl: "$5.62", tvlSuffix: "B", mc: "$99.8", mcSuffix: "B", vol: "$1.42", volSuffix: "B" },
  sol:   { name: "Solana",    rpc: "https://solana-rpc.publicnode.com", rpcType: "solana", explorer: "https://explorer.solana.com/tx/", ticker: "SOL", price: "$172.85", priceDecimals: "",   change: "▲ 3.3% · 24h",  tvl: "$4.91", tvlSuffix: "B", mc: "$84.6", mcSuffix: "B", vol: "$2.18", volSuffix: "B" },
  arb:   { name: "Arbitrum",  rpc: "https://arbitrum-one-rpc.publicnode.com", rpcType: "evm", explorer: "https://arbiscan.io/tx/", ticker: "ETH", price: "$0.7841", priceDecimals: "",   change: "▼ 1.2% · 24h",  tvl: "$2.34", tvlSuffix: "B", mc: "$3.9",  mcSuffix: "B", vol: "$284",  volSuffix: "M" },
};


/* Sample 24h price series per network for the chart.
   Later replace these with real API data — drawChart() only needs
   an array of numbers per network id. */
const NETWORK_CHARTS = {
  eth:   { color: "#627EEA", points: [3680,3715,3698,3742,3720,3768,3751,3790,3772,3805,3798,3830,3812,3844,3826,3858,3840,3866,3852,3801,3794,3820,3836,3842] },
  avax:  { color: "#E84142", points: [39.8,40.1,39.9,40.4,40.2,40.7,40.5,40.9,40.6,41.0,40.8,41.2,41.0,40.7,40.9,41.1,40.9,41.3,41.2,41.0,41.1,41.2,41.2,41.27] },
  shido: { color: "#7C5CFF", points: [0.790,0.798,0.792,0.805,0.812,0.808,0.818,0.814,0.822,0.830,0.826,0.834,0.828,0.838,0.834,0.842,0.838,0.846,0.840,0.836,0.840,0.842,0.841,0.8421] },
  pol:   { color: "#8247E5", points: [0.528,0.524,0.526,0.521,0.523,0.519,0.521,0.517,0.519,0.516,0.518,0.515,0.517,0.514,0.516,0.513,0.515,0.512,0.514,0.511,0.513,0.512,0.513,0.5123] },
  bnb:   { color: "#B8860B", points: [682,686,684,688,691,689,693,690,694,692,695,693,696,694,697,695,698,696,694,693,695,694,695,692.4] },
  sol:   { color: "#0F9D6E", points: [164,166,165,168,167,170,169,171,170,172,171,173,172,174,173,175,174,176,175,174,175,174,175,172.85] },
  arb:   { color: "#3B5BFF", points: [0.801,0.797,0.799,0.794,0.796,0.791,0.793,0.789,0.791,0.787,0.789,0.785,0.787,0.784,0.786,0.783,0.785,0.782,0.784,0.781,0.783,0.782,0.783,0.7841] },
};

let selectedNetwork = "eth";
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
function renderStats(id) {
  const n = NETWORKS[id];
  if (!n) return;
  document.getElementById("statPrice").innerHTML =
    n.price + (n.priceDecimals ? "<small>" + n.priceDecimals + "</small>" : "");
  document.getElementById("statChange").textContent = n.change;
  document.getElementById("statChange").style.color =
    n.change.indexOf("▼") === 0 ? "#E5484D" : "";
  document.getElementById("statTvl").innerHTML = n.tvl + "<small>" + n.tvlSuffix + "</small>";
  document.getElementById("statMc").innerHTML = n.mc + "<small>" + n.mcSuffix + "</small>";
  document.getElementById("statVol").innerHTML = n.vol + "<small>" + n.volSuffix + "</small>";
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
    route.textContent = shortValue(tx.from) + " → " + shortValue(tx.to);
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
  const fee = receipt && receipt.gasUsed && receipt.effectiveGasPrice
    ? nativeValue("0x" + (BigInt(receipt.gasUsed) * BigInt(receipt.effectiveGasPrice)).toString(16), 18, match.network.ticker)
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
    if (network.rpcType === "evm") {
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
  if (net) {
    document.getElementById("chartTitle").textContent = net.name;
    document.getElementById("chartPrice").innerHTML =
      net.price + (net.priceDecimals ? "<small>" + net.priceDecimals + "</small>" : "");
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

  const pts = data.points;
  const min = Math.min.apply(null, pts), max = Math.max.apply(null, pts);
  const pad = (max - min) * 0.18 || 1;
  const lo = min - pad, hi = max + pad;
  const px = (i) => (i / (pts.length - 1)) * (W - 16) + 8;
  const py = (v) => H - 10 - ((v - lo) / (hi - lo)) * (H - 24);

  const dark = document.documentElement.dataset.theme === "dark";
  /* light grid lines */
  ctx.strokeStyle = dark ? "#2A313B" : "#E6E8EC"; ctx.lineWidth = 1;
  for (let g = 1; g <= 3; g++) {
    const y = (H / 4) * g;
    ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke();
  }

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
  ctx.fillText(max.toLocaleString("en-US", { maximumFractionDigits: 2 }), 8, 12);
  ctx.fillText(min.toLocaleString("en-US", { maximumFractionDigits: 2 }), 8, H - 2);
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
