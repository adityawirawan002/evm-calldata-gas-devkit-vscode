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

function renderWebviewHtml(webview) {
  const nonce = createNonce();
  const cspSource = webview && webview.cspSource ? webview.cspSource : "'self'";
  const dictJson = JSON.stringify(SELECTOR_DICTIONARY).replace(/</g, "\\u003c");
  const linksJson = JSON.stringify(LINKS).replace(/</g, "\\u003c");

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
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} data:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EVM Calldata, ABI &amp; Gas DevKit</title>
  <style>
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
    .row { display: flex; gap: 6px; align-items: center; }
    .row > * { flex: 1; }
    .row-auto { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; margin-bottom: 6px; }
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
    .mono {
      font-family: var(--mono);
      word-break: break-all;
      font-size: 11px;
    }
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
    <span class="mono" style="color:var(--muted);font-size:10px;">Keccak · ABI · Gas</span>
  </div>

  <div class="tabs" role="tablist">
    <button class="tab active" data-tab="calldata">Calldata</button>
    <button class="tab" data-tab="keccak">Keccak / ABI</button>
    <button class="tab" data-tab="units">Units &amp; EIP-55</button>
    <button class="tab" data-tab="gas">Gas &amp; Routes</button>
    <button class="tab" data-tab="simwatch">Sim &amp; Watch <span class="pro-pill">Pro</span></button>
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
        <button id="cd-decode-btn" class="btn">Decode Offline</button>
        <button id="cd-openchain-btn" class="btn-sec">+ Live 4Byte Lookup</button>
        <button id="cd-sample-erc20" class="btn-sec">ERC-20</button>
        <button id="cd-sample-permit2" class="btn-sec">Permit2</button>
      </div>
    </div>
    <div id="cd-output" class="card">
      <div class="card-title">Decoded Output</div>
      <div class="mono" style="color:var(--muted);">Click "Decode Offline" to inspect selector &amp; 32-byte ABI words.</div>
    </div>
  </section>

  <!-- TAB 2: KECCAK / ABI -->
  <section id="tab-keccak" class="panel">
    <div class="card">
      <div class="card-title"><span>Keccak-256 · 4-Byte · Topic0</span></div>
      <label for="k-input">Solidity Signature, UTF-8 Text, or Hex</label>
      <input id="k-input" type="text" value="transfer(address,uint256)" placeholder="transfer(address,uint256)" />
      <div class="row-auto">
        <button id="k-run-btn" class="btn">Compute Hash</button>
        <button id="k-hex-btn" class="btn-sec">Hash Raw Hex</button>
        <button id="k-event-btn" class="btn-sec">Sample Event</button>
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
        <div style="max-width:95px;">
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
      <button id="u-convert-btn" class="btn">Convert Exact BigInt</button>
      <div id="u-output" style="margin-top:7px;"></div>
    </div>

    <div class="card">
      <div class="card-title"><span>Hex &harr; Decimal (Arbitrary BigInt)</span></div>
      <div class="row">
        <input id="hx-input" type="text" value="0xde0b6b3a7640000" placeholder="0x... or decimal" />
      </div>
      <div class="row-auto">
        <button id="hx-to-dec" class="btn-sec">Hex &rarr; Dec</button>
        <button id="hx-to-hex" class="btn-sec">Dec &rarr; Hex</button>
        <button id="hx-to-hex32" class="btn-sec">Dec &rarr; 32B Hex</button>
      </div>
      <div id="hx-output" class="mono"></div>
    </div>

    <div class="card">
      <div class="card-title"><span>EIP-55 Checksum Address</span></div>
      <input id="eip55-input" type="text" value="0xd8da6bf26964af9d7eed9e03e53415d37aa96045" placeholder="0x..." />
      <button id="eip55-btn" class="btn">Checksum &amp; Validate</button>
      <div id="eip55-output" style="margin-top:6px;"></div>
    </div>
  </section>

  <!-- TAB 4: GAS & ROUTES -->
  <section id="tab-gas" class="panel">
    <div class="card">
      <div class="card-title">
        <span>Live 5-Chain Gas Tracker</span>
        <button id="gas-refresh-btn" class="btn-sec">Refresh</button>
      </div>
      <div id="gas-output" class="gas-grid">
        <div class="mono" style="color:var(--muted);">Click Refresh to query public RPC gas prices (Eth, Base, Arb, OP, Polygon).</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>AgentRoute Live Quote</span>
        <button class="link-btn" data-url="${escapeHtml(LINKS.agentRoute)}">Open AgentRoute &#8599;</button>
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
      <button id="ar-quote-btn" class="btn">Fetch Live Quote</button>
      <div id="ar-output" style="margin-top:6px;"></div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>LoopGuard Yield Preview</span>
        <button class="link-btn" data-url="${escapeHtml(LINKS.loopGuard)}">Open LoopGuard &#8599;</button>
      </div>
      <div class="row-auto">
        <button id="lg-refresh-btn" class="btn-sec">Load Pendle &times; Morpho Yields</button>
      </div>
      <div id="lg-output" class="mono" style="color:var(--muted);">Preview live Pendle PT &times; Morpho Blue net loop APYs.</div>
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
        <div style="max-width:115px;">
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
      <textarea id="sim-data" style="min-height:48px;" placeholder="0x...">0x18160ddd</textarea>
      <div class="row">
        <div>
          <label for="sim-from">From (optional)</label>
          <input id="sim-from" type="text" placeholder="0x..." />
        </div>
        <div style="max-width:120px;">
          <label for="sim-value">Value (wei / 0x)</label>
          <input id="sim-value" type="text" placeholder="0" />
        </div>
      </div>
      <div class="row-auto">
        <button id="sim-run-btn" class="btn">Simulate eth_call</button>
        <button id="sim-sample-btn" class="btn-sec">USDC totalSupply</button>
        <button id="sim-from-cd-btn" class="btn-sec">From Calldata Tab</button>
      </div>
      <div id="sim-output" class="mono" style="color:var(--muted);">Runs eth_call + eth_estimateGas and decodes Error(string) / Panic reverts via monitor.monis.dpdns.org.</div>
    </div>

    <div class="card">
      <div class="card-title">
        <span>24&times;7 Proxy &amp; Balance Watcher</span>
        <span class="pill">Optional Pro &middot; $5/30d</span>
      </div>
      <div style="color:var(--muted);font-size:11px;margin-bottom:6px;">
        Zero signup/KYC. Watch up to 15 contracts across 5 chains for EIP-1967 proxy upgrades, bytecode changes, and balance drains.
      </div>
      <label for="watch-key">Pro API Key (mcpw_...)</label>
      <input id="watch-key" type="password" placeholder="mcpw_... (stored locally in VS Code)" />
      <div class="row-auto">
        <button id="watch-save-btn" class="btn">Save Key</button>
        <button id="watch-refresh-btn" class="btn-sec">Refresh</button>
        <button id="watch-clear-btn" class="btn-sec">Clear</button>
        <button class="link-btn" data-url="${escapeHtml(LINKS.cloudPro)}">Get Pro Key (Base/Solana USDC) &#8599;</button>
      </div>
      <div id="watch-status" class="mono" style="color:var(--muted);margin-bottom:6px;"></div>

      <div style="border-top:1px dashed var(--border);padding-top:7px;margin-top:4px;">
        <div class="row">
          <div>
            <label for="watch-name">Label</label>
            <input id="watch-name" type="text" placeholder="USDC Proxy" />
          </div>
          <div style="max-width:110px;">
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
          <div style="max-width:105px;">
            <label for="watch-min-eth">Min ETH</label>
            <input id="watch-min-eth" type="text" placeholder="0.1" />
          </div>
        </div>
        <div class="check-row">
          <label><input id="watch-code" type="checkbox" checked /> Watch Bytecode</label>
          <label><input id="watch-proxy" type="checkbox" checked /> Watch EIP-1967 Proxy</label>
        </div>
        <button id="watch-add-btn" class="btn-sec">Add 24&times;7 Watch</button>
      </div>

      <div id="watch-list" style="margin-top:8px;"></div>
    </div>
  </section>

  <div class="footer-links">
    <span>Live EVM Routing &amp; Yields:</span>
    <div>
      <button class="link-btn" data-url="${escapeHtml(LINKS.agentRoute)}">AgentRoute</button>
      &middot;
      <button class="link-btn" data-url="${escapeHtml(LINKS.loopGuard)}">LoopGuard</button>
    </div>
  </div>

  <script nonce="${nonce}">
    (function () {
      const vscode = acquireVsCodeApi();
      const DICT = ${dictJson};
      const SAMPLE_TRANSFER = ${JSON.stringify(sampleTransfer)};
      const SAMPLE_PERMIT2 = ${JSON.stringify(samplePermit2)};

      function esc(v) {
        return String(v ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function switchTab(name) {
        document.querySelectorAll(".tab").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.tab === name);
        });
        document.querySelectorAll(".panel").forEach((p) => {
          p.classList.toggle("active", p.id === "tab-" + name);
        });
      }

      document.querySelectorAll(".tab").forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
      });

      document.querySelectorAll(".link-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.dataset.url) vscode.postMessage({ type: "openExternal", url: btn.dataset.url });
        });
      });

      document.body.addEventListener("click", (ev) => {
        const copyBtn = ev.target.closest("[data-copy]");
        if (copyBtn) {
          vscode.postMessage({ type: "copyText", text: copyBtn.getAttribute("data-copy") });
        }
      });

      // Calldata actions
      const cdInput = document.getElementById("cd-input");
      const cdSig = document.getElementById("cd-sig");
      const cdOutput = document.getElementById("cd-output");

      function requestDecode(liveLookup) {
        cdOutput.innerHTML = '<div class="card-title">Decoded Output</div><div class="mono" style="color:var(--muted);">Decoding...</div>';
        vscode.postMessage({
          type: "decodeCalldata",
          calldata: cdInput.value,
          signature: cdSig.value,
          liveLookup: Boolean(liveLookup)
        });
      }

      document.getElementById("cd-decode-btn").addEventListener("click", () => requestDecode(false));
      document.getElementById("cd-openchain-btn").addEventListener("click", () => requestDecode(true));
      document.getElementById("cd-sample-erc20").addEventListener("click", () => {
        cdInput.value = SAMPLE_TRANSFER;
        cdSig.value = "";
        requestDecode(false);
      });
      document.getElementById("cd-sample-permit2").addEventListener("click", () => {
        cdInput.value = SAMPLE_PERMIT2;
        cdSig.value = "";
        requestDecode(false);
      });

      // Keccak actions
      const kInput = document.getElementById("k-input");
      const kOutput = document.getElementById("k-output");
      function requestKeccak(isHex) {
        vscode.postMessage({ type: "computeKeccak", input: kInput.value, isHex: Boolean(isHex) });
      }
      document.getElementById("k-run-btn").addEventListener("click", () => requestKeccak(false));
      document.getElementById("k-hex-btn").addEventListener("click", () => requestKeccak(true));
      document.getElementById("k-event-btn").addEventListener("click", () => {
        kInput.value = "Transfer(address,address,uint256)";
        requestKeccak(false);
      });

      // Selector dictionary filter
      const dictFilter = document.getElementById("dict-filter");
      const dictList = document.getElementById("dict-list");
      const dictCount = document.getElementById("dict-count");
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
        dictList.innerHTML = filtered
          .map((d) =>
            '<div class="dict-row" data-sig="' + esc(d.signature) + '">' +
              '<div><span class="mono" style="color:var(--accent);font-weight:700;">' + esc(d.selector) + '</span> ' +
              '<span class="pill">' + esc(d.protocol) + '</span>' +
              '<div class="mono" style="margin-top:2px;">' + esc(d.signature) + '</div></div>' +
            '</div>'
          )
          .join("");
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
      const uAmount = document.getElementById("u-amount");
      const uUnit = document.getElementById("u-unit");
      const uOutput = document.getElementById("u-output");
      document.getElementById("u-convert-btn").addEventListener("click", () => {
        vscode.postMessage({ type: "convertUnits", amount: uAmount.value, unit: uUnit.value });
      });

      const hxInput = document.getElementById("hx-input");
      const hxOutput = document.getElementById("hx-output");
      document.getElementById("hx-to-dec").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "hexToDec", value: hxInput.value });
      });
      document.getElementById("hx-to-hex").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "decToHex", value: hxInput.value, padBytes: 0 });
      });
      document.getElementById("hx-to-hex32").addEventListener("click", () => {
        vscode.postMessage({ type: "convertHex", mode: "decToHex", value: hxInput.value, padBytes: 32 });
      });

      const eip55Input = document.getElementById("eip55-input");
      const eip55Output = document.getElementById("eip55-output");
      document.getElementById("eip55-btn").addEventListener("click", () => {
        vscode.postMessage({ type: "checksumAddress", address: eip55Input.value });
      });

      // Gas, AgentRoute, LoopGuard actions
      const gasOutput = document.getElementById("gas-output");
      const arOutput = document.getElementById("ar-output");
      const lgOutput = document.getElementById("lg-output");

      document.getElementById("gas-refresh-btn").addEventListener("click", () => {
        gasOutput.innerHTML = '<div class="mono" style="color:var(--muted);">Querying public RPCs...</div>';
        vscode.postMessage({ type: "fetchGas" });
      });

      document.getElementById("ar-quote-btn").addEventListener("click", () => {
        arOutput.innerHTML = '<div class="mono" style="color:var(--muted);">Fetching AgentRoute quote...</div>';
        vscode.postMessage({
          type: "fetchQuote",
          chain: document.getElementById("ar-chain").value,
          destinationChain: document.getElementById("ar-dest").value,
          tokenIn: document.getElementById("ar-in").value,
          tokenOut: document.getElementById("ar-out").value,
          amountIn: document.getElementById("ar-amt").value
        });
      });

      document.getElementById("lg-refresh-btn").addEventListener("click", () => {
        lgOutput.innerHTML = '<div class="mono" style="color:var(--muted);">Loading LoopGuard yields...</div>';
        vscode.postMessage({ type: "fetchYields" });
      });

      // Sim & Watch actions
      const simChain = document.getElementById("sim-chain");
      const simTo = document.getElementById("sim-to");
      const simData = document.getElementById("sim-data");
      const simFrom = document.getElementById("sim-from");
      const simValue = document.getElementById("sim-value");
      const simOutput = document.getElementById("sim-output");
      const watchKey = document.getElementById("watch-key");
      const watchStatus = document.getElementById("watch-status");
      const watchList = document.getElementById("watch-list");

      document.getElementById("sim-run-btn").addEventListener("click", () => {
        simOutput.innerHTML = '<div class="mono" style="color:var(--muted);">Simulating on ' + esc(simChain.value) + '...</div>';
        vscode.postMessage({
          type: "simulateTx",
          chain: simChain.value,
          to: simTo.value,
          data: simData.value,
          from: simFrom.value,
          value: simValue.value
        });
      });

      document.getElementById("sim-sample-btn").addEventListener("click", () => {
        simChain.value = "base";
        simTo.value = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
        simData.value = "0x18160ddd";
        simFrom.value = "";
        simValue.value = "";
      });

      document.getElementById("sim-from-cd-btn").addEventListener("click", () => {
        if (cdInput.value.trim()) simData.value = cdInput.value.trim();
      });

      document.getElementById("watch-save-btn").addEventListener("click", () => {
        watchStatus.innerHTML = '<span style="color:var(--muted);">Saving key &amp; loading watches...</span>';
        vscode.postMessage({ type: "saveProKey", apiKey: watchKey.value });
      });

      document.getElementById("watch-refresh-btn").addEventListener("click", () => {
        watchStatus.innerHTML = '<span style="color:var(--muted);">Loading watches...</span>';
        vscode.postMessage({ type: "listWatches", apiKey: watchKey.value });
      });

      document.getElementById("watch-clear-btn").addEventListener("click", () => {
        watchKey.value = "";
        vscode.postMessage({ type: "clearProKey" });
      });

      document.getElementById("watch-add-btn").addEventListener("click", () => {
        watchStatus.innerHTML = '<span style="color:var(--muted);">Creating watch...</span>';
        vscode.postMessage({
          type: "createWatch",
          apiKey: watchKey.value,
          name: document.getElementById("watch-name").value,
          chain: document.getElementById("watch-chain").value,
          address: document.getElementById("watch-addr").value,
          webhookUrl: document.getElementById("watch-webhook").value,
          minBalanceEth: document.getElementById("watch-min-eth").value,
          watchCode: document.getElementById("watch-code").checked,
          watchProxy: document.getElementById("watch-proxy").checked
        });
      });

      watchList.addEventListener("click", (ev) => {
        const delBtn = ev.target.closest("[data-del-watch]");
        if (delBtn) {
          const id = delBtn.getAttribute("data-del-watch");
          watchStatus.innerHTML = '<span style="color:var(--muted);">Deleting watch...</span>';
          vscode.postMessage({ type: "deleteWatch", apiKey: watchKey.value, id });
        }
      });

      // Render handlers for host responses
      window.addEventListener("message", (event) => {
        const msg = event.data;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "activateTab" && msg.tab) {
          switchTab(msg.tab);
        }

        if (msg.type === "decodeResult") {
          if (msg.input) cdInput.value = msg.input;
          if (msg.error) {
            cdOutput.innerHTML = '<div class="card-title">Decoded Output</div><div class="err mono">' + esc(msg.error) + '</div>';
            return;
          }
          const d = msg.data;
          const sigHtml = d.primarySignature
            ? '<span class="ok mono" style="font-weight:700;">' + esc(d.primarySignature) + '</span> <span class="pill">' + esc(d.primaryProtocol || "Matched") + '</span>'
            : '<span class="mono" style="color:var(--muted);">Unknown selector (try + Live 4Byte Lookup)</span>';

          let paramsHtml = "";
          if (d.params && d.params.length > 0) {
            paramsHtml = '<div class="card-title" style="margin-top:8px;">Decoded ABI Parameters</div>' +
              d.params.map((p) =>
                '<div class="word-item"><div class="word-meta"><span>arg[' + p.index + '] · ' + esc(p.type) + '</span>' +
                '<button class="btn-sec" data-copy="' + esc(p.value) + '">Copy</button></div>' +
                '<div class="mono">' + esc(p.value) + '</div></div>'
              ).join("");
          }

          const wordsHtml = d.words.length > 0
            ? '<div class="card-title" style="margin-top:8px;">32-Byte Words (' + d.wordCount + ')</div>' +
              d.words.map((w) =>
                '<div class="word-item"><div class="word-meta"><span>Word #' + w.index + ' (' + esc(w.offsetHex) + ')</span><span class="pill">' + esc(w.guess) + '</span></div>' +
                '<div class="mono" style="color:var(--accent);">' + esc(w.display) + '</div>' +
                '<div class="mono" style="color:var(--muted);font-size:10px;margin-top:2px;">' + esc(w.hex) + '</div></div>'
              ).join("")
            : '<div class="mono" style="color:var(--muted);margin-top:6px;">No parameter words (4-byte selector only).</div>';

          const openchainNote = msg.openchainNote ? '<div class="mono" style="color:var(--muted);margin-top:4px;">' + esc(msg.openchainNote) + '</div>' : "";

          cdOutput.innerHTML =
            '<div class="card-title"><span>Decoded Output</span><span class="mono">' + d.byteLength + ' bytes</span></div>' +
            '<div class="kv"><span class="kv-label">Selector</span><span class="mono" style="color:var(--accent);font-weight:700;">' + esc(d.selector) + '</span><button class="btn-sec" data-copy="' + esc(d.selector) + '">Copy</button></div>' +
            '<div style="margin:6px 0;">' + sigHtml + '</div>' +
            openchainNote +
            paramsHtml +
            wordsHtml +
            (d.trailingHex ? '<div class="err mono" style="margin-top:4px;">Trailing partial bytes: ' + esc(d.trailingHex) + '</div>' : "");
        }

        if (msg.type === "keccakResult") {
          if (msg.input !== undefined) kInput.value = msg.input;
          if (msg.error) {
            kOutput.innerHTML = '<div class="err mono">' + esc(msg.error) + '</div>';
            return;
          }
          const r = msg.data;
          kOutput.innerHTML =
            (r.canonical ? '<div class="kv"><span class="kv-label">Canonical</span><span class="mono">' + esc(r.canonical) + '</span><button class="btn-sec" data-copy="' + esc(r.canonical) + '">Copy</button></div>' : '') +
            '<div class="kv"><span class="kv-label">4-Byte</span><span class="mono" style="color:var(--accent);font-weight:700;">' + esc(r.selector) + '</span><button class="btn-sec" data-copy="' + esc(r.selector) + '">Copy</button></div>' +
            '<div class="kv"><span class="kv-label">Keccak-256</span><span class="mono">' + esc(r.hash) + '</span><button class="btn-sec" data-copy="' + esc(r.hash) + '">Copy</button></div>';
        }

        if (msg.type === "unitsResult") {
          if (msg.error) {
            uOutput.innerHTML = '<div class="err mono">' + esc(msg.error) + '</div>';
            return;
          }
          const u = msg.data;
          uOutput.innerHTML =
            '<div class="kv"><span class="kv-label">Wei</span><span class="mono">' + esc(u.wei) + '</span><button class="btn-sec" data-copy="' + esc(u.wei) + '">Copy</button></div>' +
            '<div class="kv"><span class="kv-label">Gwei</span><span class="mono">' + esc(u.gwei) + '</span><button class="btn-sec" data-copy="' + esc(u.gwei) + '">Copy</button></div>' +
            '<div class="kv"><span class="kv-label">ETH</span><span class="mono">' + esc(u.eth) + '</span><button class="btn-sec" data-copy="' + esc(u.eth) + '">Copy</button></div>' +
            '<div class="kv"><span class="kv-label">Hex Wei</span><span class="mono">' + esc(u.hexWei) + '</span><button class="btn-sec" data-copy="' + esc(u.hexWei) + '">Copy</button></div>';
        }

        if (msg.type === "hexResult") {
          if (msg.error) {
            hxOutput.innerHTML = '<span class="err">' + esc(msg.error) + '</span>';
            return;
          }
          hxOutput.innerHTML =
            '<div class="kv"><span class="kv-label">Result</span><span class="mono">' + esc(msg.value) + '</span><button class="btn-sec" data-copy="' + esc(msg.value) + '">Copy</button></div>';
        }

        if (msg.type === "checksumResult") {
          if (msg.input !== undefined) eip55Input.value = msg.input;
          if (msg.error) {
            eip55Output.innerHTML = '<div class="err mono">' + esc(msg.error) + '</div>';
            return;
          }
          const c = msg.data;
          const statusHtml = c.wasValid
            ? '<span class="ok">Valid EIP-55 checksum</span>'
            : '<span style="color:var(--accent);">Normalized to EIP-55 checksum</span>';
          eip55Output.innerHTML =
            '<div style="margin-bottom:4px;font-size:11px;">' + statusHtml + '</div>' +
            '<div class="kv"><span class="kv-label">EIP-55</span><span class="mono">' + esc(c.checksum) + '</span><button class="btn-sec" data-copy="' + esc(c.checksum) + '">Copy</button></div>';
        }

        if (msg.type === "gasResult") {
          const g = msg.data;
          gasOutput.innerHTML = g.chains.map((c) => {
            if (!c.ok) {
              return '<div class="gas-row"><div><strong>' + esc(c.name) + '</strong><div class="err mono">' + esc(c.error) + '</div></div></div>';
            }
            const gweiNum = Number(c.gasPriceGwei);
            const gweiShort = Number.isFinite(gweiNum) ? (gweiNum < 0.01 ? gweiNum.toFixed(6) : gweiNum.toFixed(3)) : c.gasPriceGwei;
            return '<div class="gas-row">' +
              '<div><strong>' + esc(c.name) + '</strong> <span class="mono" style="color:var(--muted);">#' + c.chainId + ' · ' + c.latencyMs + 'ms</span>' +
              '<div class="mono" style="font-size:10px;color:var(--muted);">21k: ' + esc(Number(c.cost21k).toFixed(6)) + ' ' + esc(c.symbol) + ' · 150k: ' + esc(Number(c.cost150k).toFixed(6)) + '</div></div>' +
              '<div class="mono" style="color:var(--accent);font-weight:700;">' + esc(gweiShort) + ' gwei</div>' +
            '</div>';
          }).join("");
        }

        if (msg.type === "quoteResult") {
          const q = msg.data;
          if (!q.ok) {
            arOutput.innerHTML = '<div class="err mono">' + esc(q.error) + '</div>';
            return;
          }
          const body = q.quote || {};
          const outAmt = body.amountOut || body.expectedOut || (body.best && body.best.amountOut) || JSON.stringify(body).slice(0, 180);
          const provider = body.provider || (body.best && body.best.provider) || q.mode;
          arOutput.innerHTML =
            '<div class="kv"><span class="kv-label">Mode</span><span class="pill">' + esc(provider) + '</span><span></span></div>' +
            '<div class="kv"><span class="kv-label">Est. Out</span><span class="mono ok">' + esc(outAmt) + '</span><button class="btn-sec" data-copy="' + esc(outAmt) + '">Copy</button></div>';
        }

        if (msg.type === "yieldsResult") {
          const y = msg.data;
          if (!y.ok) {
            lgOutput.innerHTML = '<div class="err mono">' + esc(y.error) + '</div>';
            return;
          }
          if (!y.opportunities || y.opportunities.length === 0) {
            lgOutput.innerHTML = '<div class="mono" style="color:var(--muted);">No active opportunities returned right now.</div>';
            return;
          }
          lgOutput.innerHTML = y.opportunities.slice(0, 5).map((item) => {
            const title = item.market || item.name || item.ptSymbol || item.id || "Pendle × Morpho";
            const apy = item.netApyPct ?? item.netApy ?? item.impliedApyPct ?? item.apy ?? "-";
            const chain = item.chain || "";
            return '<div class="gas-row"><div><strong>' + esc(title) + '</strong> <span class="pill">' + esc(chain) + '</span></div>' +
              '<div class="mono ok" style="font-weight:700;">' + esc(apy) + '%</div></div>';
          }).join("");
        }

        if (msg.type === "simulateResult") {
          const s = msg.data;
          if (!s || !s.ok) {
            simOutput.innerHTML = '<div class="err mono">' + esc((s && s.error) || "Simulation failed") + '</div>';
            return;
          }
          const statusHtml = s.success
            ? '<span class="ok" style="font-weight:700;">SUCCESS</span>'
            : '<span class="err" style="font-weight:700;">REVERTED</span>';
          const latency = s.latencyMs !== null && s.latencyMs !== undefined ? ' · ' + s.latencyMs + 'ms' : '';
          let rows =
            '<div class="kv"><span class="kv-label">Status</span><span>' + statusHtml + ' <span class="pill">' + esc(s.chain) + '</span><span class="mono" style="color:var(--muted);">' + esc(latency) + '</span></span><span></span></div>';
          if (s.gasEstimate !== null && s.gasEstimate !== undefined) {
            rows += '<div class="kv"><span class="kv-label">Gas Est.</span><span class="mono" style="color:var(--accent);font-weight:700;">' + esc(s.gasEstimate) + '</span><button class="btn-sec" data-copy="' + esc(s.gasEstimate) + '">Copy</button></div>';
          }
          if (s.revertReason) {
            rows += '<div class="kv"><span class="kv-label">Revert</span><span class="err mono">' + esc(s.revertReason) + '</span><button class="btn-sec" data-copy="' + esc(s.revertReason) + '">Copy</button></div>';
          }
          if (s.customErrorSelector) {
            rows += '<div class="kv"><span class="kv-label">Error 4B</span><span class="mono" style="color:var(--accent);">' + esc(s.customErrorSelector) + '</span><button class="btn-sec" data-copy="' + esc(s.customErrorSelector) + '">Copy</button></div>';
          }
          if (s.returnData) {
            rows += '<div class="kv"><span class="kv-label">Return</span><span class="mono">' + esc(s.returnData) + '</span><button class="btn-sec" data-copy="' + esc(s.returnData) + '">Copy</button></div>';
          }
          simOutput.innerHTML = rows;
        }

        if (msg.type === "proKeyLoaded") {
          watchKey.value = msg.apiKey || "";
          if (msg.apiKey) {
            watchStatus.innerHTML = '<span class="ok">Pro key loaded locally.</span> Click Refresh to view watches.';
          } else {
            watchStatus.innerHTML = '<span style="color:var(--muted);">No Pro key saved. Paste an mcpw_... key or unlock with USDC.</span>';
          }
        }

        if (msg.type === "watchActionResult") {
          const r = msg.data;
          if (!r || !r.ok) {
            watchStatus.innerHTML = '<span class="err">' + esc((r && r.error) || "Action failed") + '</span>';
          } else if (msg.action === "create") {
            watchStatus.innerHTML = '<span class="ok">Watch added (' + esc(r.watch && r.watch.name) + ').</span>';
            document.getElementById("watch-name").value = "";
            document.getElementById("watch-addr").value = "";
          } else if (msg.action === "delete") {
            watchStatus.innerHTML = '<span class="ok">Watch removed.</span>';
          }
        }

        if (msg.type === "watchesResult") {
          const w = msg.data;
          if (!w || !w.ok) {
            watchStatus.innerHTML = '<span class="err">' + esc((w && w.error) || "Failed to load watches") + '</span>';
            watchList.innerHTML = "";
            return;
          }
          if (w.cleared) {
            watchStatus.innerHTML = '<span style="color:var(--muted);">Pro key cleared.</span>';
            watchList.innerHTML = "";
            return;
          }
          const expText = w.expiresAt ? ' · expires ' + String(w.expiresAt).slice(0, 10) : '';
          watchStatus.innerHTML = '<span class="ok">Active (' + esc(w.watchCount) + '/' + esc(w.maxWatches || 15) + ' watches' + esc(expText) + ')</span>';
          if (!w.watches || w.watches.length === 0) {
            watchList.innerHTML = '<div class="mono" style="color:var(--muted);">No watches yet. Add a contract or wallet above.</div>';
            return;
          }
          watchList.innerHTML = w.watches.map((item) => {
            const bal = item.lastBalanceEth !== null && item.lastBalanceEth !== undefined ? item.lastBalanceEth + ' ETH' : 'pending';
            const proxy = item.lastProxyImpl ? item.lastProxyImpl.slice(0, 10) + '...' + item.lastProxyImpl.slice(-6) : 'none';
            const code = item.lastCodeHash ? item.lastCodeHash.slice(0, 10) : 'pending';
            const errLine = item.lastError ? '<div class="err mono" style="font-size:10px;">Err: ' + esc(item.lastError) + '</div>' : '';
            return '<div class="word-item">' +
              '<div class="word-meta"><span><strong>' + esc(item.name) + '</strong> <span class="pill">' + esc(item.chain) + '</span></span>' +
              '<button class="btn-sec" data-del-watch="' + esc(item.id) + '">Delete</button></div>' +
              '<div class="mono" style="font-size:10.5px;">' + esc(item.address) + '</div>' +
              '<div class="mono" style="font-size:10px;color:var(--muted);margin-top:2px;">Bal: ' + esc(bal) + ' · Proxy: ' + esc(proxy) + ' · Code: ' + esc(code) + '</div>' +
              errLine +
            '</div>';
          }).join("");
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
