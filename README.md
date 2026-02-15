# Droplinked Web3 Kit

The official Web3 SDK for Droplinked. This library provides a unified interface for interacting with multiple blockchains, wallets, and the Droplinked platform.

## Features

* **Unified API**: One interface for EVM, Solana, and other chains.
* **Multi-Wallet**: Support for Metamask, Phantom, Trust Wallet, Unstoppable Domains, and more.
* **Ready-to-use Actions**: Simplified flows for Authentication, Payments, NFT Claims, and Product Recording.

## Documentation

For detailed usage instructions, API reference, and examples, please see the [Package Documentation](packages/README.md).

## Quick Start

```typescript
import { DropWeb3, Network, Wallets, Chains } from "droplinked-web3-kit";

// 1. Initialize
const dropWeb3 = new DropWeb3(Network.TESTNET);
await dropWeb3.getProvider();

// 2. Connect
const login = await dropWeb3.login(Wallets.Metamask, { chain: Chains.ETH });
console.log("Connected:", login.address);
```

## Supported Chains

* **EVM**: Ethereum, Polygon, BSC, Base, Linea, Skale, Redbelly, Bitlayer
* **Solana**
* **Cosmos/Xion**
