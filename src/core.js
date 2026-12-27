"use strict";

const http = require("node:http");
const https = require("node:https");

const CLOUD_BASE_URL = "https://monitor.monis.dpdns.org";

const LINKS = Object.freeze({
  agentRoute: "https://route.monis.dpdns.org",
  agentRouteBridge: "https://route.monis.dpdns.org/?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100",
  agentRouteBasePolygon: "https://route.monis.dpdns.org/bridge/base-to-polygon",
  swapWidgetDemo: "https://adityawirawan002.github.io/cross-chain-swap-widget/",
  fundingRadar: "https://funding.monis.dpdns.org/",
  loopGuard: "https://yield.monis.dpdns.org/",
  sharp: "https://sharp.monis.dpdns.org/",
  sharpPerps: "https://sharp.monis.dpdns.org/perps",
  sharpCopyWhales: "https://sharp.monis.dpdns.org/copy-whales",
  evmDecoderOnline: "https://tools.monis.dpdns.org/evm-decoder",
  moniTools: "https://tools.monis.dpdns.org/",
  moniSwap: "https://swap.monis.dpdns.org",
  defiAgentTools: "https://adityawirawan002.github.io/defi-agent-tools/",
  huggingface: "https://huggingface.co/Moni73",
  openchain: "https://openchain.xyz/signatures",
  cloudMonitor: CLOUD_BASE_URL,
  cloudPro: `${CLOUD_BASE_URL}/#pro`,
  repo: "https://github.com/adityawirawan002/evm-calldata-gas-devkit-vscode"
});

const COMPANION_PACKAGES = Object.freeze({
  defiAgentToolsNpm: "@moni73/defi-agent-tools@1.3.1",
  swapWidgetNpm: "@moni73/swap-widget@1.1.0",
  defiAgentToolsPy: "defi-agent-tools-py@0.4.1",
  sharpPolyCliNpm: "@moni73/sharp-poly-cli@1.4.0"
});

const API_DEFAULTS = Object.freeze({
  openchainUrl: "https://api.openchain.xyz/signature-database/v1/lookup",
  agentRouteBaseUrl: "https://route.monis.dpdns.org",
  loopGuardBaseUrl: "https://yield.monis.dpdns.org",
  cloudBaseUrl: CLOUD_BASE_URL,
  timeoutMs: 8000
});

const GAS_CHAINS = Object.freeze([
  {
    id: "ethereum",
    name: "Ethereum",
    chainId: 1,
    symbol: "ETH",
    rpcs: ["https://ethereum-rpc.publicnode.com", "https://eth.llamarpc.com"]
  },
  {
    id: "base",
    name: "Base",
    chainId: 8453,
    symbol: "ETH",
    rpcs: ["https://base-rpc.publicnode.com", "https://mainnet.base.org"]
  },
  {
    id: "arbitrum",
    name: "Arbitrum",
    chainId: 42161,
    symbol: "ETH",
    rpcs: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com"]
  },
  {
    id: "optimism",
    name: "Optimism",
    chainId: 10,
    symbol: "ETH",
    rpcs: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"]
  },
  {
    id: "polygon",
    name: "Polygon",
    chainId: 137,
    symbol: "POL",
    rpcs: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"]
  }
]);

/* ========================================================================== *
 * 1. Pure-JS Ethereum Keccak-256 (0x01 padding) & EIP-55 Checksum            *
 * ========================================================================== */

const MASK64 = 0xffffffffffffffffn;

const KECCAK_RC = Object.freeze([
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n
]);

const KECCAK_RHO = Object.freeze([
  0, 1, 62, 28, 27,
  36, 44, 6, 55, 20,
  3, 10, 43, 25, 39,
  41, 45, 15, 21, 8,
  18, 2, 61, 56, 14
]);

function rotl64(val, shift) {
  const s = BigInt(shift);
  if (s === 0n) return val & MASK64;
  return ((val << s) | (val >> (64n - s))) & MASK64;
}

function keccakF1600(state) {
  const C = new Array(5);
  const D = new Array(5);
  const B = new Array(25);

  for (let round = 0; round < 24; round++) {
    for (let x = 0; x < 5; x++) {
      C[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
    }
    for (let x = 0; x < 5; x++) {
      D[x] = C[(x + 4) % 5] ^ rotl64(C[(x + 1) % 5], 1);
      for (let y = 0; y < 5; y++) {
        state[x + 5 * y] = (state[x + 5 * y] ^ D[x]) & MASK64;
      }
    }
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) {
        const idx = x + 5 * y;
        const newX = y;
        const newY = (2 * x + 3 * y) % 5;
        B[newX + 5 * newY] = rotl64(state[idx], KECCAK_RHO[idx]);
      }
    }
    for (let y = 0; y < 5; y++) {
      const row = 5 * y;
      for (let x = 0; x < 5; x++) {
        const a = B[row + x];
        const b = B[row + ((x + 1) % 5)];
        const c = B[row + ((x + 2) % 5)];
        state[row + x] = (a ^ ((~b & MASK64) & c)) & MASK64;
      }
    }
    state[0] = (state[0] ^ KECCAK_RC[round]) & MASK64;
  }
}

