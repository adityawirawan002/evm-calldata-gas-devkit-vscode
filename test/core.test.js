"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  CLOUD_BASE_URL,
  SELECTOR_DICTIONARY,
  keccak256,
  normalizeSignature,
  functionSelector,
  eventTopic,
  toChecksumAddress,
  isValidChecksumAddress,
  lookupLocalSelector,
  decodeCalldata,
  decodeRevertReason,
  parseUnits,
  formatUnits,
  convertEthUnits,
  hexToDecimal,
  decimalToHex,
  lookupOpenchainSelector,
  fetchMultiChainGas,
  fetchAgentRouteQuote,
  fetchLoopGuardYields,
  simulateEvmTx,
  listEvmWatches,
  createEvmWatch,
  deleteEvmWatch,
  createProCheckout,
  activateProCheckout,
  getProStatus
} = require("../src/core");
const { renderWebviewHtml } = require("../src/webview");

test("Keccak-256 matches official Ethereum test vectors", () => {
  assert.equal(
    keccak256(""),
    "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470"
  );
  assert.equal(
    keccak256("abc"),
    "0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45"
  );
  assert.equal(
    keccak256("testing"),
    "0x5f16f4c7f149ac4f9510d9cf8cf384038ad348b3bcdc01915f95de12df9d1b02"
  );
  assert.equal(
    keccak256("The quick brown fox jumps over the lazy dog"),
    "0x4d741b6f1eb29cb2a9b9911c82f56fa8d73b04959d3d9d222895df6c0b28aa15"
  );
  assert.equal(
    keccak256("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
    "0x45d3b367a6904e6e8d502ee04999a7c27647f91fa845d456525fd352ae3d7371"
  );
  // Multi-block input (> 136 bytes rate): Seaport fulfillBasicOrder (172 bytes) -> 0xfb0f3ee1
  const seaport172 =
    "fulfillBasicOrder((address,uint256,uint256,address,address,address,uint256,uint256,uint8,uint256,uint256,bytes32,uint256,bytes32,bytes32,uint256,(uint256,address)[],bytes))";
  assert.ok(seaport172.length > 136);
  assert.equal(functionSelector(seaport172), "0xfb0f3ee1");
  // Raw hex input mode: "abc" === 0x616263
  assert.equal(keccak256("0x616263", { isHex: true }), keccak256("abc"));
});

test("functionSelector and eventTopic match canonical ERC-20 & Solidity signatures", () => {
  assert.equal(functionSelector("transfer(address,uint256)"), "0xa9059cbb");
  assert.equal(
    functionSelector("function transfer(address to, uint amount) external returns (bool)"),
    "0xa9059cbb"
  );
  assert.equal(functionSelector("approve(address,uint256)"), "0x095ea7b3");
  assert.equal(functionSelector("balanceOf(address)"), "0x70a08231");
  assert.equal(functionSelector("deposit()"), "0xd0e30db0");
  assert.equal(
    eventTopic("Transfer(address,address,uint256)"),
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"
  );
  assert.equal(
    eventTopic("event Approval(address indexed owner, address indexed spender, uint value)"),
    "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925"
  );
  assert.equal(
    normalizeSignature("function foo((address a, uint b) calldata x, int c) external"),
    "foo((address,uint256),int256)"
  );
});

test("EIP-55 checksum matches all official EIP-55 specification vectors", () => {
  const officialVectors = [
    "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed",
    "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359",
    "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB",
    "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb",
    "0x52908400098527886E0F7030069857D2E4169EE7",
    "0x8617E340B3D01FA5F11F306F4090FD50E238070D",
    "0xde709f2102306220921060314715629080e2fb77",
    "0x27b1fdb04752bbc536007a920d24acb045561c26"
  ];
  for (const expected of officialVectors) {
    assert.equal(toChecksumAddress(expected.toLowerCase()), expected);
    assert.equal(toChecksumAddress(expected.toUpperCase().replace("0X", "0x")), expected);
    assert.equal(isValidChecksumAddress(expected), true);
  }
  assert.equal(toChecksumAddress("0xd8da6bf26964af9d7eed9e03e53415d37aa96045"), "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");
  assert.equal(isValidChecksumAddress("0xd8da6bf26964af9d7eed9e03e53415d37aa96045"), false);
  assert.throws(() => toChecksumAddress("0x1234"), /Invalid EVM address/);
});

test("Built-in selector dictionary has 40+ entries and exact known selectors", () => {
  assert.ok(SELECTOR_DICTIONARY.length >= 45, `Expected >=45 selectors, got ${SELECTOR_DICTIONARY.length}`);
  assert.equal(lookupLocalSelector("0xa9059cbb")[0].signature, "transfer(address,uint256)");
  assert.equal(lookupLocalSelector("0x095ea7b3")[0].signature, "approve(address,uint256)");
  assert.equal(lookupLocalSelector("0x87517c45")[0].protocol, "Permit2");
  assert.equal(lookupLocalSelector("0x414bf389")[0].protocol, "Uniswap V3");
  assert.equal(lookupLocalSelector("0x6a761202")[0].protocol, "Safe");
});

test("decodeCalldata decodes ERC-20 transfer, dynamic strings, signed ints, and unknown heuristics", () => {
  const transferData =
    "0xa9059cbb" +
    "000000000000000000000000d8da6bf26964af9d7eed9e03e53415d37aa96045" +
    "0000000000000000000000000000000000000000000000000de0b6b3a7640000";
  const decoded = decodeCalldata(transferData);
  assert.equal(decoded.selector, "0xa9059cbb");
  assert.equal(decoded.primarySignature, "transfer(address,uint256)");
  assert.equal(decoded.wordCount, 2);
  assert.equal(decoded.params[0].value, "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");
  assert.equal(decoded.params[1].value, "1000000000000000000");

  // Dynamic string + negative int256 custom signature
  const customSig = "setMessage(string,int256)";
  const sel = functionSelector(customSig);
  const offsetWord = "0000000000000000000000000000000000000000000000000000000000000040";
  const negOneWord = "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
  const lenWord = "0000000000000000000000000000000000000000000000000000000000000005";
  const helloWord = "68656c6c6f000000000000000000000000000000000000000000000000000000";
  const dyn = decodeCalldata(sel + offsetWord + negOneWord + lenWord + helloWord, { signature: customSig });
  assert.equal(dyn.params[0].value, "\"hello\"");
  assert.equal(dyn.params[1].value, "-1");

  // Unknown selector falls back to 32-byte word heuristics
  const unknown = decodeCalldata(
    "0xdeadbeef" +
    "000000000000000000000000d8da6bf26964af9d7eed9e03e53415d37aa96045" +
    "5553444300000000000000000000000000000000000000000000000000000000"
  );
  assert.equal(unknown.primarySignature, null);
  assert.equal(unknown.words[0].guess, "address");
  assert.equal(unknown.words[0].display, "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");
  assert.equal(unknown.words[1].guess, "bytes32/ascii");
  assert.equal(unknown.words[1].display, "\"USDC\"");
});

test("Exact BigInt unit conversion and Hex <-> Decimal conversions are lossless", () => {
  assert.equal(parseUnits("1.234567890123456789", 18), 1234567890123456789n);
  assert.equal(formatUnits(1234567890123456789n, 18), "1.234567890123456789");
  assert.equal(parseUnits("100.5", 6), 100500000n);
  assert.equal(formatUnits(100500000n, 6), "100.5");

  const conv = convertEthUnits("1.5", "eth");
  assert.equal(conv.wei, "1500000000000000000");
  assert.equal(conv.gwei, "1500000000");
  assert.equal(conv.eth, "1.5");
  assert.equal(conv.hexWei, "0x14d1120d7b160000");

  const maxUint256 = (1n << 256n) - 1n;
  const maxHex = `0x${"f".repeat(64)}`;
  assert.equal(hexToDecimal(maxHex), maxUint256.toString());
  assert.equal(decimalToHex(maxUint256.toString()), maxHex);
  assert.equal(decimalToHex("255", 32), `0x${"0".repeat(62)}ff`);

  assert.throws(() => parseUnits("1.1234567", 6), /Too many fractional digits/);
  assert.throws(() => hexToDecimal("0xzz"), /Invalid hexadecimal/);
});

test("Mocked API clients handle OpenChain, Gas RPCs, AgentRoute, and LoopGuard fallback", async () => {
  const mockFetch = async (url) => {
    if (url.includes("openchain.xyz")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          result: { function: { "0xa9059cbb": [{ name: "transfer(address,uint256)", filtered: false, hasVerifiedContract: true }] } }
        })
      };
    }
    if (url.includes("route.monis.dpdns.org/api/quote")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true, provider: "AgentRoute", amountOut: "312.45" })
      };
    }
    if (url.includes("/api/opportunities")) {
      return { ok: false, status: 404, text: async () => JSON.stringify({ ok: false, error: "not_found" }) };
    }
    if (url.includes("/api/yields")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true, yields: [{ market: "PT-sUSDe", chain: "ethereum", netApyPct: 18.4 }] })
      };
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ jsonrpc: "2.0", id: 1, result: "0x3b9aca00" }) // 1 gwei
    };
  };

  const oc = await lookupOpenchainSelector("0xa9059cbb", { fetchImpl: mockFetch });
  assert.equal(oc.ok, true);
  assert.equal(oc.signatures[0].name, "transfer(address,uint256)");

  const gas = await fetchMultiChainGas({ fetchImpl: mockFetch });
  assert.equal(gas.ok, true);
  assert.equal(gas.okCount, 5);
  assert.equal(gas.chains[0].gasPriceGwei, "1");

  const quote = await fetchAgentRouteQuote({ chain: "base", tokenIn: "ETH", tokenOut: "USDC", amountIn: "0.1", fetchImpl: mockFetch });
  assert.equal(quote.ok, true);
  assert.equal(quote.quote.amountOut, "312.45");

  const yields = await fetchLoopGuardYields({ fetchImpl: mockFetch });
  assert.equal(yields.ok, true);
  assert.equal(yields.opportunities[0].market, "PT-sUSDe");
});

