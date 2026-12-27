# Changelog

All notable changes to **EVM Calldata, ABI & Gas DevKit** will be documented in this file.

## [1.2.4] - 2026-12-27

### Security
- Hardened external link validation to strict `https://`-only (`isSafeExternalUrl` / `sanitizeExternalUrl`) in both Webview and Extension Host (`vscode.env.openExternal`), strictly rejecting `http:`, `javascript:`, `data:`, `file:`, and malformed URLs.

### Added
- Exported pure deep-link helpers `buildAgentRouteBridgeUrl` and `buildConversionLinks` plus synced `COMPANION_PACKAGES` (`@moni73/defi-agent-tools@1.3.1`, `@moni73/swap-widget@1.1.0`, `defi-agent-tools-py@0.4.1`).
- Wired verified 1-click non-custodial EVM developer deep-links in the sidebar action bar: AgentRoute 59-Chain Bridge (`?mode=bridge&fromChain=base&toChain=polygon&tokenIn=USDC&amount=100`), Base→Polygon Corridor (`/bridge/base-to-polygon`), Sharp CLOB V2 & Perps Terminal, Moni Funding Radar, LoopGuard DeFi Risk Simulator, and Moni DevTools Online EVM Decoder.

## [1.2.3] - 2026-12-25

### Added
- Synced sidebar action bar and README with live **Sharp Perps** (`/perps`), **Copy Whales** (`/copy-whales`), **MoniSwap Top-50 Solana Rug-Shield** (`swap.monis.dpdns.org`), **AgentRoute 40 Bridge Corridors** (`route.monis.dpdns.org`), `@moni73/sharp-poly-cli@1.4.0`, `@moni73/defi-agent-tools@1.2.0`, and **Hugging Face Spaces & Dataset** (`https://huggingface.co/Moni73`).

## [1.2.2] - 2026-12-25

### Added
- Added 1-click sidebar action bar controls for the [Cross-Chain Swap Widget Demo](https://adityawirawan002.github.io/cross-chain-swap-widget/), `npx @moni73/swap-widget`, Official MCP `io.github.adityawirawan002/agentroute`, and `npx @moni73/sharp-poly-cli`.

## [1.2.0] - 2026-12-15

### Added
- **Native In-IDE 2-Step Pro USDC Checkout** (`Base` | `Arbitrum` | `Solana` USDC, `$2/7d`, `$5/30d`, `$12/90d`) inside the optional **Sim & Watch** tab with `globalState` session persistence across VS Code restarts and automatic `mcpw_...` key activation + immediate watch list refresh.
- **Live Pro Key Health (`GET /api/pro/status`)** displaying active plan, chain, and `daysRemaining` inside the Cloud Watch Pro panel.
- Exported `createProCheckout`, `activateProCheckout`, and `getProStatus` in `src/core.js`.
- Hardened `src/webview.js` to strict per-render cryptographic `nonce` CSP (`style-src 'nonce-...'`, `script-src 'nonce-...'`) with 100% pure DOM rendering (zero `innerHTML`, zero inline `style=` attributes).
- Kept all 4 local free tabs (`Calldata`, `Keccak / ABI`, `Units & EIP-55`, `Gas & Routes`) 100% clean, fast, and unobstructed.

## [1.1.0] - 2026-12-15

### Added
- **Sim & Watch** 5th sidebar tab (while keeping all 4 free local tabs 100% unobstructed and offline-first):
  - **Free Multi-Chain `eth_call` Tx Simulator** across Ethereum, Base, Arbitrum, Optimism, and Polygon via `POST https://monitor.monis.dpdns.org/api/evm/simulate` — returns parallel `eth_call` + `eth_estimateGas` results and decodes Solidity `Error(string)` (`0x08c379a0`), `Panic(uint256)` (`0x4e487b71`), and custom 4-byte error selectors.
  - **Optional 24×7 Contract Proxy Upgrade & Balance Drain Watcher** (Pro `$5/30d` or `$12/90d` Base/Solana USDC, zero signup/KYC) with local `globalState` key persistence (`mcpw_...`), live watch listing, creation, and deletion.
- Exported `CLOUD_BASE_URL`, `decodeRevertReason`, `simulateEvmTx`, `listEvmWatches`, `createEvmWatch`, and `deleteEvmWatch` in `src/core.js`.

## [1.0.0] - 2026-12-15

### Added
- Pure-JS Ethereum Keccak-256 (`0x01` padding), 4-byte function selector, 32-byte event topic0, and EIP-55 checksum engine with zero runtime npm dependencies.
- Built-in 52-selector protocol dictionary (ERC-20, ERC-721, ERC-1155, WETH, Permit2, Uniswap V2/V3, Universal Router, Safe, Across V3, Relay, ERC-4626) and typed 32-byte ABI calldata decoder.
- Optional live 4-byte lookup via OpenChain Signature Database.
- Exact `BigInt` Wei / Gwei / ETH & custom-decimal converter plus arbitrary-precision Hex <-> Decimal converter.
- Live 5-chain gas tracker (Ethereum, Base, Arbitrum, Optimism, Polygon) and live AgentRoute quote & LoopGuard yield previews.
- Theme-adaptive VS Code sidebar (`evmDevkit.sidebarView`) with strict `nonce` CSP and 4 editor commands (`open`, `decodeSelection`, `keccakSelection`, `checksumSelection`).