function hexToBytes(hexStr) {
  const clean = String(hexStr || "").trim().replace(/^0x/i, "").replace(/\s+/g, "");
  if (clean.length === 0) return new Uint8Array(0);
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    throw new Error("Invalid hex byte string (must be even-length hexadecimal).");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes) {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function keccak256Bytes(input) {
  let data;
  if (typeof input === "string") {
    data = Uint8Array.from(Buffer.from(input, "utf8"));
  } else if (input instanceof Uint8Array) {
    data = input;
  } else {
    data = Uint8Array.from(input || []);
  }

  const rate = 136; // 1088 bits for Keccak-256
  const state = new Array(25).fill(0n);

  const rem = data.length % rate;
  const padLen = rate - rem;
  const padded = new Uint8Array(data.length + padLen);
  padded.set(data, 0);
  padded[data.length] ^= 0x01;
  padded[padded.length - 1] ^= 0x80;

  for (let offset = 0; offset < padded.length; offset += rate) {
    for (let lane = 0; lane < 17; lane++) {
      const base = offset + lane * 8;
      let word = 0n;
      for (let b = 0; b < 8; b++) {
        word |= BigInt(padded[base + b]) << BigInt(8 * b);
      }
      state[lane] ^= word;
    }
    keccakF1600(state);
  }

  const out = new Uint8Array(32);
  for (let lane = 0; lane < 4; lane++) {
    const word = state[lane];
    for (let b = 0; b < 8; b++) {
      out[lane * 8 + b] = Number((word >> BigInt(8 * b)) & 0xffn);
    }
  }
  return out;
}

function keccak256Hex(input, options = {}) {
  if (options && options.isHex && typeof input === "string") {
    return bytesToHex(keccak256Bytes(hexToBytes(input)));
  }
  return bytesToHex(keccak256Bytes(input));
}

function keccak256(input, options = {}) {
  return `0x${keccak256Hex(input, options)}`;
}

function splitTopLevelParams(inside) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < inside.length; i++) {
    const ch = inside[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      if (cur.trim()) parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function canonicalizeParamType(param) {
  const trimmed = String(param || "").trim();
  if (trimmed.startsWith("(")) {
    let depth = 0;
    let closeIdx = -1;
    for (let i = 0; i < trimmed.length; i++) {
      if (trimmed[i] === "(") depth++;
      else if (trimmed[i] === ")") {
        depth--;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx > 0) {
      const inner = trimmed.slice(1, closeIdx);
      const suffixMatch = trimmed.slice(closeIdx + 1).trim().match(/^(\[\d*\])*/);
      const suffix = suffixMatch ? suffixMatch[0] : "";
      const innerTypes = splitTopLevelParams(inner).map(canonicalizeParamType).join(",");
      return `(${innerTypes})${suffix}`;
    }
  }
  const cleaned = trimmed
    .replace(/\b(memory|calldata|storage|indexed|payable)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  let baseType = cleaned.split(" ")[0] || "";
  baseType = baseType.replace(/^uint(\[|$)/, "uint256$1");
  baseType = baseType.replace(/^int(\[|$)/, "int256$1");
  return baseType;
}

function normalizeSignature(sig) {
  let cleaned = String(sig || "").trim();
  cleaned = cleaned.replace(/^(function|event|error)\s+/i, "");
  cleaned = cleaned.replace(/\s+returns\s*\([^)]*\)\s*$/i, "");
  cleaned = cleaned.replace(/\s+(external|public|view|pure|payable)\b/gi, "");
  cleaned = cleaned.replace(/;$/, "").trim();

  const openIdx = cleaned.indexOf("(");
  const closeIdx = cleaned.lastIndexOf(")");
  if (openIdx <= 0 || closeIdx <= openIdx) {
    return cleaned.replace(/\s+/g, "");
  }
  const name = cleaned.slice(0, openIdx).trim();
  const inside = cleaned.slice(openIdx + 1, closeIdx).trim();
  if (!inside) return `${name}()`;
  const canonicalArgs = splitTopLevelParams(inside).map(canonicalizeParamType);
  return `${name}(${canonicalArgs.join(",")})`;
}

function functionSelector(signature) {
  const canonical = normalizeSignature(signature);
  if (!canonical) throw new Error("Function signature is required.");
  return `0x${keccak256Hex(canonical).slice(0, 8)}`;
}

function eventTopic(signature) {
  const canonical = normalizeSignature(signature);
  if (!canonical) throw new Error("Event signature is required.");
  return `0x${keccak256Hex(canonical)}`;
}

function toChecksumAddress(address) {
  const raw = String(address || "").trim().replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]{40}$/.test(raw)) {
    throw new Error("Invalid EVM address: expected 40 hexadecimal characters (20 bytes).");
  }
  const lower = raw.toLowerCase();
  const hash = keccak256Hex(lower);
  let out = "0x";
  for (let i = 0; i < 40; i++) {
    const ch = lower[i];
    if (ch >= "a" && ch <= "f" && parseInt(hash[i], 16) >= 8) {
      out += ch.toUpperCase();
    } else {
      out += ch;
    }
  }
  return out;
}

function isValidChecksumAddress(address) {
  const trimmed = String(address || "").trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) return false;
  try {
    return toChecksumAddress(trimmed) === trimmed;
  } catch {
    return false;
  }
}

/* ========================================================================== *
 * 2. Built-in 45+ EVM Selector Dictionary & ABI 32-Byte Calldata Decoder     *
 * ========================================================================== */

const BUILTIN_SIGNATURE_LIST = Object.freeze([
  // ERC-20
  { protocol: "ERC-20", signature: "transfer(address,uint256)" },
  { protocol: "ERC-20", signature: "transferFrom(address,address,uint256)" },
  { protocol: "ERC-20", signature: "approve(address,uint256)" },
  { protocol: "ERC-20", signature: "balanceOf(address)" },
  { protocol: "ERC-20", signature: "allowance(address,address)" },
  { protocol: "ERC-20", signature: "totalSupply()" },
  { protocol: "ERC-20", signature: "decimals()" },
  { protocol: "ERC-20", signature: "symbol()" },
  { protocol: "ERC-20", signature: "name()" },
  { protocol: "ERC-20", signature: "permit(address,address,uint256,uint256,uint8,bytes32,bytes32)" },
  { protocol: "ERC-20", signature: "increaseAllowance(address,uint256)" },
  { protocol: "ERC-20", signature: "decreaseAllowance(address,uint256)" },
  { protocol: "ERC-20", signature: "mint(address,uint256)" },
  { protocol: "ERC-20", signature: "burn(uint256)" },

  // ERC-721 / ERC-1155
  { protocol: "ERC-721", signature: "safeTransferFrom(address,address,uint256)" },
  { protocol: "ERC-721", signature: "safeTransferFrom(address,address,uint256,bytes)" },
  { protocol: "ERC-721", signature: "setApprovalForAll(address,bool)" },
  { protocol: "ERC-721", signature: "isApprovedForAll(address,address)" },
  { protocol: "ERC-721", signature: "ownerOf(uint256)" },
  { protocol: "ERC-721", signature: "tokenURI(uint256)" },
  { protocol: "ERC-1155", signature: "safeTransferFrom(address,address,uint256,uint256,bytes)" },
  { protocol: "ERC-1155", signature: "balanceOf(address,uint256)" },

  // WETH
  { protocol: "WETH", signature: "deposit()" },
  { protocol: "WETH", signature: "withdraw(uint256)" },

  // Permit2
  { protocol: "Permit2", signature: "approve(address,address,uint160,uint48)" },
  { protocol: "Permit2", signature: "permit(address,((address,uint160,uint48,uint48),address,uint256),bytes)" },
  { protocol: "Permit2", signature: "transferFrom(address,address,uint160,address)" },
  { protocol: "Permit2", signature: "permitTransferFrom(((address,uint256),uint256,uint256),(address,uint256),address,bytes)" },
  { protocol: "Permit2", signature: "lockdown((address,address)[])" },

  // Uniswap V2
  { protocol: "Uniswap V2", signature: "swapExactTokensForTokens(uint256,uint256,address[],address,uint256)" },
  { protocol: "Uniswap V2", signature: "swapTokensForExactTokens(uint256,uint256,address[],address,uint256)" },
  { protocol: "Uniswap V2", signature: "swapExactETHForTokens(uint256,address[],address,uint256)" },
  { protocol: "Uniswap V2", signature: "swapExactTokensForETH(uint256,uint256,address[],address,uint256)" },
  { protocol: "Uniswap V2", signature: "addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256)" },
  { protocol: "Uniswap V2", signature: "addLiquidityETH(address,uint256,uint256,uint256,address,uint256)" },
  { protocol: "Uniswap V2", signature: "removeLiquidity(address,address,uint256,uint256,uint256,address,uint256)" },

  // Uniswap V3 & Universal Router
  { protocol: "Uniswap V3", signature: "exactInputSingle((address,address,uint24,address,uint256,uint256,uint256,uint160))" },
  { protocol: "Uniswap V3", signature: "exactInput((bytes,address,uint256,uint256,uint256))" },
  { protocol: "Uniswap V3", signature: "exactOutputSingle((address,address,uint24,address,uint256,uint256,uint256,uint160))" },
  { protocol: "Uniswap V3", signature: "multicall(uint256,bytes[])" },
  { protocol: "Uniswap V3", signature: "multicall(bytes[])" },
  { protocol: "Universal Router", signature: "execute(bytes,bytes[],uint256)" },
  { protocol: "Universal Router", signature: "execute(bytes,bytes[])" },

  // Safe (Gnosis Safe)
  { protocol: "Safe", signature: "execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)" },
  { protocol: "Safe", signature: "approveHash(bytes32)" },
  { protocol: "Safe", signature: "addOwnerWithThreshold(address,uint256)" },
  { protocol: "Safe", signature: "changeThreshold(uint256)" },

  // Across / Relay / ERC-4626 Vaults
  { protocol: "Across V3", signature: "depositV3(address,address,address,address,uint256,uint256,uint256,address,uint32,uint32,uint32,bytes)" },
  { protocol: "Across V3", signature: "fillV3Relay((address,address,address,address,uint256,uint256,uint256,address,uint32,uint32,uint32,bytes),uint256)" },
  { protocol: "Relay", signature: "call(address,bytes,uint256)" },
  { protocol: "ERC-4626", signature: "deposit(uint256,address)" },
  { protocol: "ERC-4626", signature: "redeem(uint256,address,address)" }
]);

const SELECTOR_DICTIONARY = Object.freeze(
  BUILTIN_SIGNATURE_LIST.map((entry) => {
    const canonical = normalizeSignature(entry.signature);
    const selector = functionSelector(canonical);
    return Object.freeze({
      selector,
      protocol: entry.protocol,
      signature: canonical
    });
  })
);

const SELECTOR_MAP = (() => {
  const map = new Map();
  for (const item of SELECTOR_DICTIONARY) {
    const list = map.get(item.selector) || [];
    list.push(item);
    map.set(item.selector, list);
  }
  return map;
})();

function lookupLocalSelector(selector) {
  const clean = String(selector || "").trim().toLowerCase().replace(/^0x/, "");
  if (!/^[0-9a-f]{8}$/.test(clean)) return [];
  return SELECTOR_MAP.get(`0x${clean}`) || [];
}

function isPrintableAscii(buf) {
  if (!buf || buf.length === 0) return false;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] < 0x20 || buf[i] > 0x7e) return false;
  }
  return true;
}

