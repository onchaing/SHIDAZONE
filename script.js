/* ============================================================
   SHIDAZONE — homepage interactions (vanilla JS, no build step)

   TODO for the next steps:
   - Wire the [data-action] buttons to their pages:
     swap / staking / bridge / defi / tx / community / ai / chart ...
   ============================================================ */

/* ---------- Network metadata and public data sources ---------- */
const NETWORKS = {
  eth: { name: "Ethereum", coingeckoId: "ethereum", llamaChain: "Ethereum", rpc: "https://ethereum-rpc.publicnode.com", rpcType: "evm", chainId: "0x1", tokenApi: "https://eth.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://etherscan.io/tx/", ticker: "ETH", decimals: 18 },
  shido: { name: "Shido", coingeckoId: "shido-2", llamaChain: "Shido", rpc: "https://evm.shidoscan.net", rpcType: "evm", chainId: "0x2330", activityApi: "https://shidoscan.net/api/v2/transactions?filter=validated", tokenApi: "https://shidoscan.net/api/v2/addresses/{address}/token-balances", explorer: "https://shidoscan.net/tx/", ticker: "SHIDO", decimals: 18 },
  bnb: { name: "BNB Chain", coingeckoId: "binancecoin", llamaChain: "BSC", rpc: "https://bsc-rpc.publicnode.com", rpcType: "evm", chainId: "0x38", explorer: "https://bscscan.com/tx/", ticker: "BNB", decimals: 18 },
  pol: { name: "Polygon", coingeckoId: "polygon-ecosystem-token", llamaChain: "Polygon", rpc: "https://polygon-bor-rpc.publicnode.com", rpcType: "evm", chainId: "0x89", tokenApi: "https://polygon.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://polygonscan.com/tx/", ticker: "POL", decimals: 18 },
  arb: { name: "Arbitrum", coingeckoId: "ethereum", llamaChain: "Arbitrum", rpc: "https://arbitrum-one-rpc.publicnode.com", rpcType: "evm", chainId: "0xa4b1", tokenApi: "https://arbitrum.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://arbiscan.io/tx/", ticker: "ETH", decimals: 18 },
  op: { name: "Optimism", coingeckoId: "ethereum", llamaChain: "Optimism", rpc: "https://optimism-rpc.publicnode.com", rpcType: "evm", chainId: "0xa", tokenApi: "https://optimism.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://optimistic.etherscan.io/tx/", ticker: "ETH", decimals: 18 },
  sol: { name: "Solana", coingeckoId: "solana", llamaChain: "Solana", rpc: "https://solana-rpc.publicnode.com", rpcType: "solana", explorer: "https://explorer.solana.com/tx/", ticker: "SOL", decimals: 9 },
  robinhood: { name: "Robinhood Chain", coingeckoId: "ethereum", llamaChain: "Robinhood Chain", rpc: "https://robinhood-rpc.publicnode.com", rpcType: "evm", chainId: "0x1237", tokenApi: "https://robinhoodchain.blockscout.com/api/v2/addresses/{address}/token-balances", explorer: "https://robinhoodchain.blockscout.com/tx/", ticker: "ETH", decimals: 18 },
  btc: { name: "Bitcoin", coingeckoId: "bitcoin", rpc: "https://blockstream.info/api", rpcType: "bitcoin", explorer: "https://mempool.space/tx/", ticker: "BTC", decimals: 8 },
};


/* Chart colors; live price series are loaded with the market data. */
const NETWORK_CHARTS = {
  eth: { color: "#627EEA" },
  shido: { color: "#7C5CFF" },
  pol: { color: "#8247E5" },
  bnb: { color: "#B8860B" },
  sol: { color: "#0F9D6E" },
  arb: { color: "#3B5BFF" },
  op: { color: "#FF0420" },
  robinhood: { color: "#00C805" },
  btc: { color: "#F7931A" },
};