test("Webview HTML uses strict nonce CSP and includes all 4 tabs and ecosystem links", () => {
  const html = renderWebviewHtml({ cspSource: "vscode-webview://test" });
  const html2 = renderWebviewHtml({ cspSource: "vscode-webview://test" });
  assert.match(html, /Content-Security-Policy/);
  const m1 = /script-src 'nonce-([A-Za-z0-9+/=]+)'/.exec(html);
  const m2 = /script-src 'nonce-([A-Za-z0-9+/=]+)'/.exec(html2);
  assert.ok(m1 && m2 && m1[1] !== m2[1], "Each render must emit a fresh nonce");
  assert.ok(html.includes(`style-src 'nonce-${m1[1]}'`));
  assert.ok(html.includes(`<style nonce="${m1[1]}">`));
  assert.ok(html.includes(`<script nonce="${m1[1]}">`));
  assert.match(html, /data-tab="calldata"/);
  assert.match(html, /data-tab="keccak"/);
  assert.match(html, /data-tab="units"/);
  assert.match(html, /data-tab="gas"/);
  assert.match(html, /data-tab="simwatch"/);
  assert.match(html, /Sim &amp; Watch/);
  assert.match(html, /class="pro-pill">Pro<\/span>/);
  assert.match(html, /Arbitrum USDC/);
  assert.match(html, /1\. Generate Exact USDC Amount/);
  assert.match(html, /2\. Verify &amp; Auto-Activate Key/);
  assert.match(html, /https:\/\/route\.monis\.dpdns\.org/);
  assert.match(html, /https:\/\/adityawirawan002\.github\.io\/cross-chain-swap-widget\//);
  assert.match(html, /npx @moni73\/swap-widget/);
  assert.match(html, /io\.github\.adityawirawan002\/agentroute/);
  assert.match(html, /npx @moni73\/sharp-poly-cli/);
  assert.match(html, /npx @moni73\/sharp-poly-cli@1\.4\.0/);
  assert.match(html, /npx @moni73\/defi-agent-tools@1\.3\.1/);
  assert.match(html, /npx @moni73\/swap-widget@1\.1\.0/);
  assert.match(html, /https:\/\/sharp\.monis\.dpdns\.org\/perps/);
  assert.match(html, /https:\/\/sharp\.monis\.dpdns\.org\/copy-whales/);
  assert.match(html, /https:\/\/swap\.monis\.dpdns\.org/);
  assert.match(html, /https:\/\/huggingface\.co\/Moni73/);
  assert.match(html, /https:\/\/yield\.monis\.dpdns\.org/);
  assert.match(html, /https:\/\/monitor\.monis\.dpdns\.org\/#pro/);
  const webviewSrc = fs.readFileSync(path.join(__dirname, "..", "src", "webview.js"), "utf8");
  assert.equal(/\binnerHTML\b/.test(webviewSrc), false, "Must not use innerHTML");
  assert.equal(/\bouterHTML\b/.test(webviewSrc), false, "Must not use outerHTML");
  assert.equal(/\beval\s*\(/.test(webviewSrc), false, "Must not use eval()");
  const htmlNoScript = html.replace(/<script[\s\S]*?<\/script>/g, "");
  assert.equal(/\son[a-z]+\s*=/i.test(htmlNoScript), false, "Must not use inline on*= handlers");
  assert.equal(/\sstyle\s*=/i.test(htmlNoScript), false, "Must not use inline style= attributes");
  const scriptMatch = html.match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new Function(scriptMatch[1]), "Inline webview script must parse cleanly");
});

test("In-IDE 2-step Pro checkout helpers (Base/Arbitrum/Solana) & GET /api/pro/status", async () => {
  await assert.rejects(() => createProCheckout({ chain: "polygon", plan: "30d" }), /base.*arbitrum.*solana/i);
  await assert.rejects(() => createProCheckout({ chain: "arbitrum", plan: "14d" }), /7d.*30d.*90d/i);
  await assert.rejects(() => createProCheckout({ chain: "base", plan: "7d", payerAddress: "not-evm" }), /EVM address/i);
  await assert.rejects(() => activateProCheckout({ intentId: "", claimSecret: "", txHash: "0x123" }), /Step 1/i);
  await assert.rejects(() => getProStatus({ apiKey: "" }), /Pro API key/i);

  const calls = [];
  const mockFetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (String(url).endsWith("/api/pro/checkout")) {
      return {
        ok: true,
        status: 201,
        text: async () => JSON.stringify({
          ok: true,
          intentId: "chk_evm_arb",
          claimSecret: "sec_evm_arb",
          chain: "arbitrum",
          plan: "7d",
          receiver: "0x1111111111111111111111111111111111111111",
          usdcContract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
          exactAmountMicros: "2004123",
          exactAmountUsdc: "2.004123",
          expiresAt: "2026-12-15T12:30:00.000Z"
        })
      };
    }
    if (String(url).endsWith("/api/pro/activate")) {
      return {
        ok: true,
        status: 201,
        text: async () => JSON.stringify({
          ok: true,
          apiKey: "mcpw_evmarbkey1234567",
          plan: "7d",
          chain: "arbitrum",
          txHash: "0x" + "e".repeat(64),
          expiresAt: "2026-12-22T12:00:00.000Z"
        })
      };
    }
    if (String(url).endsWith("/api/pro/status")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          active: true,
          plan: "7d",
          chain: "arbitrum",
          daysRemaining: 6.8,
          usage: { evmWatches: 1 },
          limits: { maxEvmWatches: 15 }
        })
      };
    }
    return { ok: false, status: 404, text: async () => "{}" };
  };

  const quote = await createProCheckout({ chain: "arbitrum", plan: "7d", fetchImpl: mockFetch });
  assert.equal(quote.chain, "arbitrum");
  assert.equal(quote.exactAmountUsdc, "2.004123");

  const act = await activateProCheckout({
    intentId: quote.intentId,
    claimSecret: quote.claimSecret,
    txHash: "0x" + "e".repeat(64),
    fetchImpl: mockFetch
  });
  assert.equal(act.apiKey, "mcpw_evmarbkey1234567");

  const status = await getProStatus({ apiKey: act.apiKey, fetchImpl: mockFetch });
  assert.equal(status.active, true);
  assert.equal(status.daysRemaining, 6.8);
  assert.equal(calls[2].headers.Authorization, "Bearer mcpw_evmarbkey1234567");
});