function decodeWordHeuristic(wordHex, wordIndex, totalBytes) {
  const value = BigInt(`0x${wordHex}`);
  if (value === 0n) {
    return { guess: "zero", display: "0" };
  }
  if (value === 1n) {
    return { guess: "uint/bool", display: "1 (true)" };
  }
  // Check for padded 20-byte address (12 zero bytes + non-zero high bytes in address)
  if (wordHex.startsWith("000000000000000000000000") && !wordHex.slice(24, 32).startsWith("00000000")) {
    const addr = toChecksumAddress(`0x${wordHex.slice(24)}`);
    return { guess: "address", display: addr };
  }
  // Check for dynamic ABI offset (multiple of 32 within payload bounds)
  if (value >= 32n && value < BigInt(totalBytes) && value % 32n === 0n) {
    return { guess: "uint / offset", display: `${value.toString()} (offset 0x${value.toString(16)})` };
  }
  // Check for right-padded ASCII bytes32
  const trimmedRight = wordHex.replace(/(00)+$/, "");
  if (trimmedRight.length >= 4 && trimmedRight.length % 2 === 0 && trimmedRight.length <= 64) {
    const buf = Buffer.from(trimmedRight, "hex");
    if (buf.length >= 2 && isPrintableAscii(buf)) {
      return { guess: "bytes32/ascii", display: `"${buf.toString("utf8")}"` };
    }
  }
  return { guess: "uint256", display: value.toString() };
}

function decodeSignedInt(wordHex, bits) {
  const raw = BigInt(`0x${wordHex}`);
  const mask = (1n << BigInt(bits)) - 1n;
  const val = raw & mask;
  const signBit = 1n << BigInt(bits - 1);
  if ((val & signBit) !== 0n) {
    return (val - (1n << BigInt(bits))).toString();
  }
  return val.toString();
}

function decodeDynamicBytes(payloadHex, byteOffsetBigInt, asString) {
  const byteOffset = Number(byteOffsetBigInt);
  const payloadBytes = payloadHex.length / 2;
  if (!Number.isSafeInteger(byteOffset) || byteOffset < 0 || byteOffset + 32 > payloadBytes) {
    return `(offset 0x${byteOffsetBigInt.toString(16)} out of bounds)`;
  }
  const lenStart = byteOffset * 2;
  const lenHex = payloadHex.slice(lenStart, lenStart + 64);
  const dataLen = Number(BigInt(`0x${lenHex}`));
  const dataStart = lenStart + 64;
  const dataEnd = dataStart + dataLen * 2;
  if (!Number.isSafeInteger(dataLen) || dataLen < 0 || dataEnd > payloadHex.length) {
    return `(dynamic length ${dataLen} out of bounds)`;
  }
  const sliceHex = payloadHex.slice(dataStart, dataEnd);
  if (asString) {
    return JSON.stringify(Buffer.from(sliceHex, "hex").toString("utf8"));
  }
  return `0x${sliceHex}`;
}

