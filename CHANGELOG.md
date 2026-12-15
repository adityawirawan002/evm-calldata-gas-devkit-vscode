# Changelog

All notable changes to **EVM Calldata, ABI & Gas DevKit** will be documented in this file.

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