test("decodeRevertReason decodes Error(string), Panic(uint256), and custom 4-byte selectors", () => {
  const msgHex = Buffer.from("Insufficient allowance", "utf8").toString("hex").padEnd(64, "0");
  const errHex =
    "0x08c379a0" +
    "0000000000000000000000000000000000000000000000000000000000000020" +
    "0000000000000000000000000000000000000000000000000000000000000016" +
    msgHex;
  const errDec = decodeRevertReason(errHex);
  assert.equal(errDec.kind, "Error");
  assert.equal(errDec.revertReason, "Insufficient allowance");
  assert.equal(errDec.customErrorSelector, null);

  const panic11 = decodeRevertReason("0x4e487b710000000000000000000000000000000000000000000000000000000000000011");
  assert.equal(panic11.kind, "Panic");
  assert.match(panic11.revertReason, /Panic\(0x11\).*overflow/i);

  const panic12 = decodeRevertReason("0x4e487b710000000000000000000000000000000000000000000000000000000000000012");
  assert.match(panic12.revertReason, /Division or modulo by zero/i);

  const custom = decodeRevertReason("0x30cd74710000000000000000000000001111111111111111111111111111111111111111");
  assert.equal(custom.kind, "CustomError");
  assert.equal(custom.customErrorSelector, "0x30cd7471");
});