function decodeParamsForSignature(signature, words, payloadHex) {
  const openIdx = signature.indexOf("(");
  const closeIdx = signature.lastIndexOf(")");
  if (openIdx < 0 || closeIdx <= openIdx) return [];
  const inside = signature.slice(openIdx + 1, closeIdx).trim();
  if (!inside) return [];

  const types = splitTopLevelParams(inside);
  const decoded = [];

  for (let i = 0; i < types.length; i++) {
    const type = types[i];
    const word = words[i];
    if (!word) {
      decoded.push({ index: i, type, value: "(missing word)", raw: "" });
      continue;
    }
    const wordHex = word.raw;
    if (type === "address") {
      decoded.push({ index: i, type, value: toChecksumAddress(`0x${wordHex.slice(24)}`), raw: `0x${wordHex}` });
    } else if (type === "bool") {
      const isTrue = BigInt(`0x${wordHex}`) !== 0n;
      decoded.push({ index: i, type, value: String(isTrue), raw: `0x${wordHex}` });
    } else if (/^uint(\d+)?$/.test(type)) {
      const val = BigInt(`0x${wordHex}`);
      decoded.push({ index: i, type, value: val.toString(), raw: `0x${wordHex}` });
    } else if (/^int(\d+)?$/.test(type)) {
      const bits = Number((type.match(/^int(\d+)$/) || [])[1] || 256);
      decoded.push({ index: i, type, value: decodeSignedInt(wordHex, bits), raw: `0x${wordHex}` });
    } else if (/^bytes([1-9]|[12]\d|3[0-2])$/.test(type)) {
      const byteCount = Number(type.slice(5));
      const sliceHex = wordHex.slice(0, byteCount * 2);
      const buf = Buffer.from(sliceHex, "hex");
      const asciiHint = isPrintableAscii(buf) ? ` ("${buf.toString("utf8")}")` : "";
      decoded.push({ index: i, type, value: `0x${sliceHex}${asciiHint}`, raw: `0x${wordHex}` });
    } else if (type === "bytes") {
      const offset = BigInt(`0x${wordHex}`);
      decoded.push({ index: i, type, value: decodeDynamicBytes(payloadHex, offset, false), raw: `0x${wordHex}` });
    } else if (type === "string") {
      const offset = BigInt(`0x${wordHex}`);
      decoded.push({ index: i, type, value: decodeDynamicBytes(payloadHex, offset, true), raw: `0x${wordHex}` });
    } else if (type.endsWith("[]") || type.startsWith("(")) {
      const val = BigInt(`0x${wordHex}`);
      decoded.push({
        index: i,
        type,
        value: `head word = ${val.toString()} (0x${val.toString(16)})`,
        raw: `0x${wordHex}`
      });
    } else {
      decoded.push({ index: i, type, value: `0x${wordHex}`, raw: `0x${wordHex}` });
    }
  }
  return decoded;
}

function decodeCalldata(rawInput, options = {}) {
  const clean = String(rawInput || "").trim().replace(/^0x/i, "").replace(/\s+/g, "").toLowerCase();
  if (!clean) throw new Error("Calldata hex string is required.");
  if (!/^[0-9a-f]+$/.test(clean)) throw new Error("Calldata contains non-hexadecimal characters.");
  if (clean.length < 8) throw new Error("Calldata must be at least 4 bytes (8 hex characters) for a selector.");
  if (clean.length % 2 !== 0) throw new Error("Calldata hex string must have even length.");

  const selector = `0x${clean.slice(0, 8)}`;
  const payloadHex = clean.slice(8);
  const totalPayloadBytes = payloadHex.length / 2;
  const fullWords = Math.floor(payloadHex.length / 64);
  const trailingHex = payloadHex.slice(fullWords * 64);

  const words = [];
  for (let i = 0; i < fullWords; i++) {
    const raw = payloadHex.slice(i * 64, (i + 1) * 64);
    const heuristic = decodeWordHeuristic(raw, i, totalPayloadBytes);
    words.push({
      index: i,
      offsetHex: `0x${(i * 32).toString(16).padStart(4, "0")}`,
      raw,
      hex: `0x${raw}`,
      uint256: BigInt(`0x${raw}`).toString(),
      guess: heuristic.guess,
      display: heuristic.display
    });
  }

  const localMatches = lookupLocalSelector(selector);
  const customSig = options.signature ? normalizeSignature(options.signature) : null;
  const extraSigs = Array.isArray(options.externalSignatures)
    ? options.externalSignatures.map((s) => ({ protocol: "OpenChain 4byte", signature: normalizeSignature(s), selector }))
    : [];

  const matches = [];
  const seen = new Set();
  if (customSig) {
    seen.add(customSig);
    matches.push({ protocol: "Custom", signature: customSig, selector });
  }
  for (const m of localMatches) {
    if (!seen.has(m.signature)) {
      seen.add(m.signature);
      matches.push(m);
    }
  }
  for (const m of extraSigs) {
    if (!seen.has(m.signature)) {
      seen.add(m.signature);
      matches.push(m);
    }
  }

  const primaryMatch = matches[0] || null;
  const params = primaryMatch ? decodeParamsForSignature(primaryMatch.signature, words, payloadHex) : [];

  return {
    selector,
    byteLength: clean.length / 2,
    payloadByteLength: totalPayloadBytes,
    wordCount: words.length,
    trailingHex: trailingHex ? `0x${trailingHex}` : "",
    matches,
    primarySignature: primaryMatch ? primaryMatch.signature : null,
    primaryProtocol: primaryMatch ? primaryMatch.protocol : null,
    params,
    words
  };
}

/* ========================================================================== *
 * 3. Exact BigInt Wei/Gwei/ETH & Arbitrary-Decimal + Hex/Dec Converters      *
 * ========================================================================== */

function parseUnits(amount, decimals = 18) {
  const dec = Number(decimals);
  if (!Number.isInteger(dec) || dec < 0 || dec > 78) {
    throw new Error("Decimals must be an integer between 0 and 78.");
  }
  let str = String(amount ?? "").trim().replace(/_/g, "");
  if (!str) throw new Error("Amount is required.");

  let negative = false;
  if (str.startsWith("-")) {
    negative = true;
    str = str.slice(1);
  } else if (str.startsWith("+")) {
    str = str.slice(1);
  }

  if (!/^\d*(\.\d*)?$/.test(str) || str === "" || str === ".") {
    throw new Error(`Invalid decimal number: "${amount}"`);
  }

  const [wholeRaw, fracRaw = ""] = str.split(".");
  const whole = wholeRaw || "0";
  if (fracRaw.length > dec) {
    throw new Error(`Too many fractional digits (${fracRaw.length}) for ${dec} decimals.`);
  }
  const fracPadded = fracRaw.padEnd(dec, "0");
  const combined = BigInt(whole + fracPadded);
  return negative && combined !== 0n ? -combined : combined;
}

