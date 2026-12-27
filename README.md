# EVM Calldata, ABI & Gas DevKit — Keccak & 4-Byte Decoder

A **zero-dependency** Ethereum & EVM developer toolkit for **VS Code, Cursor, Windsurf, and VSCodium**. Decode raw transaction calldata offline, compute exact Keccak-256 hashes & 4-byte selectors, checksum EIP-55 addresses, convert Wei/Gwei/ETH with exact `BigInt` precision, and monitor live multi-chain gas prices without leaving your editor.

## Features

### 1. Calldata & ABI Decoder (`Calldata` tab)
- **Offline 45+ Protocol Selector Dictionary**: Instant matching for **ERC-20**, **ERC-721 / ERC-1155**, **WETH**, **Permit2**, **Uniswap V2 & V3**, **Universal Router**, **Safe (Gnosis Safe)**, **Across V3**, **Relay**, and **ERC-4626**.
- **32-Byte Word & Typed ABI Decoding**: Decodes `address` (EIP-55 checksummed), `uint*`, signed `int*`, `bool`, `bytes1..bytes32`, and dynamic `bytes`/`string` offset pointers—plus smart heuristic decoding for unknown selectors.
- **Optional Live 4-Byte Lookup**: One-click resolution against [OpenChain Signature Database](https://openchain.xyz/signatures) when inspecting unknown selectors.

### 2. Pure-JS Keccak-256, 4-Byte Selectors & Event Topic0 (`Keccak / ABI` tab)
- Pure JavaScript Ethereum **Keccak-256** (`0x01` padding, zero native bindings or npm packages).
- Automatic Solidity signature canonicalization (strips `function`/`event`/`error`, parameter names, `memory`/`calldata`/`indexed`, normalizes `uint` -> `uint256`).
- Hash UTF-8 strings, canonical signatures, or raw `0x...` hex byte payloads.
- Filterable built-in selector dictionary with 1-click copy.

### 3. Exact `BigInt` Units, Hex <-> Decimal & EIP-55 (`Units & EIP-55` tab)
- Lossless `BigInt` conversions across **Wei**, **Gwei**, **ETH**, and custom token decimals (**USDC 6**, **WBTC 8**, up to 78 decimals).
- Arbitrary-precision **Hex <-> Decimal** converter (including 32-byte ABI zero-padding).
- **EIP-55 Checksum Address** converter & validator with in-editor selection replacement.

### 4. Multi-Chain Gas & Live DeFi Routing (`Gas & Routes` tab)
- Live `eth_gasPrice` monitor across **Ethereum**, **Base**, **Arbitrum**, **Optimism**, and **Polygon** with estimated native-token costs for 21k transfers, 65k ERC-20 transfers, and 150k swaps.
- Live 59-chain EVM swap & bridge routing via [AgentRoute Bridge (Base → Polygon USDC)](https://route.monis.dpdns.org/?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100) and [Base → Polygon Corridor](https://route.monis.dpdns.org/bridge/base-to-polygon) (Official MCP: `io.github.adityawirawan002/agentroute`).
- Embeddable Cross-Chain Swap Widget: run `npx @moni73/swap-widget@1.1.0` or try the [Live Swap Widget Demo](https://adityawirawan002.github.io/cross-chain-swap-widget/).
- Live [Moni Funding Radar](https://funding.monis.dpdns.org/) and Pendle PT × Morpho Blue risk simulator via [LoopGuard](https://yield.monis.dpdns.org/).
- Live [Sharp Polymarket CLOB V2 & Perps Terminal](https://sharp.monis.dpdns.org/) ([`/perps`](https://sharp.monis.dpdns.org/perps), [`/copy-whales`](https://sharp.monis.dpdns.org/copy-whales)) and CLI `npx @moni73/sharp-poly-cli@1.4.0`.
- [Moni DevTools Online EVM Decoder](https://tools.monis.dpdns.org/evm-decoder) & [Moni DevTools](https://tools.monis.dpdns.org/), [MoniSwap Top-50 Solana Rug-Shield](https://swap.monis.dpdns.org), Unified DeFi Agent Tools (`npx @moni73/defi-agent-tools@1.3.1`, Python `defi-agent-tools-py@0.4.1` · [Portal](https://adityawirawan002.github.io/defi-agent-tools/)), and [Hugging Face Spaces & Dataset](https://huggingface.co/Moni73).

### 5. Cloud `eth_call` Simulator & 24×7 Proxy/Balance Watcher (`Sim & Watch` tab)
- **100% Free Multi-Chain `eth_call` Simulator (Zero Key)**: Simulate contract calls across **Ethereum**, **Base**, **Arbitrum**, **Optimism**, and **Polygon** with parallel `eth_estimateGas` and automatic Solidity `Error(string)` / `Panic(uint256)` / custom 4-byte revert decoding.
- **Optional 24×7 Contract Proxy Upgrade & Balance Drain Watcher (Pro — `$5/30d` USDC, zero signup/KYC)**: Monitor up to 15 contracts/wallets for EIP-1967 proxy implementation upgrades, bytecode changes, and low native balance alerts via Discord, Slack, Telegram, or JSON webhooks.

## Editor Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) or right-click any editor selection:

| Command | Action |
|---|---|
| `EVM DevKit: Open Sidebar` | Opens the EVM DevKit sidebar view |
| `EVM DevKit: Decode Calldata Selection` | Decodes selected `0x...` calldata hex and shows typed ABI words |
| `EVM DevKit: Keccak-256 / 4-Byte Hash Selection` | Computes Keccak-256 and 4-byte selector for selected signature or text |
| `EVM DevKit: EIP-55 Checksum Address Selection` | Checksums selected EVM address and offers in-place replacement |

## Security & Privacy

- **Zero runtime npm dependencies** — ships pure JavaScript & Node built-ins only.
- **Offline-first** — Keccak-256, EIP-55, BigInt conversions, and built-in calldata decoding never make network calls unless you explicitly click a live lookup/refresh button.
- **Strict Webview CSP & `https://`-only URL Allowlist** — cryptographic per-render `nonce` with `default-src 'none'`, pure DOM rendering (zero `innerHTML`, zero inline event handlers), and strict `https://`-only external URL validation in both Webview and Extension Host.

## License

MIT — see [LICENSE](LICENSE).