test("Cloud simulator & Pro EVM watches client (simulateEvmTx, list/create/deleteEvmWatch)", async () => {
  assert.equal(CLOUD_BASE_URL, "https://monitor.monis.dpdns.org");
  const key = "mcpw_test_extension_key_123456";
  const target = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

  // Rejects invalid key locally before network
  const badKey = await listEvmWatches("not-a-key");
  assert.equal(badKey.ok, false);

  const calls = [];
  const mockFetch = async (url, init = {}) => {
    calls.push({ url, method: init.method, auth: init.headers && init.headers.Authorization, body: init.body });
    if (url.endsWith("/api/evm/simulate")) {
      const parsed = JSON.parse(init.body);
      if (parsed.data === "0x18160ddd") {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            ok: true,
            chain: parsed.chain,
            success: true,
            returnData: "0x01",
            revertReason: null,
            customErrorSelector: null,
            gasEstimate: 24500,
            latencyMs: 42
          })
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          chain: parsed.chain,
          success: false,
          returnData: "0x4e487b710000000000000000000000000000000000000000000000000000000000000032",
          revertReason: null,
          customErrorSelector: null,
          gasEstimate: null,
          latencyMs: 55
        })
      };
    }
    if (url.endsWith("/api/evm/watches") && init.method === "GET") {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          plan: "30d",
          expiresAt: "2027-01-14T00:00:00.000Z",
          maxWatches: 15,
          watchCount: 1,
          watches: [{ id: "evmw_1", name: "USDC Proxy", chain: "base", address: target.toLowerCase() }]
        })
      };
    }
    if (url.endsWith("/api/evm/watches") && init.method === "POST") {
      return {
        ok: true,
        status: 201,
        text: async () => JSON.stringify({
          ok: true,
          watch: { id: "evmw_2", name: "Vault", chain: "ethereum", address: target.toLowerCase() }
        })
      };
    }
    if (url.endsWith("/api/evm/watches/evmw_2") && init.method === "DELETE") {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true, deleted: "evmw_2" })
      };
    }
    return { ok: false, status: 404, text: async () => JSON.stringify({ ok: false, error: { message: "not_found" } }) };
  };

  const simOk = await simulateEvmTx({ chain: "base", to: target, data: "0x18160ddd" }, { fetchImpl: mockFetch });
  assert.equal(simOk.ok, true);
  assert.equal(simOk.success, true);
  assert.equal(simOk.gasEstimate, 24500);

  // Local fallback revert decoding when server returns raw revertData without revertReason
  const simRev = await simulateEvmTx({ chain: "base", to: target, data: "0xdeadbeef" }, { fetchImpl: mockFetch });
  assert.equal(simRev.ok, true);
  assert.equal(simRev.success, false);
  assert.match(simRev.revertReason, /Panic\(0x32\).*Array index out of bounds/i);

  const list = await listEvmWatches(key, { fetchImpl: mockFetch });
  assert.equal(list.ok, true);
  assert.equal(list.watchCount, 1);
  assert.equal(list.watches[0].id, "evmw_1");

  const created = await createEvmWatch(
    key,
    { name: "Vault", chain: "ethereum", address: target, minBalanceEth: "0.5" },
    { fetchImpl: mockFetch }
  );
  assert.equal(created.ok, true);
  assert.equal(created.watch.id, "evmw_2");

  const deleted = await deleteEvmWatch(key, "evmw_2", { fetchImpl: mockFetch });
  assert.equal(deleted.ok, true);
  assert.equal(deleted.deleted, "evmw_2");
  assert.equal(calls.find((c) => c.method === "GET").auth, `Bearer ${key}`);
});