function formatUnits(value, decimals = 18) {
  const dec = Number(decimals);
  if (!Number.isInteger(dec) || dec < 0 || dec > 78) {
    throw new Error("Decimals must be an integer between 0 and 78.");
  }
  const bi = typeof value === "bigint" ? value : BigInt(String(value).trim().replace(/_/g, ""));
  const negative = bi < 0n;
  const absStr = (negative ? -bi : bi).toString();
  if (dec === 0) return negative ? `-${absStr}` : absStr;

  const padded = absStr.padStart(dec + 1, "0");
  const whole = padded.slice(0, padded.length - dec);
  const frac = padded.slice(padded.length - dec).replace(/0+$/, "");
  const formatted = frac ? `${whole}.${frac}` : whole;
  return negative && formatted !== "0" ? `-${formatted}` : formatted;
}

function convertEthUnits(amount, fromUnit = "eth") {
  const unit = String(fromUnit || "eth").trim().toLowerCase();
  let wei;
  if (unit === "wei") wei = parseUnits(amount, 0);
  else if (unit === "gwei") wei = parseUnits(amount, 9);
  else if (unit === "eth" || unit === "ether") wei = parseUnits(amount, 18);
  else {
    const customDec = Number(unit);
    if (Number.isInteger(customDec) && customDec >= 0 && customDec <= 78) {
      wei = parseUnits(amount, customDec);
    } else {
      throw new Error(`Unsupported unit "${fromUnit}". Use wei, gwei, eth, or an integer decimal count.`);
    }
  }

  const hexWei = wei < 0n ? `-0x${(-wei).toString(16)}` : `0x${wei.toString(16)}`;
  return {
    wei: wei.toString(),
    gwei: formatUnits(wei, 9),
    eth: formatUnits(wei, 18),
    hexWei
  };
}

function hexToDecimal(hexStr) {
  const raw = String(hexStr || "").trim().replace(/_/g, "");
  if (!raw) throw new Error("Hex value is required.");
  const negative = raw.startsWith("-");
  const body = (negative ? raw.slice(1) : raw).replace(/^0x/i, "");
  if (!/^[0-9a-fA-F]+$/.test(body)) {
    throw new Error(`Invalid hexadecimal value: "${hexStr}"`);
  }
  const bi = BigInt(`0x${body}`);
  return (negative && bi !== 0n ? -bi : bi).toString(10);
}

function decimalToHex(decStr, padBytes = 0) {
  const raw = String(decStr || "").trim().replace(/_/g, "");
  if (!/^-?\d+$/.test(raw)) {
    throw new Error(`Invalid integer decimal value: "${decStr}"`);
  }
  const bi = BigInt(raw);
  const negative = bi < 0n;
  let hexBody = (negative ? -bi : bi).toString(16);
  if (padBytes > 0) {
    hexBody = hexBody.padStart(padBytes * 2, "0");
  }
  return negative ? `-0x${hexBody}` : `0x${hexBody}`;
}

/* ========================================================================== *
 * 4. Network Helpers (Zero-Dep IPv4-Safe HTTP/HTTPS + Optional fetchImpl)    *
 * ========================================================================== */

function isSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function sanitizeExternalUrl(rawUrl) {
  if (!isSafeExternalUrl(rawUrl)) {
    throw new Error("Only valid https:// URLs are permitted.");
  }
  return new URL(rawUrl.trim()).toString();
}

function validateExternalUrl(rawUrl) {
  return sanitizeExternalUrl(rawUrl);
}

function buildAgentRouteBridgeUrl(options = {}) {
  const fromChain = String(options.fromChain || "base").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") || "base";
  const toChain = String(options.toChain || "polygon").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") || "polygon";
  const tokenIn = String(options.tokenIn || "USDC").trim().toUpperCase().replace(/[^A-Z0-9._-]/g, "") || "USDC";
  const amountNum = Number(options.amount ?? 100);
  const amount = Number.isFinite(amountNum) && amountNum > 0 ? String(amountNum) : "100";
  const params = new URLSearchParams({
    mode: "bridge",
    fromChain,
    toChain,
    tokenIn,
    amount
  });
  return sanitizeExternalUrl(`https://route.monis.dpdns.org/?${params.toString()}`);
}

function buildConversionLinks() {
  return Object.freeze([
    Object.freeze({
      id: "agentroute-bridge",
      label: "AgentRoute 59-Chain Bridge",
      url: sanitizeExternalUrl(buildAgentRouteBridgeUrl())
    }),
    Object.freeze({
      id: "agentroute-base-polygon",
      label: "Base → Polygon Bridge",
      url: sanitizeExternalUrl(LINKS.agentRouteBasePolygon)
    }),
    Object.freeze({
      id: "sharp-terminal",
      label: "Sharp CLOB V2 & Perps",
      url: sanitizeExternalUrl(LINKS.sharp)
    }),
    Object.freeze({
      id: "funding-radar",
      label: "Moni Funding Radar",
      url: sanitizeExternalUrl(LINKS.fundingRadar)
    }),
    Object.freeze({
      id: "loopguard",
      label: "LoopGuard Risk Simulator",
      url: sanitizeExternalUrl(LINKS.loopGuard)
    }),
    Object.freeze({
      id: "evm-decoder-online",
      label: "Online EVM Decoder",
      url: sanitizeExternalUrl(LINKS.evmDecoderOnline)
    }),
    Object.freeze({
      id: "moni-devtools",
      label: "Moni DevTools",
      url: sanitizeExternalUrl(LINKS.moniTools)
    })
  ]);
}

function nodeHttpRequest(url, options = {}) {
  const parsed = new URL(url);
  const transport = parsed.protocol === "https:" ? https : http;
  const timeoutMs = Number(options.timeoutMs) || API_DEFAULTS.timeoutMs;
  const method = options.method || "GET";
  const bodyBuf = options.body !== undefined && options.body !== null
    ? Buffer.from(typeof options.body === "string" ? options.body : JSON.stringify(options.body), "utf8")
    : null;

  const headers = { ...(options.headers || {}) };
  if (bodyBuf) {
    headers["Content-Length"] = String(bodyBuf.length);
  }

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port || undefined,
        path: `${parsed.pathname}${parsed.search}`,
        method,
        headers,
        family: 4,
        autoSelectFamily: false,
        timeout: timeoutMs
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const rawText = Buffer.concat(chunks).toString("utf8");
          const status = res.statusCode || 0;
          resolve({ ok: status >= 200 && status < 300, status, rawText });
        });
      }
    );
    req.on("timeout", () => {
      const err = new Error(`Request timed out after ${timeoutMs}ms`);
      err.name = "AbortError";
      req.destroy(err);
    });
    req.on("error", reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

async function fetchJson(url, options = {}) {
  const timeoutMs = Math.max(500, Math.min(30000, Number(options.timeoutMs) || API_DEFAULTS.timeoutMs));
  const headers = {
    Accept: "application/json",
    "User-Agent": "EVM-Calldata-Gas-DevKit-VSCode/1.1.0",
    ...(options.headers || {})
  };

  if (typeof options.fetchImpl === "function") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await options.fetchImpl(url, {
        method: options.method || "GET",
        headers,
        body: options.body !== undefined ? (typeof options.body === "string" ? options.body : JSON.stringify(options.body)) : undefined,
        signal: controller.signal
      });
      const rawText = await res.text();
      let data = null;
      try { data = rawText ? JSON.parse(rawText) : null; } catch { data = null; }
      return { ok: res.ok, status: res.status, data, rawText };
    } catch (err) {
      return { ok: false, status: 0, data: null, error: err && err.message ? err.message : String(err) };
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const res = await nodeHttpRequest(url, {
      method: options.method || "GET",
      headers,
      body: options.body,
      timeoutMs
    });
    let data = null;
    try { data = res.rawText ? JSON.parse(res.rawText) : null; } catch { data = null; }
    return { ok: res.ok, status: res.status, data, rawText: res.rawText };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: err && err.message ? err.message : String(err) };
  }
}

