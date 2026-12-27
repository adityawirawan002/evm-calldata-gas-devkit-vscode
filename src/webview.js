"use strict";

const crypto = require("node:crypto");
const { LINKS, SELECTOR_DICTIONARY } = require("./core");

function createNonce() {
  return crypto.randomBytes(16).toString("base64");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function renderWebviewHtml(webview) {
  const nonce = createNonce();
  const cspSource = webview && webview.cspSource ? webview.cspSource : "'self'";
  const dictJson = safeJsonForScript(SELECTOR_DICTIONARY);

  const sampleTransfer =
    "0xa9059cbb" +
    "000000000000000000000000d8da6bf26964af9d7eed9e03e53415d37aa96045" +
    "0000000000000000000000000000000000000000000000000de0b6b3a7640000";

  const samplePermit2 =
    "0x87517c45" +
    "000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda02913" +
    "0000000000000000000000003fc91a3afd70395cd496c647d5a6cc9d4b2b7fad" +
    "000000000000000000000000ffffffffffffffffffffffffffffffffffffffff" +
    "000000000000000000000000000000000000000000000000000000006789abcd";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src ${cspSource} data:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EVM Calldata, ABI &amp; Gas DevKit</title>
  <style nonce="${nonce}">
    :root {
      --accent: #f59e0b;
      --accent-soft: rgba(245, 158, 11, 0.14);
      --indigo: #818cf8;
      --border: var(--vscode-panel-border, rgba(128,128,128,0.28));
      --card-bg: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
      --muted: var(--vscode-descriptionForeground, #9ca3af);
      --mono: var(--vscode-editor-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 10px;
      font-family: var(--vscode-font-family, system-ui, -apple-system, sans-serif);
      font-size: 12px;
      color: var(--vscode-foreground);
      background: var(--vscode-sideBar-background);
      line-height: 1.45;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      font-size: 12.5px;
      letter-spacing: 0.01em;
    }
    .badge {
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid rgba(245, 158, 11, 0.35);
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-bottom: 10px;
    }
    .tab {
      appearance: none;
      flex: 1 1 auto;
      min-width: 56px;
      border: 1px solid var(--border);
      background: transparent;
      color: var(--muted);
      padding: 5px 4px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pro-pill {
      display: inline-block;
      font-size: 9px;
      font-weight: 700;
      padding: 0 4px;
      border-radius: 3px;
      background: rgba(129, 140, 248, 0.18);
      color: var(--indigo);
      margin-left: 2px;
      vertical-align: middle;
    }
    .check-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin: 2px 0 7px;
      font-size: 11px;
      color: var(--muted);
    }
    .check-row label {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin: 0;
      cursor: pointer;
    }
    .check-row input[type="checkbox"] {
      width: auto;
      margin: 0;
    }
    .tab:hover { color: var(--vscode-foreground); }
    .tab.active {
      color: var(--vscode-foreground);
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .panel { display: none; }
    .panel.active { display: block; }
    .card {
      border: 1px solid var(--border);
      background: var(--card-bg);
      border-radius: 6px;
      padding: 9px;
      margin-bottom: 9px;
    }
    .card-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      margin: 0 0 7px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    label {
      display: block;
      font-size: 11px;
      color: var(--muted);
      margin-bottom: 3px;
    }
    input, textarea, select {
      width: 100%;
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border: 1px solid var(--vscode-input-border, var(--border));
      border-radius: 4px;
      padding: 6px 7px;
      font-size: 11.5px;
      font-family: var(--mono);
      margin-bottom: 6px;
    }
    textarea { resize: vertical; min-height: 68px; }
    .sim-textarea { min-height: 48px; }
    .row { display: flex; gap: 6px; align-items: center; }
    .row > * { flex: 1; }
    .row-auto { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; margin-bottom: 6px; }
    .row-between { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    button.btn {
      appearance: none;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 4px;
      padding: 5px 9px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    button.btn:hover { background: var(--vscode-button-hoverBackground); }
    button.btn:disabled { opacity: 0.55; cursor: wait; }
    button.btn-sec {
      appearance: none;
      background: var(--vscode-button-secondaryBackground, rgba(128,128,128,0.2));
      color: var(--vscode-button-secondaryForeground, var(--vscode-foreground));
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 4px 8px;
      font-size: 11px;
      cursor: pointer;
    }
    button.btn-sec:hover { border-color: var(--accent); }
    button.btn-sec:disabled { opacity: 0.55; cursor: wait; }
    .mono {
      font-family: var(--mono);
      word-break: break-all;
      font-size: 11px;
    }
    .muted { color: var(--muted); }
    .accent { color: var(--accent); }
    .bold { font-weight: 700; }
    .fs-10 { font-size: 10px; }
    .fs-105 { font-size: 10.5px; }
    .fs-11 { font-size: 11px; }
    .mt-2 { margin-top: 2px; }
    .mt-4 { margin-top: 4px; }
    .mt-6 { margin-top: 6px; }
    .mt-7 { margin-top: 7px; }
    .mt-8 { margin-top: 8px; }
    .mb-4 { margin-bottom: 4px; }
    .mb-6 { margin-bottom: 6px; }
    .my-6 { margin: 6px 0; }
    .w-95 { max-width: 95px; }
    .w-105 { max-width: 105px; }
    .w-110 { max-width: 110px; }
    .w-115 { max-width: 115px; }
    .w-120 { max-width: 120px; }
    .hidden { display: none; }
    .divider-top { border-top: 1px dashed var(--border); padding-top: 7px; margin-top: 4px; }
    .kv {
      display: grid;
      grid-template-columns: 78px 1fr auto;
      gap: 6px;
      align-items: center;
      padding: 4px 0;
      border-bottom: 1px dashed var(--border);
    }
    .kv:last-child { border-bottom: none; }
    .kv-label { color: var(--muted); font-size: 11px; }
    .pill {
      display: inline-block;
      font-size: 10px;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(129, 140, 248, 0.16);
      color: var(--indigo);
      font-weight: 600;
    }
    .ok { color: #34d399; }
    .err { color: var(--vscode-errorForeground, #f87171); }
    .word-item {
      padding: 5px 6px;
      border: 1px solid var(--border);
      border-radius: 4px;
      margin-bottom: 4px;
      background: rgba(0,0,0,0.08);
    }
    .word-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10.5px;
      color: var(--muted);
      margin-bottom: 2px;
    }
    .dict-list {
      max-height: 220px;
      overflow-y: auto;
      border: 1px solid var(--border);
      border-radius: 4px;
    }
    .dict-row {
      display: flex;
      justify-content: space-between;
      gap: 6px;
      padding: 5px 7px;
      border-bottom: 1px solid var(--border);
      cursor: pointer;
    }
    .dict-row:hover { background: var(--accent-soft); }
    .gas-grid { display: grid; gap: 6px; }
    .gas-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 8px;
      border: 1px solid var(--border);
      border-radius: 5px;
      background: rgba(0,0,0,0.08);
    }
    .checkout-details {
      margin: 6px 0;
      border: 1px solid var(--border);
      border-radius: 5px;
      padding: 6px 8px;
      background: rgba(0,0,0,0.1);
    }
    .checkout-summary {
      cursor: pointer;
      font-size: 11px;
      font-weight: 700;
      color: var(--accent);
      list-style: none;
    }
    .checkout-body { margin-top: 7px; }
    .quote-box {
      margin-top: 6px;
      border: 1px solid var(--accent);
      border-radius: 5px;
      padding: 7px 8px;
      background: var(--accent-soft);
    }
    .quote-amount {
      font-family: var(--mono);
      font-size: 13.5px;
      font-weight: 700;
      color: var(--accent);
    }
    .footer-links {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 11px;
      color: var(--muted);
    }
    .link-btn {
      background: none;
      border: none;
      padding: 0;
      color: var(--vscode-textLink-foreground, #60a5fa);
      cursor: pointer;
      font-size: 11px;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <span>&#9670; EVM DevKit</span>
      <span class="badge">Zero-Dep</span>
    </div>
    <span class="mono muted fs-10">Keccak · ABI · Gas</span>
  </div>

  <div class="tabs" role="tablist">
    <button class="tab active" data-tab="calldata" type="button">Calldata</button>
    <button class="tab" data-tab="keccak" type="button">Keccak / ABI</button>
    <button class="tab" data-tab="units" type="button">Units &amp; EIP-55</button>
    <button class="tab" data-tab="gas" type="button">Gas &amp; Routes</button>
    <button class="tab" data-tab="simwatch" type="button">Sim &amp; Watch <span class="pro-pill">Pro</span></button>
  </div>

  <!-- TAB 1: CALLDATA -->
  <section id="tab-calldata" class="panel active">
    <div class="card">
      <div class="card-title">
        <span>ABI Calldata Decoder</span>
        <span class="pill">${SELECTOR_DICTIONARY.length} Built-In</span>
      </div>
      <label for="cd-input">Raw Hex Calldata (0x...)</label>
      <textarea id="cd-input" placeholder="0xa9059cbb000000...">${escapeHtml(sampleTransfer)}</textarea>
      <label for="cd-sig">Optional Custom Signature Override</label>
      <input id="cd-sig" type="text" placeholder="e.g. transfer(address,uint256)" />
      <div class="row-auto">
        <button id="cd-decode-btn" class="btn" type="button">Decode Offline</button>
        <button id="cd-openchain-btn" class="btn-sec" type="button">+ Live 4Byte Lookup</button>
        <button id="cd-sample-erc20" class="btn-sec" type="button">ERC-20</button>
        <button id="cd-sample-permit2" class="btn-sec" type="button">Permit2</button>
      </div>
    </div>
    <div id="cd-output" class="card">
      <div class="card-title">Decoded Output</div>
      <div class="mono muted">Click &quot;Decode Offline&quot; to inspect selector &amp; 32-byte ABI words.</div>
    </div>
  </section>

  <!-- TAB 2: KECCAK / ABI -->
  <section id="tab-keccak" class="panel">
    <div class="card">
      <div class="card-title"><span>Keccak-256 · 4-Byte · Topic0</span></div>
      <label for="k-input">Solidity Signature, UTF-8 Text, or Hex</label>
      <input id="k-input" type="text" value="transfer(address,uint256)" placeholder="transfer(address,uint256)" />
      <div class="row-auto">
        <button id="k-run-btn" class="btn" type="button">Compute Hash</button>
        <button id="k-hex-btn" class="btn-sec" type="button">Hash Raw Hex</button>
        <button id="k-event-btn" class="btn-sec" type="button">Sample Event</button>
      </div>
      <div id="k-output"></div>
    </div>
    <div class="card">
      <div class="card-title">
        <span>Built-In Selector Dictionary</span>
        <span id="dict-count" class="pill">${SELECTOR_DICTIONARY.length}</span>
      </div>
      <input id="dict-filter" type="text" placeholder="Filter by protocol, name, or 0x selector..." />
      <div id="dict-list" class="dict-list"></div>
    </div>
  </section>

  <!-- TAB 3: UNITS & EIP-55 -->
  <section id="tab-units" class="panel">
    <div class="card">
      <div class="card-title"><span>Exact BigInt ETH / Token Units</span></div>
      <div class="row">
        <div>
          <label for="u-amount">Amount</label>
          <input id="u-amount" type="text" value="1.5" />
        </div>
        <div class="w-95">
          <label for="u-unit">Unit / Dec</label>
          <select id="u-unit">
            <option value="eth" selected>ETH (18)</option>
            <option value="gwei">Gwei (9)</option>
            <option value="wei">Wei (0)</option>
            <option value="6">USDC (6)</option>
            <option value="8">WBTC (8)</option>
          </select>
        </div>
      </div>
      <button id="u-convert-btn" class="btn" type="button">Convert Exact BigInt</button>
      <div id="u-output" class="mt-7"></div>
    </div>

    <div class="card">
      <div class="card-title"><span>Hex &harr; Decimal (Arbitrary BigInt)</span></div>
      <div class="row">
        <input id="hx-input" type="text" value="0xde0b6b3a7640000" placeholder="0x... or decimal" />
      </div>
      <div class="row-auto">
        <button id="hx-to-dec" class="btn-sec" type="button">Hex &rarr; Dec</button>
        <button id="hx-to-hex" class="btn-sec" type="button">Dec &rarr; Hex</button>
        <button id="hx-to-hex32" class="btn-sec" type="button">Dec &rarr; 32B Hex</button>
      </div>
      <div id="hx-output" class="mono"></div>
    </div>

    <div class="card">
      <div class="card-title"><span>EIP-55 Checksum Address</span></div>
      <input id="eip55-input" type="text" value="0xd8da6bf26964af9d7eed9e03e53415d37aa96045" placeholder="0x..." />
      <button id="eip55-btn" class="btn" type="button">Checksum &amp; Validate</button>
      <div id="eip55-output" class="mt-6"></div>
    </div>
  </section>

  <!-- TAB 4: GAS & ROUTES -->
  <section id="tab-gas" class="panel">
    <div class="card">
      <div class="card-title">
        <span>Live 5-Chain Gas Tracker</span>
        <button id="gas-refresh-btn" class="btn-sec" type="button">Refresh</button>
      </div>
      <div id="gas-output" class="gas-grid">
        <div class="mono muted">Click Refresh to query public RPC gas prices (Eth, Base, Arb, OP, Polygon).</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>AgentRoute Live Quote</span>
        <button class="link-btn" data-url="${escapeHtml(LINKS.agentRoute)}" type="button">Open AgentRoute &#8599;</button>
      </div>
      <div class="row">
        <div>
          <label for="ar-chain">From Chain</label>
          <select id="ar-chain">
            <option value="base" selected>Base</option>
            <option value="ethereum">Ethereum</option>
            <option value="arbitrum">Arbitrum</option>
            <option value="optimism">Optimism</option>
            <option value="polygon">Polygon</option>
          </select>
        </div>
        <div>
          <label for="ar-dest">To Chain</label>
          <select id="ar-dest">
            <option value="base" selected>Base</option>
            <option value="arbitrum">Arbitrum</option>
            <option value="ethereum">Ethereum</option>
            <option value="optimism">Optimism</option>
            <option value="polygon">Polygon</option>
          </select>
        </div>
      </div>
      <div class="row">
        <div>
          <label for="ar-in">Token In</label>
          <input id="ar-in" type="text" value="ETH" />
        </div>
        <div>
          <label for="ar-out">Token Out</label>
          <input id="ar-out" type="text" value="USDC" />
        </div>
        <div>
          <label for="ar-amt">Amount</label>
          <input id="ar-amt" type="text" value="0.1" />
        </div>
      </div>
      <button id="ar-quote-btn" class="btn" type="button">Fetch Live Quote</button>
      <div id="ar-output" class="mt-6"></div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>LoopGuard Yield Preview</span>
        <button class="link-btn" data-url="${escapeHtml(LINKS.loopGuard)}" type="button">Open LoopGuard &#8599;</button>
      </div>
      <div class="row-auto">
        <button id="lg-refresh-btn" class="btn-sec" type="button">Load Pendle &times; Morpho Yields</button>
      </div>
      <div id="lg-output" class="mono muted">Preview live Pendle PT &times; Morpho Blue net loop APYs.</div>
    </div>
  </section>

  <!-- TAB 5: SIM & WATCH -->
  <section id="tab-simwatch" class="panel">
    <div class="card">
      <div class="card-title">
        <span>Multi-Chain eth_call Simulator</span>
        <span class="pill">Free &middot; Zero Key</span>
      </div>
      <div class="row">
        <div class="w-115">
          <label for="sim-chain">Chain</label>
          <select id="sim-chain">
            <option value="base" selected>Base</option>
            <option value="ethereum">Ethereum</option>
            <option value="arbitrum">Arbitrum</option>
            <option value="optimism">Optimism</option>
            <option value="polygon">Polygon</option>
          </select>
        </div>
        <div>
          <label for="sim-to">To Contract Address</label>
          <input id="sim-to" type="text" value="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" placeholder="0x..." />
        </div>
      </div>
      <label for="sim-data">Calldata Hex (0x...)</label>
      <textarea id="sim-data" class="sim-textarea" placeholder="0x...">0x18160ddd</textarea>
      <div class="row">
        <div>
          <label for="sim-from">From (optional)</label>
          <input id="sim-from" type="text" placeholder="0x..." />
        </div>
        <div class="w-120">
          <label for="sim-value">Value (wei / 0x)</label>
          <input id="sim-value" type="text" placeholder="0" />
        </div>
      </div>
      <div class="row-auto">
        <button id="sim-run-btn" class="btn" type="button">Simulate eth_call</button>
        <button id="sim-sample-btn" class="btn-sec" type="button">USDC totalSupply</button>
        <button id="sim-from-cd-btn" class="btn-sec" type="button">From Calldata Tab</button>
      </div>
      <div id="sim-output" class="mono muted">Runs eth_call + eth_estimateGas and decodes Error(string) / Panic reverts via monitor.monis.dpdns.org.</div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>24&times;7 Proxy &amp; Balance Watcher</span>
        <span class="pill">Pro &middot; $2/7d &middot; $5/30d</span>
      </div>
      <div class="muted fs-11 mb-6">
        Zero signup/KYC. Watch up to 15 contracts across 5 chains for EIP-1967 proxy upgrades, bytecode changes, and balance drains.
      </div>
      <label for="watch-key">Pro API Key (mcpw_...)</label>
      <input id="watch-key" type="password" placeholder="mcpw_... (stored locally in VS Code)" />
      <div class="row-auto">
        <button id="watch-save-btn" class="btn" type="button">Save Key</button>
        <button id="watch-refresh-btn" class="btn-sec" type="button">Refresh</button>
        <button id="watch-clear-btn" class="btn-sec" type="button">Clear</button>
        <button class="link-btn" data-url="${escapeHtml(LINKS.cloudPro)}" type="button">Web Checkout &#8599;</button>
      </div>
      <div id="pro-key-health" class="mono fs-105 muted mb-4"></div>
      <div id="watch-status" class="mono muted mb-6"></div>

      <details id="pro-checkout-details" class="checkout-details">
        <summary class="checkout-summary">Get Pro Key ($2/7d &middot; $5/30d &middot; $12/90d USDC) &mdash; In-IDE 2-Step Checkout</summary>
        <div class="checkout-body">
          <div class="row">
            <div>
              <label for="co-chain">USDC Network</label>
              <select id="co-chain">
                <option value="base" selected>Base USDC</option>
                <option value="arbitrum">Arbitrum USDC</option>
                <option value="solana">Solana USDC</option>
              </select>
            </div>
            <div>
              <label for="co-plan">Plan</label>
              <select id="co-plan">
                <option value="7d">$2 / 7d Sprint</option>
                <option value="30d" selected>$5 / 30d Pro</option>
                <option value="90d">$12 / 90d Pro</option>
              </select>
            </div>
          </div>
          <label for="co-payer">Optional Sender Wallet (extra anti-spoof lock)</label>
          <input id="co-payer" type="text" placeholder="0x... or Solana Base58 (optional)" />
          <div class="row-auto">
            <button id="co-start-btn" class="btn" type="button">1. Generate Exact USDC Amount</button>
            <button id="co-reset-btn" class="btn-sec hidden" type="button">New Quote</button>
          </div>
          <div id="co-status" class="mono fs-105 muted"></div>

          <div id="co-quote-box" class="quote-box hidden">
            <div class="row-between">
              <span id="co-amount" class="quote-amount"></span>
              <button id="co-copy-amount" class="btn-sec" type="button">Copy Amount</button>
            </div>
            <div id="co-receiver" class="mono fs-105 mt-4"></div>
            <div class="row-auto mt-4">
              <button id="co-copy-receiver" class="btn-sec" type="button">Copy Receiver</button>
              <span id="co-expiry" class="mono fs-10 muted"></span>
            </div>
            <div class="row-auto mt-4">
              <button id="co-pay-wallet" class="btn" type="button">Pay Exact USDC in Browser Wallet →</button>
            </div>
            <div class="muted fs-105 my-6">
              Send the exact 6-decimal amount to cryptographically bind your session. Pending quote persists if you restart VS Code.
            </div>
            <label for="co-txhash">Step 2: Paste On-Chain txHash / Signature</label>
            <input id="co-txhash" type="text" placeholder="0x... or Solana signature" />
            <button id="co-activate-btn" class="btn" type="button">2. Verify &amp; Auto-Activate Key</button>
          </div>
        </div>
      </details>

      <div class="divider-top">
        <div class="row">
          <div>
            <label for="watch-name">Label</label>
            <input id="watch-name" type="text" placeholder="USDC Proxy" />
          </div>
          <div class="w-110">
            <label for="watch-chain">Chain</label>
            <select id="watch-chain">
              <option value="base" selected>Base</option>
              <option value="ethereum">Ethereum</option>
              <option value="arbitrum">Arbitrum</option>
              <option value="optimism">Optimism</option>
              <option value="polygon">Polygon</option>
            </select>
          </div>
        </div>
        <label for="watch-addr">Contract / Wallet Address</label>
        <input id="watch-addr" type="text" placeholder="0x..." />
        <div class="row">
          <div>
            <label for="watch-webhook">Alert Webhook (HTTPS Discord/Slack/TG)</label>
            <input id="watch-webhook" type="text" placeholder="https://discord.com/api/webhooks/..." />
          </div>
          <div class="w-105">
            <label for="watch-min-eth">Min ETH</label>
            <input id="watch-min-eth" type="text" placeholder="0.1" />
          </div>
        </div>
        <div class="check-row">
          <label><input id="watch-code" type="checkbox" checked /> Watch Bytecode</label>
          <label><input id="watch-proxy" type="checkbox" checked /> Watch EIP-1967 Proxy</label>
        </div>
        <button id="watch-add-btn" class="btn-sec" type="button">Add 24&times;7 Watch</button>
      </div>

      <div id="watch-list" class="mt-8"></div>
    </div>
  </section>

  <div class="footer-links">
    <span>Live EVM Routing, Widget &amp; CLIs:</span>
    <div>
      <button class="link-btn" data-url="${escapeHtml(LINKS.agentRouteBridge)}" type="button">AgentRoute 59-Chain Bridge</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.agentRouteBasePolygon)}" type="button">Base &rarr; Polygon Corridor</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.swapWidgetDemo)}" type="button">Swap Widget Demo</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.sharp)}" type="button">Sharp CLOB V2 &amp; Perps</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.sharpPerps)}" type="button">Sharp Perps</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.sharpCopyWhales)}" type="button">Copy Whales</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.fundingRadar)}" type="button">Funding Radar</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.loopGuard)}" type="button">LoopGuard Risk</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.evmDecoderOnline)}" type="button">Online EVM Decoder</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.moniTools)}" type="button">Moni DevTools</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.moniSwap)}" type="button">MoniSwap Rug-Shield</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.huggingface)}" type="button">HF Spaces &amp; Dataset</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.cloudPro)}" type="button">Moni Watch Cloud</button>
    </div>
    <div>
      <button class="link-btn" data-copy="npx @moni73/defi-agent-tools@1.3.1" type="button">Copy npx @moni73/defi-agent-tools@1.3.1</button>
      &middot;
      <button class="link-btn" data-copy="npx @moni73/swap-widget@1.1.0" type="button">Copy npx @moni73/swap-widget@1.1.0</button>
      &middot;
      <button class="link-btn" data-copy="pip install defi-agent-tools-py==0.4.1" type="button">Copy pip install defi-agent-tools-py==0.4.1</button>
      &middot;
      <button class="link-btn" data-copy="io.github.adityawirawan002/agentroute" type="button">MCP: io.github.adityawirawan002/agentroute</button>
      &middot;
      <button class="link-btn" data-copy="npx @moni73/sharp-poly-cli@1.4.0" type="button">Copy npx @moni73/sharp-poly-cli@1.4.0</button>
    </div>
  </div>

  <script nonce="${nonce}">
    (function () {
      const vscode = acquireVsCodeApi();
      const DICT = ${dictJson};
      const SAMPLE_TRANSFER = ${safeJsonForScript(sampleTransfer)};
      const SAMPLE_PERMIT2 = ${safeJsonForScript(samplePermit2)};

      const byId = (id) => document.getElementById(id);

      function clearNode(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
      }

      function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
      }

      function makeCopyBtn(value) {
        const btn = el("button", "btn-sec", "Copy");
        btn.type = "button";
        btn.setAttribute("data-copy", String(value ?? ""));
        return btn;
      }

      function makeKv(label, value, valueClass, withCopy) {
        const row = el("div", "kv");
        row.appendChild(el("span", "kv-label", label));
        if (value instanceof Node) {
          row.appendChild(value);
        } else {
          row.appendChild(el("span", valueClass || "mono", value));
        }
        if (withCopy !== false) {
          row.appendChild(makeCopyBtn(typeof withCopy === "string" ? withCopy : value));
        } else {
          row.appendChild(el("span"));
        }
        return row;
      }

      function setSimpleMessage(container, text, className) {
        clearNode(container);
        container.appendChild(el("div", className || "mono muted", text));
      }

      function switchTab(name) {
        document.querySelectorAll(".tab").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.tab === name);
        });
        document.querySelectorAll(".panel").forEach((p) => {
          p.classList.toggle("active", p.id === "tab-" + name);
        });
      }

      function isSafeExternalUrl(raw) {
        if (typeof raw !== "string") return false;
        const trimmed = raw.trim();
        if (!trimmed) return false;
        try {
          const parsed = new URL(trimmed);
          return parsed.protocol === "https:" && Boolean(parsed.hostname);
        } catch {
          return false;
        }
      }

      function openSafeExternal(rawUrl) {
        if (!isSafeExternalUrl(rawUrl)) return;
        const parsed = new URL(rawUrl.trim());
        vscode.postMessage({ type: "openExternal", url: parsed.toString() });
      }

      document.querySelectorAll(".tab").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
      });

      document.querySelectorAll(".link-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.url) openSafeExternal(btn.dataset.url);
        });
      });

      document.body.addEventListener("click", (ev) => {
        const copyBtn = ev.target.closest("[data-copy]");
        if (copyBtn) {
          vscode.postMessage({ type: "copyText", text: copyBtn.getAttribute("data-copy") });
        }
      });

      // Calldata actions
      const cdInput = byId("cd-input");
      const cdSig = byId("cd-sig");
      const cdOutput = byId("cd-output");

      function requestDecode(liveLookup) {
        clearNode(cdOutput);
        cdOutput.appendChild(el("div", "card-title", "Decoded Output"));
        cdOutput.appendChild(el("div", "mono muted", "Decoding..."));
        vscode.postMessage({
          type: "decodeCalldata",
          calldata: cdInput.value,
          signature: cdSig.value,
          liveLookup: Boolean(liveLookup)
        });
      }

      byId("cd-decode-btn").addEventListener("click", () => requestDecode(false));
      byId("cd-openchain-btn").addEventListener("click", () => requestDecode(true));
      byId("cd-sample-erc20").addEventListener("click", () => {
        cdInput.value = SAMPLE_TRANSFER;
        cdSig.value = "";
        requestDecode(false);
      });
      byId("cd-sample-permit2").addEventListener("click", () => {
        cdInput.value = SAMPLE_PERMIT2;
        cdSig.value = "";
        requestDecode(false);
      });

      // Keccak actions
      const kInput = byId("k-input");
      const kOutput = byId("k-output");
      function requestKeccak(isHex) {
        vscode.postMessage({ type: "computeKeccak", input: kInput.value, isHex: Boolean(isHex) });
      }
      byId("k-run-btn").addEventListener("click", () => requestKeccak(false));
      byId("k-hex-btn").addEventListener("click", () => requestKeccak(true));
      byId("k-event-btn").addEventListener("click", () => {
        kInput.value = "Transfer(address,address,uint256)";
        requestKeccak(false);
      });

      // Selector dictionary filter
      const dictFilter = byId("dict-filter");
      const dictList = byId("dict-list");
      const dictCount = byId("dict-count");
      function renderDict(query) {
        const q = String(query || "").trim().toLowerCase();
        const filtered = q
          ? DICT.filter((d) =>
              d.selector.includes(q) ||
              d.protocol.toLowerCase().includes(q) ||
              d.signature.toLowerCase().includes(q)
            )
          : DICT;
        dictCount.textContent = String(filtered.length);
        clearNode(dictList);
        const frag = document.createDocumentFragment();
        for (const d of filtered) {
          const row = el("div", "dict-row");
          row.setAttribute("data-sig", d.signature);
          const wrap = el("div");
          wrap.appendChild(el("span", "mono accent bold", d.selector));
          wrap.appendChild(document.createTextNode(" "));
          wrap.appendChild(el("span", "pill", d.protocol));
          wrap.appendChild(el("div", "mono mt-2", d.signature));
          row.appendChild(wrap);
          frag.appendChild(row);
        }
        dictList.appendChild(frag);
      }
      dictFilter.addEventListener("input", () => renderDict(dictFilter.value));
      dictList.addEventListener("click", (ev) => {
        const row = ev.target.closest(".dict-row");
        if (row) {
          kInput.value = row.getAttribute("data-sig") || "";
          requestKeccak(false);
        }
      });
      renderDict("");

      // Units & Hex & EIP-55 actions
      const uAmount = byId("u-amount");
      const uUnit = byId("u-unit");
      const uOutput = byId("u-output");
      byId("u-convert-btn").addEventListener("click", () => {
        vscode.postMessage({ type: "convertUnits", amount: uAmount.value, unit: uUnit.value });
      });

      const hxInput = byId("hx-input");
      const hxOutput = byId("hx-output");
      byId("hx-to-dec").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "hexToDec", value: hxInput.value });
      });
      byId("hx-to-hex").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "decToHex", value: hxInput.value, padBytes: 0 });
      });
      byId("hx-to-hex32").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "decToHex", value: hxInput.value, padBytes: 32 });
      });

      const eip55Input = byId("eip55-input");
      const eip55Output = byId("eip55-output");
      byId("eip55-btn").addEventListener("click", () => {
        vscode.postMessage({ type: "checksumAddress", address: eip55Input.value });
      });

      // Gas, AgentRoute, LoopGuard actions
      const gasOutput = byId("gas-output");
      const arOutput = byId("ar-output");
      const lgOutput = byId("lg-output");

      byId("gas-refresh-btn").addEventListener("click", () => {
        setSimpleMessage(gasOutput, "Querying public RPCs...", "mono muted");
        vscode.postMessage({ type: "fetchGas" });
      });

      byId("ar-quote-btn").addEventListener("click", () => {
        setSimpleMessage(arOutput, "Fetching AgentRoute quote...", "mono muted");
        vscode.postMessage({
          type: "fetchQuote",
          chain: byId("ar-chain").value,
          destinationChain: byId("ar-dest").value,
          tokenIn: byId("ar-in").value,
          tokenOut: byId("ar-out").value,
          amountIn: byId("ar-amt").value
        });
      });

      byId("lg-refresh-btn").addEventListener("click", () => {
        setSimpleMessage(lgOutput, "Loading LoopGuard yields...", "mono muted");
        vscode.postMessage({ type: "fetchYields" });
      });

      // Sim & Watch + 2-Step Pro Checkout
      const simChain = byId("sim-chain");
      const simTo = byId("sim-to");
      const simData = byId("sim-data");
      const simFrom = byId("sim-from");
      const simValue = byId("sim-value");
      const simOutput = byId("sim-output");
      const watchKey = byId("watch-key");
      const watchStatus = byId("watch-status");
      const proKeyHealth = byId("pro-key-health");
      const watchList = byId("watch-list");
      let activeQuote = null;

      function renderProStatus(status, errMsg) {
        clearNode(proKeyHealth);
        if (errMsg) {
          proKeyHealth.appendChild(el("span", "err", "Key status: " + errMsg));
          return;
        }
        if (!status) return;
        const active = status.active !== false;
        const badge = el("span", active ? "ok bold" : "err bold", active ? "Pro Active" : "Pro Inactive");
        proKeyHealth.appendChild(badge);
        const parts = [];
        if (status.plan) parts.push(String(status.plan));
        if (status.chain) parts.push(String(status.chain));
        if (typeof status.daysRemaining === "number") {
          parts.push(status.daysRemaining.toFixed(1) + "d left");
        }
        if (parts.length > 0) {
          proKeyHealth.appendChild(document.createTextNode(" · " + parts.join(" · ")));
        }
      }

      function renderPendingQuote(quote) {
        activeQuote = quote || null;
        const box = byId("co-quote-box");
        const resetBtn = byId("co-reset-btn");
        if (!activeQuote) {
          box.classList.add("hidden");
          resetBtn.classList.add("hidden");
          return;
        }
        byId("pro-checkout-details").open = true;
        box.classList.remove("hidden");
        resetBtn.classList.remove("hidden");
        byId("co-amount").textContent = activeQuote.exactAmountUsdc + " USDC (" + String(activeQuote.chain || "").toUpperCase() + ")";
        byId("co-receiver").textContent = "To: " + activeQuote.receiver;
        byId("co-expiry").textContent = activeQuote.expiresAt ? ("Expires " + String(activeQuote.expiresAt).slice(11, 19) + " UTC") : "";
      }

      byId("sim-run-btn").addEventListener("click", () => {
        setSimpleMessage(simOutput, "Simulating on " + simChain.value + "...", "mono muted");
        vscode.postMessage({
          type: "simulateTx",
          chain: simChain.value,
          to: simTo.value,
          data: simData.value,
          from: simFrom.value,
          value: simValue.value
        });
      });

      byId("sim-sample-btn").addEventListener("click", () => {
        simChain.value = "base";
        simTo.value = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
        simData.value = "0x18160ddd";
        simFrom.value = "";
        simValue.value = "";
      });

      byId("sim-from-cd-btn").addEventListener("click", () => {
        if (cdInput.value.trim()) simData.value = cdInput.value.trim();
      });

      byId("watch-save-btn").addEventListener("click", () => {
        setSimpleMessage(watchStatus, "Saving Pro key & loading watches...", "mono muted");
        vscode.postMessage({ type: "saveProKey", apiKey: watchKey.value });
      });

      byId("watch-refresh-btn").addEventListener("click", () => {
        setSimpleMessage(watchStatus, "Loading watches...", "mono muted");
        vscode.postMessage({ type: "proStatus", apiKey: watchKey.value });
        vscode.postMessage({ type: "listWatches", apiKey: watchKey.value });
      });

      byId("watch-clear-btn").addEventListener("click", () => {
        watchKey.value = "";
        vscode.postMessage({ type: "clearProKey" });
      });

      byId("co-start-btn").addEventListener("click", () => {
        const btn = byId("co-start-btn");
        btn.disabled = true;
        setSimpleMessage(byId("co-status"), "Generating bound 6-decimal USDC quote...", "mono muted");
        vscode.postMessage({
          type: "proCheckout",
          chain: byId("co-chain").value,
          plan: byId("co-plan").value,
          payerAddress: byId("co-payer").value.trim()
        });
      });

      byId("co-reset-btn").addEventListener("click", () => {
        byId("co-txhash").value = "";
        vscode.postMessage({ type: "proClearCheckout" });
      });

      byId("co-copy-amount").addEventListener("click", () => {
        if (activeQuote) vscode.postMessage({ type: "copyText", text: activeQuote.exactAmountUsdc });
      });

      byId("co-copy-receiver").addEventListener("click", () => {
        if (activeQuote) vscode.postMessage({ type: "copyText", text: activeQuote.receiver });
      });

      byId("co-pay-wallet").addEventListener("click", () => {
        const c = activeQuote;
        if (!c || !c.receiver) return;
        const micros = c.exactAmountMicros || Math.round(Number(c.exactAmountUsdc || 0) * 1e6);
        const qs = new URLSearchParams({
          payChain: String(c.chain || "base"),
          payMicros: String(micros),
          payTo: String(c.receiver),
          payAmount: String(c.exactAmountUsdc || ""),
          payPlan: String(c.plan || "30d"),
          payIntent: String(c.intentId || "ide_handoff")
        });
        openSafeExternal("https://monitor.monis.dpdns.org/?" + qs.toString());
      });

      byId("co-activate-btn").addEventListener("click", () => {
        const txHash = byId("co-txhash").value.trim();
        if (!txHash) {
          setSimpleMessage(byId("co-status"), "Paste your on-chain txHash / signature first.", "err");
          return;
        }
        const btn = byId("co-activate-btn");
        btn.disabled = true;
        setSimpleMessage(byId("co-status"), "Verifying on-chain USDC transfer & activating key...", "mono muted");
        vscode.postMessage({
          type: "proActivate",
          intentId: activeQuote ? activeQuote.intentId : "",
          txHash
        });
      });

      byId("watch-add-btn").addEventListener("click", () => {
        setSimpleMessage(watchStatus, "Creating watch...", "mono muted");
        vscode.postMessage({
          type: "createWatch",
          apiKey: watchKey.value,
          name: byId("watch-name").value,
          chain: byId("watch-chain").value,
          address: byId("watch-addr").value,
          webhookUrl: byId("watch-webhook").value,
          minBalanceEth: byId("watch-min-eth").value,
          watchCode: byId("watch-code").checked,
          watchProxy: byId("watch-proxy").checked
        });
      });

      watchList.addEventListener("click", (ev) => {
        const delBtn = ev.target.closest("[data-del-watch]");
        if (delBtn) {
          const id = delBtn.getAttribute("data-del-watch");
          setSimpleMessage(watchStatus, "Deleting watch...", "mono muted");
          vscode.postMessage({ type: "deleteWatch", apiKey: watchKey.value, id });
        }
      });

      function renderWatches(w) {
        clearNode(watchList);
        if (!w || !w.ok) {
          setSimpleMessage(watchStatus, (w && w.error) || "Failed to load watches", "err");
          return;
        }
        if (w.cleared) {
          setSimpleMessage(watchStatus, "Pro key cleared.", "muted");
          return;
        }
        const expText = w.expiresAt ? " · expires " + String(w.expiresAt).slice(0, 10) : "";
        setSimpleMessage(watchStatus, "Active (" + w.watchCount + "/" + (w.maxWatches || 15) + " watches" + expText + ")", "ok");
        if (!w.watches || w.watches.length === 0) {
          watchList.appendChild(el("div", "mono muted", "No watches yet. Add a contract or wallet above."));
          return;
        }
        const frag = document.createDocumentFragment();
        for (const item of w.watches) {
          const card = el("div", "word-item");
          const meta = el("div", "word-meta");
          const left = el("span");
          left.appendChild(el("strong", "", item.name));
          left.appendChild(document.createTextNode(" "));
          left.appendChild(el("span", "pill", item.chain));
          const delBtn = el("button", "btn-sec", "Delete");
          delBtn.type = "button";
          delBtn.setAttribute("data-del-watch", item.id);
          meta.appendChild(left);
          meta.appendChild(delBtn);
          card.appendChild(meta);
          card.appendChild(el("div", "mono fs-105", item.address));
          const bal = item.lastBalanceEth !== null && item.lastBalanceEth !== undefined ? item.lastBalanceEth + " ETH" : "pending";
          const proxy = item.lastProxyImpl ? item.lastProxyImpl.slice(0, 10) + "..." + item.lastProxyImpl.slice(-6) : "none";
          const code = item.lastCodeHash ? item.lastCodeHash.slice(0, 10) : "pending";
          card.appendChild(el("div", "mono fs-10 muted mt-2", "Bal: " + bal + " · Proxy: " + proxy + " · Code: " + code));
          if (item.lastError) {
            card.appendChild(el("div", "err mono fs-10", "Err: " + item.lastError));
          }
          frag.appendChild(card);
        }
        watchList.appendChild(frag);
      }

      // Render handlers for host responses
      window.addEventListener("message", (event) => {
        const msg = event.data;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "activateTab" && msg.tab) {
          switchTab(msg.tab);
        }

        if (msg.type === "decodeResult") {
          if (msg.input) cdInput.value = msg.input;
          clearNode(cdOutput);
          if (msg.error) {
            cdOutput.appendChild(el("div", "card-title", "Decoded Output"));
            cdOutput.appendChild(el("div", "err mono", msg.error));
            return;
          }
          const d = msg.data;
          const title = el("div", "card-title");
          title.appendChild(el("span", "", "Decoded Output"));
          title.appendChild(el("span", "mono", d.byteLength + " bytes"));
          cdOutput.appendChild(title);
          cdOutput.appendChild(makeKv("Selector", d.selector, "mono accent bold"));

          const sigWrap = el("div", "my-6");
          if (d.primarySignature) {
            sigWrap.appendChild(el("span", "ok mono bold", d.primarySignature));
            sigWrap.appendChild(document.createTextNode(" "));
            sigWrap.appendChild(el("span", "pill", d.primaryProtocol || "Matched"));
          } else {
            sigWrap.appendChild(el("span", "mono muted", "Unknown selector (try + Live 4Byte Lookup)"));
          }
          cdOutput.appendChild(sigWrap);

          if (msg.openchainNote) {
            cdOutput.appendChild(el("div", "mono muted mt-4", msg.openchainNote));
          }

          if (d.params && d.params.length > 0) {
            cdOutput.appendChild(el("div", "card-title mt-8", "Decoded ABI Params"));
            for (const p of d.params) {
              cdOutput.appendChild(makeKv(p.type, p.display, "mono"));
            }
          }

          if (d.words && d.words.length > 0) {
            cdOutput.appendChild(el("div", "card-title mt-8", "32-Byte Words (" + d.wordCount + ")"));
            for (const w of d.words) {
              const wi = el("div", "word-item");
              const wm = el("div", "word-meta");
              wm.appendChild(el("span", "", "Word #" + w.index + " (" + w.offsetHex + ")"));
              wm.appendChild(el("span", "pill", w.guess));
              wi.appendChild(wm);
              wi.appendChild(el("div", "mono accent", w.display));
              wi.appendChild(el("div", "mono muted fs-10 mt-2", w.hex));
              cdOutput.appendChild(wi);
            }
          } else {
            cdOutput.appendChild(el("div", "mono muted mt-6", "No parameter words (4-byte selector only)."));
          }

          if (d.trailingHex) {
            cdOutput.appendChild(el("div", "err mono mt-4", "Trailing partial bytes: " + d.trailingHex));
          }
        }

        if (msg.type === "keccakResult") {
          if (msg.input !== undefined) kInput.value = msg.input;
          clearNode(kOutput);
          if (msg.error) {
            kOutput.appendChild(el("div", "err mono", msg.error));
            return;
          }
          const r = msg.data;
          if (r.canonical) kOutput.appendChild(makeKv("Canonical", r.canonical, "mono"));
          kOutput.appendChild(makeKv("4-Byte", r.selector, "mono accent bold"));
          kOutput.appendChild(makeKv("Keccak-256", r.hash, "mono"));
        }

        if (msg.type === "unitsResult") {
          clearNode(uOutput);
          if (msg.error) {
            uOutput.appendChild(el("div", "err mono", msg.error));
            return;
          }
          const u = msg.data;
          uOutput.appendChild(makeKv("Wei", u.wei, "mono"));
          uOutput.appendChild(makeKv("Gwei", u.gwei, "mono"));
          uOutput.appendChild(makeKv("ETH", u.eth, "mono"));
          uOutput.appendChild(makeKv("Hex Wei", u.hexWei, "mono"));
        }

        if (msg.type === "hexResult") {
          clearNode(hxOutput);
          if (msg.error) {
            hxOutput.appendChild(el("span", "err", msg.error));
            return;
          }
          hxOutput.appendChild(makeKv("Result", msg.value, "mono"));
        }

        if (msg.type === "checksumResult") {
          if (msg.input !== undefined) eip55Input.value = msg.input;
          clearNode(eip55Output);
          if (msg.error) {
            eip55Output.appendChild(el("div", "err mono", msg.error));
            return;
          }
          const c = msg.data;
          const statusRow = el("div", "mb-4 fs-11");
          statusRow.appendChild(el("span", c.wasValid ? "ok" : "accent", c.wasValid ? "Valid EIP-55 checksum" : "Normalized to EIP-55 checksum"));
          eip55Output.appendChild(statusRow);
          eip55Output.appendChild(makeKv("EIP-55", c.checksum, "mono"));
        }

        if (msg.type === "gasResult") {
          const g = msg.data;
          clearNode(gasOutput);
          for (const c of g.chains) {
            const row = el("div", "gas-row");
            if (!c.ok) {
              const box = el("div");
              box.appendChild(el("strong", "", c.name));
              box.appendChild(el("div", "err mono", c.error));
              row.appendChild(box);
            } else {
              const gweiNum = Number(c.gasPriceGwei);
              const gweiShort = Number.isFinite(gweiNum) ? (gweiNum < 0.01 ? gweiNum.toFixed(6) : gweiNum.toFixed(3)) : c.gasPriceGwei;
              const left = el("div");
              left.appendChild(el("strong", "", c.name));
              left.appendChild(document.createTextNode(" "));
              left.appendChild(el("span", "mono muted", "#" + c.chainId + " · " + c.latencyMs + "ms"));
              left.appendChild(el("div", "mono fs-10 muted", "21k: " + Number(c.cost21k).toFixed(6) + " " + c.symbol + " · 150k: " + Number(c.cost150k).toFixed(6)));
              row.appendChild(left);
              row.appendChild(el("div", "mono accent bold", gweiShort + " gwei"));
            }
            gasOutput.appendChild(row);
          }
        }

        if (msg.type === "quoteResult") {
          const q = msg.data;
          clearNode(arOutput);
          if (!q.ok) {
            arOutput.appendChild(el("div", "err mono", q.error));
            return;
          }
          const body = q.quote || {};
          const outAmt = body.amountOut || body.expectedOut || (body.best && body.best.amountOut) || JSON.stringify(body).slice(0, 180);
          const provider = body.provider || (body.best && body.best.provider) || q.mode;
          arOutput.appendChild(makeKv("Mode", el("span", "pill", provider), "", false));
          arOutput.appendChild(makeKv("Est. Out", outAmt, "mono ok"));
        }

        if (msg.type === "yieldsResult") {
          const y = msg.data;
          clearNode(lgOutput);
          if (!y.ok) {
            lgOutput.appendChild(el("div", "err mono", y.error));
            return;
          }
          if (!y.opportunities || y.opportunities.length === 0) {
            lgOutput.appendChild(el("div", "mono muted", "No active opportunities returned right now."));
            return;
          }
          for (const item of y.opportunities.slice(0, 5)) {
            const title = item.market || item.name || item.ptSymbol || item.id || "Pendle × Morpho";
            const apy = item.netApyPct ?? item.netApy ?? item.impliedApyPct ?? item.apy ?? "-";
            const chain = item.chain || "";
            const row = el("div", "gas-row");
            const left = el("div");
            left.appendChild(el("strong", "", title));
            left.appendChild(document.createTextNode(" "));
            left.appendChild(el("span", "pill", chain));
            row.appendChild(left);
            row.appendChild(el("div", "mono ok bold", apy + "%"));
            lgOutput.appendChild(row);
          }
        }

        if (msg.type === "simulateResult") {
          const s = msg.data;
          clearNode(simOutput);
          if (!s || !s.ok) {
            simOutput.appendChild(el("div", "err mono", (s && s.error) || "Simulation failed"));
            return;
          }
          const stWrap = el("span");
          stWrap.appendChild(el("span", s.success ? "ok bold" : "err bold", s.success ? "SUCCESS" : "REVERTED"));
          stWrap.appendChild(document.createTextNode(" "));
          stWrap.appendChild(el("span", "pill", s.chain));
          if (s.latencyMs !== null && s.latencyMs !== undefined) {
            stWrap.appendChild(el("span", "mono muted", " · " + s.latencyMs + "ms"));
          }
          simOutput.appendChild(makeKv("Status", stWrap, "", false));
          if (s.gasEstimate !== null && s.gasEstimate !== undefined) {
            simOutput.appendChild(makeKv("Gas Est.", String(s.gasEstimate), "mono accent bold"));
          }
          if (s.revertReason) {
            simOutput.appendChild(makeKv("Revert", s.revertReason, "err mono"));
          }
          if (s.customErrorSelector) {
            simOutput.appendChild(makeKv("Error 4B", s.customErrorSelector, "mono accent"));
          }
          if (s.returnData) {
            simOutput.appendChild(makeKv("Return", s.returnData, "mono"));
          }
        }

        if (msg.type === "proKeyLoaded") {
          watchKey.value = msg.apiKey || "";
          if (msg.pendingCheckout !== undefined) {
            renderPendingQuote(msg.pendingCheckout);
          }
          if (msg.apiKey) {
            setSimpleMessage(watchStatus, "Pro key loaded locally. Click Refresh to view watches.", "ok");
          } else {
            setSimpleMessage(watchStatus, "No Pro key saved. Paste an mcpw_... key or unlock with USDC below.", "muted");
          }
        }

        if (msg.type === "proStatusResult") {
          renderProStatus(msg.ok ? msg.status : null, msg.ok ? null : msg.error);
        }

        if (msg.type === "proCheckoutResult") {
          byId("co-start-btn").disabled = false;
          if (!msg.ok) {
            setSimpleMessage(byId("co-status"), msg.error || "Checkout failed.", "err");
            return;
          }
          setSimpleMessage(byId("co-status"), "Quote bound! Send exact USDC amount, then paste txHash below.", "ok");
          renderPendingQuote(msg.data);
        }

        if (msg.type === "proCheckoutCleared") {
          renderPendingQuote(null);
          setSimpleMessage(byId("co-status"), "Pending checkout cleared.", "muted");
        }

        if (msg.type === "proActivateResult") {
          byId("co-activate-btn").disabled = false;
          if (!msg.ok) {
            setSimpleMessage(byId("co-status"), msg.error || "Activation failed.", "err");
            return;
          }
          const act = msg.activated || {};
          watchKey.value = act.apiKey || "";
          byId("co-txhash").value = "";
          renderPendingQuote(null);
          byId("pro-checkout-details").open = false;
          setSimpleMessage(byId("co-status"), "Activated " + (act.plan || "Pro") + " key and saved to VS Code!", "ok");
          if (msg.status) renderProStatus(msg.status, null);
          if (msg.watches) renderWatches(msg.watches);
        }

        if (msg.type === "watchActionResult") {
          const r = msg.data;
          if (!r || !r.ok) {
            setSimpleMessage(watchStatus, (r && r.error) || "Action failed", "err");
          } else if (msg.action === "create") {
            setSimpleMessage(watchStatus, "Watch added (" + (r.watch && r.watch.name) + ").", "ok");
            byId("watch-name").value = "";
            byId("watch-addr").value = "";
          } else if (msg.action === "delete") {
            setSimpleMessage(watchStatus, "Watch removed.", "ok");
          }
        }

        if (msg.type === "watchesResult") {
          renderWatches(msg.data);
        }
      });

      // Trigger initial offline decode & keccak on load
      requestDecode(false);
      requestKeccak(false);
      vscode.postMessage({ type: "initSimWatch" });
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  createNonce,
  escapeHtml,
  renderWebviewHtml
};
