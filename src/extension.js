"use strict";

const vscode = require("vscode");
const {
  keccak256,
  normalizeSignature,
  functionSelector,
  toChecksumAddress,
  isValidChecksumAddress,
  decodeCalldata,
  convertEthUnits,
  hexToDecimal,
  decimalToHex,
  sanitizeExternalUrl,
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
} = require("./core");
const { renderWebviewHtml } = require("./webview");

const PRO_KEY_STATE = "evmDevkit.proApiKey";
const PENDING_CHECKOUT_STATE = "evmDevkit.pendingProCheckout";

function isUnexpiredCheckout(intent) {
  if (!intent || typeof intent !== "object" || !intent.intentId || !intent.claimSecret) {
    return false;
  }
  const expMs = typeof intent.expiresAtUnix === "number"
    ? intent.expiresAtUnix * 1000
    : Date.parse(intent.expiresAt || "");
  return Number.isFinite(expMs) ? expMs > Date.now() + 5000 : true;
}

function publicCheckoutView(intent) {
  if (!isUnexpiredCheckout(intent)) return null;
  return {
    intentId: intent.intentId,
    chain: intent.chain,
    plan: intent.plan,
    receiver: intent.receiver,
    usdcContract: intent.usdcContract || "",
    exactAmountUsdc: intent.exactAmountUsdc,
    exactAmountMicros: intent.exactAmountMicros,
    payerAddress: intent.payerAddress || null,
    createdAt: intent.createdAt || "",
    expiresAt: intent.expiresAt || "",
    expiresAtUnix: intent.expiresAtUnix || null
  };
}