/* ========================================================================== *
 * 5. Live 4-Byte OpenChain Lookup, Multi-Chain Gas, AgentRoute & LoopGuard   *
 * ========================================================================== */

async function lookupOpenchainSelector(selectorOrTopic, options = {}) {
  const clean = String(selectorOrTopic || "").trim().toLowerCase().replace(/^0x/, "");
  const isTopic = clean.length === 64;
  if (!/^[0-9a-f]{8}$/.test(clean) && !/^[0-9a-f]{64}$/.test(clean)) {
    return { ok: false, signatures: [], error: "Expected 4-byte selector (8 hex) or 32-byte topic (64 hex)." };
  }
  const hexKey = `0x${clean}`;
  const kind = isTopic ? "event" : "function";
  const baseUrl = String(options.baseUrl || API_DEFAULTS.openchainUrl).replace(/\?.*$/, "");
  const url = `${baseUrl}?${kind}=${encodeURIComponent(hexKey)}&filter=true`;

  const res = await fetchJson(url, { fetchImpl: options.fetchImpl, timeoutMs: options.timeoutMs });
  if (!res.ok || !res.data || res.data.ok !== true || !res.data.result) {
    return {
      ok: false,
      key: hexKey,
      kind,
      signatures: [],
      error: res.error || `OpenChain returned HTTP ${res.status}`
    };
  }
  const bucket = (res.data.result[kind] && res.data.result[kind][hexKey]) || [];
  const signatures = bucket.map((item) => ({
    name: item.name,
    filtered: Boolean(item.filtered),
    hasVerifiedContract: Boolean(item.hasVerifiedContract)
  }));
  return { ok: true, key: hexKey, kind, signatures };
}

async function fetchSingleChainGas(chain, options = {}) {
  const rpcPayload = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_gasPrice", params: [] });
  const rpcs = Array.isArray(chain.rpcs) ? chain.rpcs : [chain.rpc];
  let lastError = "No RPC responded";

  for (const rpcUrl of rpcs) {
    const started = Date.now();
    const res = await fetchJson(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rpcPayload,
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs || 6000
    });
    const latencyMs = Date.now() - started;
    if (res.ok && res.data && typeof res.data.result === "string" && /^0x[0-9a-fA-F]+$/.test(res.data.result)) {
      const gasPriceWei = BigInt(res.data.result);
      return {
        ok: true,
        id: chain.id,
        name: chain.name,
        chainId: chain.chainId,
        symbol: chain.symbol,
        rpc: rpcUrl,
        latencyMs,
        gasPriceWei: gasPriceWei.toString(),
        gasPriceGwei: formatUnits(gasPriceWei, 9),
        cost21k: formatUnits(gasPriceWei * 21000n, 18),
        cost65k: formatUnits(gasPriceWei * 65000n, 18),
        cost150k: formatUnits(gasPriceWei * 150000n, 18)
      };
    }
    lastError = res.error || (res.data && res.data.error && res.data.error.message) || `HTTP ${res.status}`;
  }

  return {
    ok: false,
    id: chain.id,
    name: chain.name,
    chainId: chain.chainId,
    symbol: chain.symbol,
    error: lastError
  };
}

async function fetchMultiChainGas(options = {}) {
  const chains = Array.isArray(options.chains) && options.chains.length > 0 ? options.chains : GAS_CHAINS;
  const results = await Promise.all(chains.map((chain) => fetchSingleChainGas(chain, options)));
  const okCount = results.filter((r) => r.ok).length;
  return {
    ok: okCount > 0,
    okCount,
    total: results.length,
    fetchedAt: new Date().toISOString(),
    chains: results
  };
}

async function fetchAgentRouteQuote(options = {}) {
  const baseUrl = String(options.baseUrl || API_DEFAULTS.agentRouteBaseUrl).replace(/\/+$/, "");
  const chain = String(options.chain || options.originChain || "base").trim().toLowerCase();
  const destinationChain = String(options.destinationChain || chain).trim().toLowerCase();
  const tokenIn = String(options.tokenIn || "ETH").trim();
  const tokenOut = String(options.tokenOut || "USDC").trim();
  const amountIn = String(options.amountIn || "0.1").trim();
  const isBridge = destinationChain !== chain;

  let url;
  if (isBridge) {
    const qs = new URLSearchParams({
      originChain: chain,
      destinationChain,
      originCurrency: tokenIn,
      destinationCurrency: tokenOut,
      amount: amountIn
    });
    url = `${baseUrl}/api/bridge/quote?${qs.toString()}`;
  } else {
    const qs = new URLSearchParams({ chain, tokenIn, tokenOut, amountIn });
    url = `${baseUrl}/api/quote?${qs.toString()}`;
  }

  const res = await fetchJson(url, { fetchImpl: options.fetchImpl, timeoutMs: options.timeoutMs });
  if (res.data && res.data.ok === true) {
    return {
      ok: true,
      mode: isBridge ? "bridge" : "swap",
      status: res.status,
      quote: res.data,
      url: LINKS.agentRoute
    };
  }
  return {
    ok: false,
    mode: isBridge ? "bridge" : "swap",
    status: res.status,
    quote: null,
    error: (res.data && res.data.error && (res.data.error.message || res.data.error.code)) || res.error || `AgentRoute HTTP ${res.status}`,
    url: LINKS.agentRoute
  };
}

