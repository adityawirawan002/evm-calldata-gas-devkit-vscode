# Changelog

All notable changes to **EVM Calldata, ABI & Gas DevKit** will be documented in this file.

## [1.0.0] - 2026-12-15

### Added
- Pure-JS Ethereum Keccak-256 (`0x01` padding), 4-byte function selector, 32-byte event topic0, and EIP-55 checksum engine with zero runtime npm dependencies.
- Built-in 52-selector protocol dictionary (ERC-20, ERC-721, ERC-1155, WETH, Permit2, Uniswap V2/V3, Universal Router, Safe, Across V3, Relay, ERC-4626) and typed 32-byte ABI calldata decoder.
- Optional live 4-byte lookup via OpenChain Signature Database.
- Exact `BigInt` Wei / Gwei / ETH & custom-decimal converter plus arbitrary-precision Hex <-> Decimal converter.
- Live 5-chain gas tracker (Ethereum, Base, Arbitrum, Optimism, Polygon) and live AgentRoute quote & LoopGuard yield previews.
- Theme-adaptive VS Code sidebar (`evmDevkit.sidebarView`) with strict `nonce` CSP and 4 editor commands (`open`, `decodeSelection`, `keccakSelection`, `checksumSelection`).