function computeKeccakPayload(rawInput, isHex) {
  const text = String(rawInput ?? "");
  if (isHex) {
    const hash = keccak256(text, { isHex: true });
    return { canonical: null, selector: hash.slice(0, 10), hash };
  }
  const trimmed = text.trim();
  const looksLikeSig = /^[a-zA-Z_$][\w$]*\s*\(/.test(trimmed) || /^(function|event|error)\s+/i.test(trimmed);
  if (looksLikeSig) {
    const canonical = normalizeSignature(trimmed);
    const hash = keccak256(canonical);
    return { canonical, selector: functionSelector(canonical), hash };
  }
  const hash = keccak256(text);
  return { canonical: null, selector: hash.slice(0, 10), hash };
}

class EvmDevkitViewProvider {
  constructor(context) {
    this.context = context;
    this.view = null;
    this.pendingMessages = [];
  }

  postToWebview(message) {
    if (this.view && this.view.webview) {
      this.view.webview.postMessage(message);
    } else {
      this.pendingMessages.push(message);
    }
  }

  resolveWebviewView(webviewView) {
    this.view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = renderWebviewHtml(webviewView.webview);

    while (this.pendingMessages.length > 0) {
      webviewView.webview.postMessage(this.pendingMessages.shift());
    }

    webviewView.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || typeof msg !== "object") return;
      await this.handleMessage(webviewView.webview, msg);
    });
  }

  async handleMessage(webview, msg) {
    if (msg.type === "decodeCalldata") {
      try {
        let externalSignatures = [];
        let openchainNote = "";
        const base = decodeCalldata(msg.calldata, { signature: msg.signature });
        if (msg.liveLookup) {
          const lookup = await lookupOpenchainSelector(base.selector);
          if (lookup.ok && lookup.signatures.length > 0) {
            externalSignatures = lookup.signatures.map((s) => s.name);
            openchainNote = `OpenChain 4byte returned ${lookup.signatures.length} match(es).`;
          } else if (!lookup.ok) {
            openchainNote = `OpenChain lookup unavailable: ${lookup.error}`;
          } else {
            openchainNote = "No matches found in OpenChain 4byte database.";
          }
        }
        const data = externalSignatures.length > 0
          ? decodeCalldata(msg.calldata, { signature: msg.signature, externalSignatures })
          : base;
        webview.postMessage({ type: "decodeResult", data, openchainNote });
      } catch (err) {
        webview.postMessage({ type: "decodeResult", error: String(err.message || err) });
      }
      return;
    }

    if (msg.type === "computeKeccak") {
      try {
        const data = computeKeccakPayload(msg.input, Boolean(msg.isHex));
        webview.postMessage({ type: "keccakResult", data });
      } catch (err) {
        webview.postMessage({ type: "keccakResult", error: String(err.message || err) });
      }
      return;
    }

    if (msg.type === "convertUnits") {
      try {
        const data = convertEthUnits(msg.amount, msg.unit);
        webview.postMessage({ type: "unitsResult", data });
      } catch (err) {
        webview.postMessage({ type: "unitsResult", error: String(err.message || err) });
      }
      return;
    }

    if (msg.type === "convertHex") {
      try {
        const value = msg.mode === "hexToDec"
          ? hexToDecimal(msg.value)
          : decimalToHex(msg.value, Number(msg.padBytes) || 0);
        webview.postMessage({ type: "hexResult", value });
      } catch (err) {
        webview.postMessage({ type: "hexResult", error: String(err.message || err) });
      }
      return;
    }

    if (msg.type === "checksumAddress") {
      try {
        const wasValid = isValidChecksumAddress(msg.address);
        const checksum = toChecksumAddress(msg.address);
        webview.postMessage({ type: "checksumResult", data: { checksum, wasValid } });
      } catch (err) {
        webview.postMessage({ type: "checksumResult", error: String(err.message || err) });
      }
      return;
    }

    if (msg.type === "fetchGas") {
      const data = await fetchMultiChainGas();
      webview.postMessage({ type: "gasResult", data });
      return;
    }

    if (msg.type === "fetchQuote") {
      const data = await fetchAgentRouteQuote({
        chain: msg.chain,
        destinationChain: msg.destinationChain,
        tokenIn: msg.tokenIn,
        tokenOut: msg.tokenOut,
        amountIn: msg.amountIn
      });
      webview.postMessage({ type: "quoteResult", data });
      return;
    }

    if (msg.type === "fetchYields") {
      const data = await fetchLoopGuardYields({ limit: 5 });
      webview.postMessage({ type: "yieldsResult", data });
      return;
    }

    if (msg.type === "simulateTx") {
      const data = await simulateEvmTx({
        chain: msg.chain,
        to: msg.to,
        data: msg.data,
        from: msg.from,
        value: msg.value
      });
      webview.postMessage({ type: "simulateResult", data });
      return;
    }

    if (msg.type === "initSimWatch") {
      const apiKey = String(this.context.globalState.get(PRO_KEY_STATE, "") || "");
      const rawPending = this.context.globalState.get(PENDING_CHECKOUT_STATE, null);
      const pendingCheckout = publicCheckoutView(rawPending);
      webview.postMessage({ type: "proKeyLoaded", apiKey, pendingCheckout });
      if (apiKey) {
        getProStatus({ apiKey })
          .then((status) => webview.postMessage({ type: "proStatusResult", ok: true, status }))
          .catch((err) => webview.postMessage({ type: "proStatusResult", ok: false, error: err.message }));
      }
      return;
    }

    if (msg.type === "saveProKey") {
      const apiKey = String(msg.apiKey || "").trim();
      await this.context.globalState.update(PRO_KEY_STATE, apiKey);
      webview.postMessage({ type: "proKeyLoaded", apiKey });
      if (apiKey) {
        try {
          const status = await getProStatus({ apiKey });
          webview.postMessage({ type: "proStatusResult", ok: true, status });
        } catch (err) {
          webview.postMessage({ type: "proStatusResult", ok: false, error: err.message });
        }
        const data = await listEvmWatches(apiKey);
        webview.postMessage({ type: "watchesResult", data });
      } else {
        webview.postMessage({ type: "proStatusResult", ok: true, status: null });
        webview.postMessage({ type: "watchesResult", data: { ok: true, watches: [], cleared: true } });
      }
      return;
    }

    if (msg.type === "clearProKey") {
      await this.context.globalState.update(PRO_KEY_STATE, "");
      webview.postMessage({ type: "proKeyLoaded", apiKey: "" });
      webview.postMessage({ type: "proStatusResult", ok: true, status: null });
      webview.postMessage({ type: "watchesResult", data: { ok: true, watches: [], cleared: true } });
      return;
    }

    if (msg.type === "proStatus") {
      const apiKey = String(msg.apiKey || this.context.globalState.get(PRO_KEY_STATE, "") || "").trim();
      if (!apiKey) {
        webview.postMessage({ type: "proStatusResult", ok: true, status: null });
        return;
      }
      try {
        const status = await getProStatus({ apiKey });
        webview.postMessage({ type: "proStatusResult", ok: true, status });
      } catch (err) {
        webview.postMessage({ type: "proStatusResult", ok: false, error: err.message });
      }
      return;
    }

    if (msg.type === "proCheckout") {
      try {
        const quote = await createProCheckout({
          chain: msg.chain,
          plan: msg.plan,
          payerAddress: msg.payerAddress
        });
        const record = {
          intentId: quote.intentId,
          claimSecret: quote.claimSecret,
          chain: quote.chain,
          plan: quote.plan,
          receiver: quote.receiver,
          usdcContract: quote.usdcContract || "",
          exactAmountUsdc: quote.exactAmountUsdc,
          exactAmountMicros: quote.exactAmountMicros,
          payerAddress: quote.payerAddress || null,
          createdAt: quote.createdAt || "",
          expiresAt: quote.expiresAt || "",
          expiresAtUnix: quote.expiresAtUnix || null
        };
        await this.context.globalState.update(PENDING_CHECKOUT_STATE, record);
        webview.postMessage({ type: "proCheckoutResult", ok: true, data: publicCheckoutView(record) });
      } catch (err) {
        webview.postMessage({ type: "proCheckoutResult", ok: false, error: err.message });
      }
      return;
    }

    if (msg.type === "proClearCheckout") {
      await this.context.globalState.update(PENDING_CHECKOUT_STATE, null);
      webview.postMessage({ type: "proCheckoutCleared" });
      return;
    }

    if (msg.type === "proActivate") {
      const rawPending = this.context.globalState.get(PENDING_CHECKOUT_STATE, null);
      const pending = isUnexpiredCheckout(rawPending) ? rawPending : null;
      const intentId = String((pending && pending.intentId) || msg.intentId || "").trim();
      const claimSecret = String((pending && pending.claimSecret) || msg.claimSecret || "").trim();
      try {
        const activated = await activateProCheckout({
          intentId,
          claimSecret,
          txHash: msg.txHash
        });
        const apiKey = String(activated.apiKey || "").trim();
        if (!apiKey) {
          throw new Error("Activation succeeded without an API key.");
        }
        await this.context.globalState.update(PRO_KEY_STATE, apiKey);
        await this.context.globalState.update(PENDING_CHECKOUT_STATE, null);
        let status = null;
        try {
          status = await getProStatus({ apiKey });
        } catch {
          status = null;
        }
        const watches = await listEvmWatches(apiKey);
        webview.postMessage({
          type: "proActivateResult",
          ok: true,
          activated: {
            apiKey,
            plan: activated.plan,
            chain: activated.chain,
            expiresAt: activated.expiresAt
          },
          status,
          watches
        });
      } catch (err) {
        webview.postMessage({ type: "proActivateResult", ok: false, error: err.message });
      }
      return;
    }

    if (msg.type === "listWatches") {
      const apiKey = String(msg.apiKey || this.context.globalState.get(PRO_KEY_STATE, "") || "").trim();
      const data = await listEvmWatches(apiKey);
      webview.postMessage({ type: "watchesResult", data });
      return;
    }

    if (msg.type === "createWatch") {
      const apiKey = String(msg.apiKey || this.context.globalState.get(PRO_KEY_STATE, "") || "").trim();
      const created = await createEvmWatch(apiKey, {
        name: msg.name,
        chain: msg.chain,
        address: msg.address,
        webhookUrl: msg.webhookUrl,
        minBalanceEth: msg.minBalanceEth,
        watchCode: msg.watchCode,
        watchProxy: msg.watchProxy
      });
      webview.postMessage({ type: "watchActionResult", action: "create", data: created });
      if (created.ok) {
        const list = await listEvmWatches(apiKey);
        webview.postMessage({ type: "watchesResult", data: list });
      }
      return;
    }

    if (msg.type === "deleteWatch") {
      const apiKey = String(msg.apiKey || this.context.globalState.get(PRO_KEY_STATE, "") || "").trim();
      const removed = await deleteEvmWatch(apiKey, msg.id);
      webview.postMessage({ type: "watchActionResult", action: "delete", data: removed });
      if (removed.ok) {
        const list = await listEvmWatches(apiKey);
        webview.postMessage({ type: "watchesResult", data: list });
      }
      return;
    }

    if (msg.type === "copyText") {
      await vscode.env.clipboard.writeText(String(msg.text || ""));
      vscode.window.showInformationMessage("Copied to clipboard.");
      return;
    }

    if (msg.type === "openExternal") {
      try {
        const safe = sanitizeExternalUrl(msg.url);
        await vscode.env.openExternal(vscode.Uri.parse(safe));
      } catch {
        // ignore unsafe or non-https URLs
      }
    }
  }
}