async function fetchLoopGuardYields(options = {}) {
  const baseUrl = String(options.baseUrl || API_DEFAULTS.loopGuardBaseUrl).replace(/\/+$/, "");
  const limit = Number(options.limit) || 5;
  const primaryUrl = `${baseUrl}/api/opportunities?limit=${encodeURIComponent(String(limit))}`;

  let res = await fetchJson(primaryUrl, { fetchImpl: options.fetchImpl, timeoutMs: options.timeoutMs });
  if (res.status === 404) {
    const fallbackUrl = `${baseUrl}/api/yields?limit=${encodeURIComponent(String(limit))}`;
    res = await fetchJson(fallbackUrl, { fetchImpl: options.fetchImpl, timeoutMs: options.timeoutMs });
  }

  const items = res.data && (Array.isArray(res.data.opportunities) ? res.data.opportunities : (Array.isArray(res.data.yields) ? res.data.yields : null));
  if (res.data && res.data.ok === true && items) {
    return {
      ok: true,
      status: res.status,
      count: res.data.count ?? items.length,
      opportunities: items,
      fetchedAt: res.data.fetchedAt || new Date().toISOString(),
      url: LINKS.loopGuard
    };
  }

  return {
    ok: false,
    status: res.status,
    count: 0,
    opportunities: [],
    error: (res.data && (res.data.message || (res.data.error && (res.data.error.message || res.data.error)))) || res.error || `LoopGuard HTTP ${res.status}`,
    url: LINKS.loopGuard
  };
}

/* ========================================================================== *
 * 6. Solidity Revert Decoder, Cloud Tx Simulator & 24x7 Pro Watch Client     *
 * ========================================================================== */

const SOLIDITY_PANIC_CODES = Object.freeze({
  "0x00": "Generic compiler inserted panic",
  "0x01": "Assertion failed (assert)",
  "0x11": "Arithmetic overflow or underflow",
  "0x12": "Division or modulo by zero",
  "0x21": "Invalid enum value conversion",
  "0x22": "Incorrectly encoded storage byte array",
  "0x31": "Pop on empty array",
  "0x32": "Array index out of bounds",
  "0x41": "Too much memory allocated",
  "0x51": "Called zero-initialized function pointer"
});

function decodeRevertReason(hex) {
  const raw = String(hex || "").trim();
  if (!raw) {
    return { kind: null, revertReason: null, customErrorSelector: null };
  }
  const clean = raw.replace(/^0x/i, "").toLowerCase();
  if (clean.length < 8 || !/^[0-9a-f]+$/.test(clean)) {
    return { kind: null, revertReason: null, customErrorSelector: null };
  }
  const selector = `0x${clean.slice(0, 8)}`;
  const payload = clean.slice(8);

  // Error(string) -> 0x08c379a0
  if (selector === "0x08c379a0" && payload.length >= 128) {
    try {
      const offsetBytes = Number(BigInt(`0x${payload.slice(0, 64)}`));
      const lenStart = offsetBytes * 2;
      if (Number.isSafeInteger(lenStart) && lenStart >= 0 && payload.length >= lenStart + 64) {
        const strLenBytes = Number(BigInt(`0x${payload.slice(lenStart, lenStart + 64)}`));
        const strStart = lenStart + 64;
        const strEnd = strStart + strLenBytes * 2;
        if (Number.isSafeInteger(strLenBytes) && strLenBytes >= 0 && strLenBytes <= 16384 && payload.length >= strEnd) {
          const decoded = Buffer.from(payload.slice(strStart, strEnd), "hex").toString("utf8");
          return { kind: "Error", revertReason: decoded, customErrorSelector: null };
        }
      }
    } catch {
      // fall through
    }
  }

  // Panic(uint256) -> 0x4e487b71
  if (selector === "0x4e487b71" && payload.length >= 64) {
    try {
      const codeBig = BigInt(`0x${payload.slice(0, 64)}`);
      const hexCode = `0x${codeBig.toString(16).padStart(2, "0")}`;
      const desc = SOLIDITY_PANIC_CODES[hexCode] || "Unknown Solidity panic code";
      return {
        kind: "Panic",
        panicCode: hexCode,
        revertReason: `Panic(${hexCode}): ${desc}`,
        customErrorSelector: null
      };
    } catch {
      // fall through
    }
  }

  return {
    kind: "CustomError",
    revertReason: `Custom error ${selector}`,
    customErrorSelector: selector
  };
}

function extractApiError(res, fallback) {
  if (res && res.data && res.data.error) {
    if (typeof res.data.error === "string") return res.data.error;
    if (res.data.error.message) return String(res.data.error.message);
    if (res.data.error.code) return String(res.data.error.code);
  }
  if (res && res.error) return String(res.error);
  return fallback;
}

async function simulateEvmTx(params = {}, options = {}) {
  const baseUrl = String(options.baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const chain = String(params.chain || "base").trim().toLowerCase();
  const to = String(params.to || "").trim();
  const data = String(params.data ?? "0x").trim() || "0x";
  const from = params.from ? String(params.from).trim() : "";
  const value = params.value !== undefined && params.value !== null ? String(params.value).trim() : "";

  if (!/^0x[0-9a-fA-F]{40}$/.test(to)) {
    return { ok: false, error: "Destination address (to) must be a valid 20-byte 0x EVM address." };
  }

  const body = { chain, to, data };
  if (from) body.from = from;
  if (value) body.value = value;

  const res = await fetchJson(`${baseUrl}/api/evm/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs || 12000
  });

  if (res.ok && res.data && res.data.ok === true) {
    const d = res.data;
    let revertReason = d.revertReason ?? null;
    let customErrorSelector = d.customErrorSelector ?? null;
    if (!d.success && !revertReason && d.returnData) {
      const local = decodeRevertReason(d.returnData);
      revertReason = local.revertReason;
      customErrorSelector = customErrorSelector || local.customErrorSelector;
    }
    return {
      ok: true,
      chain: d.chain || chain,
      success: Boolean(d.success),
      returnData: d.returnData ?? null,
      revertReason,
      customErrorSelector,
      gasEstimate: d.gasEstimate ?? null,
      latencyMs: d.latencyMs ?? null
    };
  }

  return {
    ok: false,
    status: res.status,
    error: extractApiError(res, `Simulation failed (HTTP ${res.status || 0}).`)
  };
}

function cleanProKey(apiKey) {
  const key = String(apiKey || "").trim();
  if (!key || !/^mcpw_[A-Za-z0-9_-]{12,128}$/.test(key)) {
    return null;
  }
  return key;
}

async function listEvmWatches(apiKey, options = {}) {
  const key = cleanProKey(apiKey);
  if (!key) {
    return { ok: false, watches: [], error: "Enter a valid Pro API key (mcpw_...)." };
  }
  const baseUrl = String(options.baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const res = await fetchJson(`${baseUrl}/api/evm/watches`, {
    method: "GET",
    headers: { Authorization: `Bearer ${key}` },
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs || 10000
  });
  if (res.ok && res.data && res.data.ok === true) {
    return {
      ok: true,
      plan: res.data.plan || null,
      expiresAt: res.data.expiresAt || null,
      maxWatches: res.data.maxWatches ?? 15,
      watchCount: res.data.watchCount ?? (Array.isArray(res.data.watches) ? res.data.watches.length : 0),
      watches: Array.isArray(res.data.watches) ? res.data.watches : []
    };
  }
  return {
    ok: false,
    status: res.status,
    watches: [],
    error: extractApiError(res, `Failed to load watches (HTTP ${res.status || 0}).`)
  };
}

async function createEvmWatch(apiKey, payload = {}, options = {}) {
  const key = cleanProKey(apiKey);
  if (!key) {
    return { ok: false, error: "Enter a valid Pro API key (mcpw_...)." };
  }
  const baseUrl = String(options.baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const body = {
    name: String(payload.name || "").trim(),
    chain: String(payload.chain || "base").trim().toLowerCase(),
    address: String(payload.address || "").trim(),
    webhookUrl: String(payload.webhookUrl || "").trim(),
    watchCode: payload.watchCode === undefined ? true : Boolean(payload.watchCode),
    watchProxy: payload.watchProxy === undefined ? true : Boolean(payload.watchProxy)
  };
  if (payload.minBalanceEth !== undefined && payload.minBalanceEth !== null && String(payload.minBalanceEth).trim() !== "") {
    body.minBalanceEth = Number(payload.minBalanceEth);
  }

  const res = await fetchJson(`${baseUrl}/api/evm/watches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body,
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs || 10000
  });

  if (res.ok && res.data && res.data.ok === true) {
    return { ok: true, watch: res.data.watch };
  }
  return {
    ok: false,
    status: res.status,
    error: extractApiError(res, `Failed to create watch (HTTP ${res.status || 0}).`)
  };
}

