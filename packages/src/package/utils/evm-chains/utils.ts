import { ethers } from 'ethers';
import { Chain, Network } from '../../chains/chains';

export interface GetTxLinkParams {
	blockchain: string;
	transactionHash: string;
	isTestnet?: boolean;
}
export function getTransactionLink({
	blockchain,
	transactionHash,
	isTestnet = false,
}: GetTxLinkParams): string {
	const hash = transactionHash.trim();

	switch (blockchain.toUpperCase()) {
		case 'CASPER':
			return `https://${isTestnet ? 'testnet.' : ''}cspr.live/deploy/${hash}`;

		case 'STACKS':
			return `https://explorer.hiro.so/txid/${hash}?chain=${
				isTestnet ? 'testnet' : 'mainnet'
			}`;

		case 'POLYGON':
			return `https://${isTestnet ? 'amoy.' : ''}polygonscan.com/tx/${hash}`;

		case 'XRPLSIDECHAIN':
			return `https://evm-sidechain.xrpl.org/tx/${hash}`;

		case 'BINANCE':
			return `https://${isTestnet ? 'testnet.' : ''}bscscan.com/tx/${hash}`;

		case 'NEAR':
			return `https://explorer.${isTestnet ? 'testnet' : 'mainnet'}.aurora.dev/tx/${hash}`;

		case 'BASE':
			return `https://base${isTestnet ? '-sepolia' : ''}.blockscout.com/tx/${hash}`;

		case 'LINEA':
			return `https://${isTestnet ? 'sepolia.' : ''}lineascan.build/tx/${hash}`;

		case 'ETH':
			return `https://${isTestnet ? 'sepolia.' : ''}etherscan.io/tx/${hash}`;

		case 'SOLANA':
			return `https://explorer.solana.com/tx/${hash}?cluster=${
				isTestnet ? 'devnet' : 'mainnet'
			}`;

		case 'REDBELLY':
			return isTestnet
				? `https://redbelly.testnet.routescan.io/tx/${hash}`
				: `https://redbelly.routescan.io/tx/${hash}`;

		case 'SKALE':
			return `https://${
				isTestnet
					? 'giant-half-dual-testnet.explorer.testnet.skalenodes.com'
					: 'honorable-steel-rasalhague.explorer.mainnet.skalenodes.com'
			}/tx/${hash}`;

		case 'BITLAYER':
			return isTestnet
				? `https://testnet.btrscan.com/tx/${hash}`
				: `https://www.btrscan.com/tx/${hash}`;

		default:
			return '';
	}
}

export async function ensureWalletOnChainFromConfig(
	provider: ethers.providers.Web3Provider,
	chain: Chain,
	network: Network,
): Promise<void> {
	const networkConfig = chain[network];

	if (!networkConfig) {
		throw new Error(`Network config not found for ${chain.name} (${network})`);
	}

	const walletProvider = provider.provider;

	if (!walletProvider?.request) {
		throw new Error('Provider does not support network switching');
	}

	const currentNetwork = await provider.getNetwork();
	const targetChainIdDecimal = Number(networkConfig.chainId);

	// Already on correct chain
	if (currentNetwork.chainId === targetChainIdDecimal) {
		return;
	}

	try {
		// Attempt switch first
		await walletProvider.request({
			method: 'wallet_switchEthereumChain',
			params: [{ chainId: networkConfig.chainId }],
		});
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
	} catch (e: any) {
		// Chain not added
		if (e.code === 4902) {
			await walletProvider.request({
				method: 'wallet_addEthereumChain',
				params: [
					{
						chainId: networkConfig.chainId,
						chainName: networkConfig.chainName,
						rpcUrls: networkConfig.rpcUrls,
						nativeCurrency: networkConfig.nativeCurrency,
					},
				],
			});
		} else {
			throw e;
		}
	}

	// Final safety check (important)
	const updatedNetwork = await provider.getNetwork();
	if (updatedNetwork.chainId !== targetChainIdDecimal) {
		throw new Error(`Failed to switch to ${chain.name} (${network})`);
	}
}

export function getBaseUrl(network: Network): string {
	if (network === Network.MAINNET) return 'https://apiv3.droplinked.com';
	else if (network === Network.TESTNET) return 'https://apiv3dev.droplinked.com';

	return 'http://127.0.0.1:3000';
}

export async function getGasPrice(provider: ethers.providers.JsonRpcProvider): Promise<bigint> {
	return (await provider.getGasPrice()).toBigInt();
}