function getSelectedText() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) return "";
  return editor.document.getText(editor.selection).trim();
}

function activate(context) {
  const provider = new EvmDevkitViewProvider(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("evmDevkit.sidebarView", provider, {
      webviewOptions: { retainContextWhenHidden: true }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("evmDevkit.open", async () => {
      await vscode.commands.executeCommand("workbench.view.extension.evm-devkit");
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("evmDevkit.decodeSelection", async () => {
      let raw = getSelectedText();
      if (!raw) {
        raw = await vscode.window.showInputBox({
          prompt: "Paste EVM calldata hex (0x...)",
          placeHolder: "0xa9059cbb000000..."
        });
      }
      if (!raw) return;
      try {
        const decoded = decodeCalldata(raw);
        await vscode.commands.executeCommand("workbench.view.extension.evm-devkit");
        provider.postToWebview({ type: "activateTab", tab: "calldata" });
        provider.postToWebview({ type: "decodeResult", input: raw, data: decoded });
        const label = decoded.primarySignature || `Unknown selector ${decoded.selector}`;
        vscode.window.showInformationMessage(
          `EVM Calldata: ${label} (${decoded.wordCount} word${decoded.wordCount === 1 ? "" : "s"}, ${decoded.byteLength}B)`
        );
      } catch (err) {
        vscode.window.showErrorMessage(`Calldata decode failed: ${err.message}`);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("evmDevkit.keccakSelection", async () => {
      let raw = getSelectedText();
      if (!raw) {
        raw = await vscode.window.showInputBox({
          prompt: "Enter Solidity signature or UTF-8 string to hash with Keccak-256",
          placeHolder: "transfer(address,uint256)"
        });
      }
      if (!raw) return;
      try {
        const res = computeKeccakPayload(raw, false);
        await vscode.commands.executeCommand("workbench.view.extension.evm-devkit");
        provider.postToWebview({ type: "activateTab", tab: "keccak" });
        provider.postToWebview({ type: "keccakResult", input: raw, data: res });
        const choice = await vscode.window.showInformationMessage(
          `Keccak-256: ${res.selector} | ${res.hash}`,
          "Copy 4-Byte",
          "Copy Full Hash"
        );
        if (choice === "Copy 4-Byte") await vscode.env.clipboard.writeText(res.selector);
        else if (choice === "Copy Full Hash") await vscode.env.clipboard.writeText(res.hash);
      } catch (err) {
        vscode.window.showErrorMessage(`Keccak-256 failed: ${err.message}`);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("evmDevkit.checksumSelection", async () => {
      const editor = vscode.window.activeTextEditor;
      const hasSelection = Boolean(editor && !editor.selection.isEmpty);
      let raw = hasSelection ? editor.document.getText(editor.selection).trim() : "";
      if (!raw) {
        raw = await vscode.window.showInputBox({
          prompt: "Enter a 20-byte EVM address (0x...)",
          placeHolder: "0xd8da6bf26964af9d7eed9e03e53415d37aa96045"
        });
      }
      if (!raw) return;
      try {
        const wasValid = isValidChecksumAddress(raw);
        const checksum = toChecksumAddress(raw);
        await vscode.commands.executeCommand("workbench.view.extension.evm-devkit");
        provider.postToWebview({ type: "activateTab", tab: "units" });
        provider.postToWebview({ type: "checksumResult", input: raw, data: { checksum, wasValid } });
        const actions = hasSelection ? ["Replace Selection", "Copy Checksum"] : ["Copy Checksum"];
        const choice = await vscode.window.showInformationMessage(
          `EIP-55: ${checksum}${wasValid ? " (already valid)" : ""}`,
          ...actions
        );
        if (choice === "Replace Selection" && editor) {
          await editor.edit((builder) => builder.replace(editor.selection, checksum));
        } else if (choice === "Copy Checksum") {
          await vscode.env.clipboard.writeText(checksum);
        }
      } catch (err) {
        vscode.window.showErrorMessage(`EIP-55 checksum failed: ${err.message}`);
      }
    })
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
  computeKeccakPayload
};