async function deleteEvmWatch(apiKey, id, options = {}) {
  const key = cleanProKey(apiKey);
  if (!key) {
    return { ok: false, error: "Enter a valid Pro API key (mcpw_...)." };
  }
  const watchId = String(id || "").trim();
  if (!watchId) {
    return { ok: false, error: "Watch ID is required." };
  }
  const baseUrl = String(options.baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const res = await fetchJson(`${baseUrl}/api/evm/watches/${encodeURIComponent(watchId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${key}` },
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs || 10000
  });
  if (res.ok && res.data && res.data.ok === true) {
    return { ok: true, deleted: res.data.deleted || watchId };
  }
  return {
    ok: false,
    status: res.status,
    error: extractApiError(res, `Failed to delete watch (HTTP ${res.status || 0}).`)
  };
}

const PRO_CHECKOUT_CHAINS = new Set(["base", "arbitrum", "solana"]);
const PRO_CHECKOUT_PLANS = new Set(["7d", "30d", "90d"]);

async function createProCheckout({ baseUrl, chain, plan = "30d", payerAddress, fetchImpl, timeoutMs } = {}) {
  const cleanChain = String(chain || "").trim().toLowerCase();
  if (!PRO_CHECKOUT_CHAINS.has(cleanChain)) {
    throw new Error('Chain must be "base", "arbitrum", or "solana".');
  }
  const cleanPlan = String(plan || "30d").trim().toLowerCase();
  if (!PRO_CHECKOUT_PLANS.has(cleanPlan)) {
    throw new Error('Plan must be "7d", "30d", or "90d".');
  }
  const body = { chain: cleanChain, plan: cleanPlan };
  const cleanPayer = String(payerAddress || "").trim();
  if (cleanPayer) {
    if ((cleanChain === "base" || cleanChain === "arbitrum") && !/^0x[0-9a-fA-F]{40}$/.test(cleanPayer)) {
      throw new Error("Base/Arbitrum wallet address must be a 42-character 0x... EVM address.");
    }
    if (cleanChain === "solana" && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleanPayer)) {
      throw new Error("Solana wallet address must be a valid Base58 public key.");
    }
    body.payerAddress = cleanPayer;
  }
  const apiBase = String(baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const res = await fetchJson(`${apiBase}/api/pro/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body,
    fetchImpl,
    timeoutMs: timeoutMs || 12000
  });
  if (res.ok && res.data && res.data.ok === true) {
    return res.data;
  }
  throw new Error(extractApiError(res, `Failed to create Pro checkout (HTTP ${res.status || 0}).`));
}

async function activateProCheckout({ baseUrl, intentId, claimSecret, txHash, fetchImpl, timeoutMs } = {}) {
  const cleanIntentId = String(intentId || "").trim();
  const cleanClaimSecret = String(claimSecret || "").trim();
  const cleanTxHash = String(txHash || "").trim();
  if (!cleanIntentId || !cleanClaimSecret) {
    throw new Error("Generate an exact USDC quote (Step 1) before activating.");
  }
  if (!cleanTxHash) {
    throw new Error("Paste your on-chain txHash / transaction signature.");
  }
  const apiBase = String(baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const res = await fetchJson(`${apiBase}/api/pro/activate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: { intentId: cleanIntentId, claimSecret: cleanClaimSecret, txHash: cleanTxHash },
    fetchImpl,
    timeoutMs: timeoutMs || 15000
  });
  if (res.ok && res.data && res.data.ok === true) {
    return res.data;
  }
  throw new Error(extractApiError(res, `Failed to activate Pro key (HTTP ${res.status || 0}).`));
}

async function getProStatus({ baseUrl, apiKey, fetchImpl, timeoutMs } = {}) {
  const key = cleanProKey(apiKey);
  if (!key) {
    throw new Error("Enter a valid Pro API key (mcpw_...).");
  }
  const apiBase = String(baseUrl || CLOUD_BASE_URL).replace(/\/+$/, "");
  const res = await fetchJson(`${apiBase}/api/pro/status`, {
    method: "GET",
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    fetchImpl,
    timeoutMs: timeoutMs || 10000
  });
  if (res.ok && res.data && res.data.ok === true) {
    return res.data;
  }
  throw new Error(extractApiError(res, `Failed to load Pro status (HTTP ${res.status || 0}).`));
}

module.exports = {
  CLOUD_BASE_URL,
  LINKS,
  COMPANION_PACKAGES,
  API_DEFAULTS,
  GAS_CHAINS,
  SELECTOR_DICTIONARY,
  SELECTOR_MAP,
  SOLIDITY_PANIC_CODES,
  keccak256Bytes,
  keccak256Hex,
  keccak256,
  hexToBytes,
  bytesToHex,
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
  isSafeExternalUrl,
  sanitizeExternalUrl,
  validateExternalUrl,
  buildAgentRouteBridgeUrl,
  buildConversionLinks,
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
};