let selectedNetwork = "eth";
const MARKET_DATA = { shido: { price: 0.00005, priceEstimate: true } };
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
  document.getElementById("statPrice").textContent = formatUsd(data.price);
  document.getElementById("statChange").textContent = Number.isFinite(change)
    ? (change >= 0 ? "▲ " : "▼ ") + Math.abs(change).toFixed(2) + "% · 24h"
    : data.priceEstimate ? "Approx. native price" : "24h change unavailable";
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
      fetchJson(baseUrl + "coins/markets?vs_currency=usd&ids=" + marketIdQuery +
        "&price_change_percentage=24h&sparkline=true", controller.signal),
      fetchJson(baseUrl + "simple/price?ids=shido-2&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true", controller.signal),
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
      if (marketRows.length && marketRows.length < uniqueMarketIds.length) failedSources++;
    } else {
      failedSources++;
      console.error("[SHIDAZONE] CoinGecko market data failed:", results[0].reason);
    }

    if (results[1].status === "fulfilled") {
      const row = results[1].value["shido-2"];
      if (row) {
        MARKET_DATA.shido = Object.assign({}, MARKET_DATA.shido, {
          price: row.usd,
          change: row.usd_24h_change,
          marketCap: row.usd_market_cap,
          volume: row.usd_24h_vol,
          priceEstimate: false,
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
      const tvlNetworks = Object.keys(NETWORKS).filter((id) => NETWORKS[id].llamaChain);
      tvlNetworks.forEach((id) => {
        const row = chains.find((chain) => chain.name === NETWORKS[id].llamaChain);
        if (row && Number.isFinite(row.tvl)) {
          MARKET_DATA[id] = Object.assign({}, MARKET_DATA[id], { tvl: row.tvl });
          updatedChains++;
        }
      });
      if (updatedChains) updatedSources++;
      else failedSources++;
      if (updatedChains && updatedChains < tvlNetworks.length) failedSources++;
    } else {
      failedSources++;
      console.error("[SHIDAZONE] DeFiLlama TVL data failed:", results[2].reason);
    }

    renderStats(selectedNetwork);
    if (!chartPanel.hidden) drawChart();
    if (updatedSources) {
      showMarketStatus(failedSources ? "Some live data is unavailable" : "Live data updated", 1800);
    } else {
      showMarketStatus("Live data unavailable", 2500);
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

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = n.rpcType === "bitcoin"
      ? await fetch(n.rpc + "/blocks/tip/height", { signal: controller.signal })
      : await fetch(n.rpc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(n.rpcType === "solana"
          ? { jsonrpc: "2.0", id: 1, method: "getHealth" }
          : { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
        signal: controller.signal,
      });
    clearTimeout(timeout);
    if (!response.ok) throw new Error("RPC returned " + response.status);
    const payload = n.rpcType === "bitcoin"
      ? { result: await response.text() }
      : await response.json();
    if (requestId !== rpcRequestId) return;
    if (payload.error) throw new Error(payload.error.message || "RPC error");
    if (n.rpcType === "bitcoin" && !/^\d+$/.test(payload.result)) {
      throw new Error("Bitcoin API returned an invalid tip height");
    }
    if (n.chainId && (typeof payload.result !== "string" || payload.result.toLowerCase() !== n.chainId)) {
      throw new Error("RPC returned an unexpected chain ID");
    }
    rpcDot.className = "rpc-dot is-connected";
    rpcName.textContent = n.name + endpointLabel + " · Connected";
  } catch (error) {
    if (requestId !== rpcRequestId) return;
    rpcDot.className = "rpc-dot is-error";
    rpcName.textContent = n.name + endpointLabel + " · Unavailable";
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
  if (/^[0-9a-f]{64}$/i.test(hash)) {
    const network = NETWORKS.btc;
    const tx = await fetchJson(network.rpc + "/tx/" + encodeURIComponent(hash), signal);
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
    return { found: true, id: "btc", network, fields };
  }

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
    if (network.rpcType === "bitcoin") {
      const hashes = await fetchJson(network.rpc + "/mempool/recent", controller.signal);
      if (!Array.isArray(hashes)) throw new Error("Bitcoin transaction feed is unavailable");
      const recent = await Promise.all(hashes.slice(0, 8).map(async (entry) => {
        const hash = entry.txid;
        if (!/^[0-9a-f]{64}$/i.test(hash || "")) return null;
        const tx = await fetchJson(network.rpc + "/tx/" + encodeURIComponent(hash), controller.signal);
        const from = tx.vin && tx.vin.find((input) => input.prevout && input.prevout.scriptpubkey_address);
        const to = tx.vout && tx.vout.find((output) => output.scriptpubkey_address);
        const value = (tx.vout || []).reduce((sum, output) => sum + BigInt(output.value || 0), 0n);
        return {
          hash: hash,
          from: from && from.prevout.scriptpubkey_address,
          to: to && to.scriptpubkey_address,
          value: nativeValue("0x" + value.toString(16), 8, network.ticker),
        };
      })).then((items) => items.filter(Boolean));
      blockLabel = "Mempool";
      transactions = recent;
    } else if (network.activityApi) {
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

/* ---------- Read-only wallet balances ---------- */
const walletPanel = document.getElementById("walletPanel");
const walletStatus = document.getElementById("walletStatus");
const walletAddresses = document.getElementById("walletAddresses");
const nativeBalances = document.getElementById("nativeBalances");
const tokenBalances = document.getElementById("tokenBalances");
const tokenAddressInput = document.getElementById("tokenAddress");
const tokenNetworkLabel = document.getElementById("tokenNetworkLabel");
const walletConnections = { evm: "", sol: "", btc: "" };
let walletBalanceRequestId = 0;
let walletBalanceController = null;
let walletEvmEventsAttached = false;
let walletSolanaEventsAttached = false;
let walletBitcoinEventsAttached = false;
const tokenWatchlistKey = "sz-token-watchlist";
const solanaTokenPrograms = [
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
];

function connectedWalletCount() {
  return Object.values(walletConnections).filter(Boolean).length;
}

function renderWalletAddresses() {
  walletAddresses.replaceChildren();
  [
    ["EVM", walletConnections.evm],
    ["Solana", walletConnections.sol],
    ["Bitcoin", walletConnections.btc],
  ].forEach(([name, address]) => {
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
  walletStatus.textContent = connectedWalletCount()
    ? "Refreshing balances from public read-only sources…"
    : "Connect EVM, Solana, or Bitcoin wallets to load balances.";
  tokenNetworkLabel.textContent = "ERC-20 imports apply to " + NETWORKS[selectedNetwork].name + ".";

  try {
    const nativeRows = await Promise.all(Object.entries(NETWORKS).map(async ([id, network]) => {
      const walletAddress = network.rpcType === "evm" ? walletConnections.evm
        : network.rpcType === "solana" ? walletConnections.sol : walletConnections.btc;
      if (!walletAddress) {
        const walletType = network.rpcType === "evm" ? "EVM" : network.name;
        return { label: network.name + " · " + network.ticker, amount: "Connect " + walletType + " wallet" };
      }
      try {
        let rawBalance;
        if (network.rpcType === "evm") {
          rawBalance = await rpcRequest(network, "eth_getBalance", [walletAddress, "latest"], controller.signal);
        } else if (network.rpcType === "solana") {
          const result = await rpcRequest(network, "getBalance", [walletAddress, { commitment: "confirmed" }], controller.signal);
          rawBalance = "0x" + BigInt(result.value).toString(16);
        } else {
          const summary = await fetchJson(network.rpc + "/address/" + encodeURIComponent(walletAddress), controller.signal);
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
        console.warn("[SHIDAZONE] native wallet balance unavailable:", id, error);
        errors.push(network.name + " native balance");
        return { label: network.name + " · " + network.ticker, amount: "Unavailable" };
      }
    }));

    const tokenRows = [];
    if (walletConnections.evm) {
      const indexed = await Promise.all(Object.entries(NETWORKS).map(async ([, network]) => {
        if (network.rpcType !== "evm" || !network.tokenApi) return [];
        try {
          return await readIndexedTokenBalances(network, walletConnections.evm, controller.signal);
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
            return await readErc20Balance(network, address, walletConnections.evm, controller.signal);
          } catch (error) {
            console.warn("[SHIDAZONE] imported token balance unavailable:", network.name, address, error);
            errors.push(network.name + " imported token");
            return { label: network.name + " · " + shortValue(address), amount: "Unavailable", contract: address.toLowerCase() };
          }
        });
      }));
      imported.forEach((item) => tokenRows.push(item));
    }
    if (walletConnections.sol) {
      try {
        const solanaTokens = await readSolanaTokenBalances(walletConnections.sol, controller.signal);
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
    renderWalletRows(tokenBalances, Array.from(uniqueTokens.values()),
      "No indexed or imported token balances were found for connected wallets.");
    walletStatus.textContent = errors.length
      ? "Some balances are unavailable: " + errors.slice(0, 3).join(", ") +
        (errors.length > 3 ? " and " + (errors.length - 3) + " more." : ".")
      : connectedWalletCount() ? "Balances refreshed from read-only public sources." : "Connect a wallet to view balances.";
  } catch (error) {
    if (requestId !== walletBalanceRequestId) return;
    console.error("[SHIDAZONE] wallet balance refresh failed:", error);
    walletStatus.textContent = "Balance refresh failed. " + error.message;
  } finally {
    clearTimeout(timeout);
  }
}

function openWalletPanel() {
  if (!txPanel.hidden) closeTransactions();
  setCategory(null);
  setArcOpen(true);
  walletPanel.hidden = false;
  refreshWalletBalances();
}

async function connectEvmWallet() {
  try {
    if (!window.ethereum || typeof window.ethereum.request !== "function") {
      throw new Error("No EVM wallet extension was detected");
    }
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    if (!Array.isArray(accounts) || !accounts[0]) throw new Error("The wallet returned no account");
    walletConnections.evm = accounts[0];
    renderWalletAddresses();
    if (!walletEvmEventsAttached && typeof window.ethereum.on === "function") {
      walletEvmEventsAttached = true;
      window.ethereum.on("accountsChanged", (nextAccounts) => {
        walletConnections.evm = nextAccounts && nextAccounts[0] || "";
        renderWalletAddresses();
        refreshWalletBalances();
      });
    }
    await refreshWalletBalances();
  } catch (error) {
    console.error("[SHIDAZONE] EVM wallet connection failed:", error);
    walletStatus.textContent = "EVM wallet connection failed: " + error.message;
  }
}

async function connectSolanaWallet() {
  try {
    const provider = window.phantom && window.phantom.solana || window.solana;
    if (!provider || typeof provider.connect !== "function") {
      throw new Error("No Solana wallet extension was detected");
    }
    const response = await provider.connect();
    walletConnections.sol = response.publicKey && response.publicKey.toString() ||
      provider.publicKey && provider.publicKey.toString() || "";
    if (!walletConnections.sol) throw new Error("The wallet returned no public key");
    renderWalletAddresses();
    if (!walletSolanaEventsAttached && typeof provider.on === "function") {
      walletSolanaEventsAttached = true;
      provider.on("accountChanged", (key) => {
        walletConnections.sol = key && key.toString() || "";
        renderWalletAddresses();
        refreshWalletBalances();
      });
    }
    await refreshWalletBalances();
  } catch (error) {
    console.error("[SHIDAZONE] Solana wallet connection failed:", error);
    walletStatus.textContent = "Solana wallet connection failed: " + error.message;
  }
}

async function connectBitcoinWallet() {
  try {
    if (!window.unisat || typeof window.unisat.requestAccounts !== "function") {
      throw new Error("No UniSat-compatible Bitcoin wallet was detected");
    }
    const accounts = await window.unisat.requestAccounts();
    if (!Array.isArray(accounts) || !accounts[0]) throw new Error("The wallet returned no address");
    walletConnections.btc = accounts[0];
    renderWalletAddresses();
    if (!walletBitcoinEventsAttached && typeof window.unisat.on === "function") {
      walletBitcoinEventsAttached = true;
      window.unisat.on("accountsChanged", (nextAccounts) => {
        walletConnections.btc = nextAccounts && nextAccounts[0] || "";
        renderWalletAddresses();
        refreshWalletBalances();
      });
    }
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
document.getElementById("walletClose").addEventListener("click", () => { walletPanel.hidden = true; });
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
const txSearchTitle = document.getElementById("txSearchTitle");
const txSearchHint = document.getElementById("txSearchHint");

function isTransactionHash(query) {
  return /^0x[0-9a-f]{64}$/i.test(query) || /^[0-9a-f]{64}$/i.test(query) ||
    /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(query);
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
   The Wallet control opens the read-only balance panel; the other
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
refreshMarketData();
setInterval(refreshMarketData, 30000);