test("Live smoke test: OpenChain 4byte lookup & multi-chain EVM RPC gas prices", async () => {
  const oc = await lookupOpenchainSelector("0xa9059cbb", { timeoutMs: 8000 });
  assert.equal(oc.ok, true, `OpenChain lookup failed: ${oc.error}`);
  assert.ok(oc.signatures.some((s) => s.name === "transfer(address,uint256)"));

  const gas = await fetchMultiChainGas({ timeoutMs: 8000 });
  assert.equal(gas.ok, true, "Expected at least one public EVM RPC to return gas price");
  assert.ok(gas.okCount >= 3, `Expected >=3 live RPC chains, got ${gas.okCount}`);
});

test("Strict https://-only external URL validation & EVM conversion deep-link builders", () => {
  const {
    LINKS,
    COMPANION_PACKAGES,
    isSafeExternalUrl,
    sanitizeExternalUrl,
    validateExternalUrl,
    buildAgentRouteBridgeUrl,
    buildConversionLinks
  } = require("../src/core");

  // Valid https URLs pass
  assert.equal(isSafeExternalUrl("https://route.monis.dpdns.org/bridge/base-to-polygon"), true);
  assert.equal(
    sanitizeExternalUrl("https://route.monis.dpdns.org/?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100"),
    "https://route.monis.dpdns.org/?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100"
  );
  assert.equal(validateExternalUrl("https://sharp.monis.dpdns.org/"), "https://sharp.monis.dpdns.org/");

  // Unsafe schemes & malformed URLs strictly rejected
  const badUrls = [
    "javascript:alert(1)",
    "JAVASCRIPT:alert(document.cookie)",
    "http://route.monis.dpdns.org/",
    "http://localhost:3000",
    "data:text/html,<script>alert(1)</script>",
    "file:///etc/passwd",
    "vbscript:msgbox(1)",
    "not-a-url",
    "",
    "   ",
    null,
    undefined,
    "https://route.monis.dpdns.org/\nfoo"
  ];
  for (const bad of badUrls) {
    assert.equal(isSafeExternalUrl(bad), false, `Expected reject for ${String(bad)}`);
    assert.throws(() => sanitizeExternalUrl(bad), /Only valid https:\/\/ URLs are permitted/i);
    assert.throws(() => validateExternalUrl(bad), /Only valid https:\/\/ URLs are permitted/i);
  }

  // Deep-link builders
  assert.equal(
    buildAgentRouteBridgeUrl(),
    "https://route.monis.dpdns.org/?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100"
  );
  assert.equal(
    buildAgentRouteBridgeUrl({ fromChain: "arbitrum", toChain: "base", tokenIn: "ETH", amount: 0.5 }),
    "https://route.monis.dpdns.org/?mode=bridge&fromChain=arbitrum&toChain=base&tokenIn=ETH&amount=0.5"
  );

  const links = buildConversionLinks();
  assert.ok(links.length >= 7);
  for (const item of links) {
    assert.equal(isSafeExternalUrl(item.url), true, `Unsafe conversion link: ${item.url}`);
  }
  assert.ok(links.some((l) => l.url === "https://route.monis.dpdns.org/bridge/base-to-polygon"));
  assert.ok(links.some((l) => l.url === "https://sharp.monis.dpdns.org/"));
  assert.ok(links.some((l) => l.url === "https://funding.monis.dpdns.org/"));
  assert.ok(links.some((l) => l.url === "https://yield.monis.dpdns.org/"));
  assert.ok(links.some((l) => l.url === "https://tools.monis.dpdns.org/evm-decoder"));
  assert.ok(links.some((l) => l.url === "https://tools.monis.dpdns.org/"));

  // Synced companion package versions
  assert.equal(COMPANION_PACKAGES.defiAgentToolsNpm, "@moni73/defi-agent-tools@1.3.1");
  assert.equal(COMPANION_PACKAGES.swapWidgetNpm, "@moni73/swap-widget@1.1.0");
  assert.equal(COMPANION_PACKAGES.defiAgentToolsPy, "defi-agent-tools-py@0.4.1");

  // Webview renders conversion links, client-side https guard, synced versions, and zero unsafe DOM
  const html = renderWebviewHtml({ cspSource: "vscode-webview://unit-test" });
  assert.ok(html.includes(LINKS.agentRouteBasePolygon));
  assert.ok(html.includes(LINKS.fundingRadar));
  assert.ok(html.includes(LINKS.evmDecoderOnline));
  assert.ok(html.includes("@moni73/defi-agent-tools@1.3.1"));
  assert.ok(html.includes("@moni73/swap-widget@1.1.0"));
  assert.ok(html.includes("defi-agent-tools-py==0.4.1"));
  assert.ok(html.includes("function isSafeExternalUrl("));
  assert.ok(html.includes("function openSafeExternal("));
  assert.equal(/\.innerHTML\s*=|onclick\s*=|\sstyle\s*=/i.test(html), false);
});
